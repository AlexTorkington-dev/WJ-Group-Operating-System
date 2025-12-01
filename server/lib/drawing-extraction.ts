import DxfParser from 'dxf-parser';
import OpenAI from 'openai';
import type { ComponentTimberProduct, ComponentIBeamRail } from '@shared/schema';

export interface ExtractedTimberComponent {
  itemType: 'top_spar' | 'bottom_spar' | 'brace' | 'noggin';
  itemNumber: number;
  lengthMm: number;
  quantity: number;
  dimensionWidth: number | null;
  dimensionHeight: number | null;
  dimensionText: string;
  matchedProductId: string | null;
  confidence: number;
}

export interface ExtractionResult {
  success: boolean;
  method: 'dxf' | 'pdf_vision' | 'image_vision' | 'unsupported';
  components: ExtractedTimberComponent[];
  rawData?: any;
  error?: string;
}

const ITEM_TYPE_KEYWORDS: Record<string, 'top_spar' | 'bottom_spar' | 'brace' | 'noggin'> = {
  'top': 'top_spar',
  'top spar': 'top_spar',
  'topspar': 'top_spar',
  'ts': 'top_spar',
  'bottom': 'bottom_spar',
  'bottom spar': 'bottom_spar',
  'bottomspar': 'bottom_spar',
  'bs': 'bottom_spar',
  'brace': 'brace',
  'web': 'brace',
  'diagonal': 'brace',
  'noggin': 'noggin',
  'nog': 'noggin',
  'block': 'noggin',
  'strut': 'noggin',
};

function parseDimension(text: string): { width: number; height: number } | null {
  const patterns = [
    /(\d+)\s*[xX×]\s*(\d+)/,
    /(\d+)\s*[\/\-]\s*(\d+)/,
    /(\d+)\s+(\d+)/,
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const num1 = parseInt(match[1], 10);
      const num2 = parseInt(match[2], 10);
      if (num1 > 0 && num2 > 0 && num1 < 500 && num2 < 500) {
        return { width: Math.min(num1, num2), height: Math.max(num1, num2) };
      }
    }
  }
  return null;
}

function parseLength(text: string): number | null {
  const patterns = [
    /(\d+)\s*mm/i,
    /(\d{3,4})\b/,
    /@\s*(\d+)/,
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const length = parseInt(match[1], 10);
      if (length >= 100 && length <= 15000) {
        return length;
      }
    }
  }
  return null;
}

function detectItemType(text: string, layerName?: string): 'top_spar' | 'bottom_spar' | 'brace' | 'noggin' | null {
  const lowerText = (text + ' ' + (layerName || '')).toLowerCase();
  
  for (const [keyword, type] of Object.entries(ITEM_TYPE_KEYWORDS)) {
    if (lowerText.includes(keyword)) {
      return type;
    }
  }
  return null;
}

function matchTimberProduct(
  width: number | null,
  height: number | null,
  products: ComponentTimberProduct[]
): { productId: string; confidence: number } | null {
  if (!width || !height) return null;
  
  const tolerance = 3;
  
  for (const product of products) {
    const pWidth = product.nominalWidth;
    const pHeight = product.nominalHeight;
    
    if (!pWidth || !pHeight) continue;
    
    if (
      (Math.abs(pWidth - width) <= tolerance && Math.abs(pHeight - height) <= tolerance) ||
      (Math.abs(pWidth - height) <= tolerance && Math.abs(pHeight - width) <= tolerance)
    ) {
      return { productId: product.id, confidence: 0.95 };
    }
  }
  
  let bestMatch: { productId: string; confidence: number; diff: number } | null = null;
  
  for (const product of products) {
    const pWidth = product.nominalWidth;
    const pHeight = product.nominalHeight;
    
    if (!pWidth || !pHeight) continue;
    
    const diff1 = Math.abs(pWidth - width) + Math.abs(pHeight - height);
    const diff2 = Math.abs(pWidth - height) + Math.abs(pHeight - width);
    const minDiff = Math.min(diff1, diff2);
    
    if (minDiff <= 10 && (!bestMatch || minDiff < bestMatch.diff)) {
      bestMatch = {
        productId: product.id,
        confidence: Math.max(0.5, 0.9 - minDiff * 0.05),
        diff: minDiff,
      };
    }
  }
  
  return bestMatch ? { productId: bestMatch.productId, confidence: bestMatch.confidence } : null;
}

function calculateLineLength(start: { x: number; y: number }, end: { x: number; y: number }): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function tryDecodeBuffer(buffer: Buffer): string {
  const utf8String = buffer.toString('utf-8');
  if (!utf8String.includes('\uFFFD')) {
    return utf8String;
  }
  
  const latin1String = buffer.toString('latin1');
  return latin1String;
}

export async function extractFromDXF(
  fileContent: Buffer,
  timberProducts: ComponentTimberProduct[]
): Promise<ExtractionResult> {
  try {
    const parser = new DxfParser();
    const dxfString = tryDecodeBuffer(fileContent);
    
    let dxf;
    try {
      dxf = parser.parseSync(dxfString);
    } catch (parseError: any) {
      console.error('[DXF Extraction] Parse error:', parseError.message);
      return {
        success: false,
        method: 'dxf',
        components: [],
        error: `DXF parsing failed: ${parseError.message}. The file may be corrupted or in a non-standard format.`,
      };
    }
    
    if (!dxf || !dxf.entities) {
      console.warn('[DXF Extraction] No entities found in DXF file');
      return {
        success: false,
        method: 'dxf',
        components: [],
        error: 'No drawing entities found in the DXF file. The file may be empty or in an incompatible format.',
      };
    }
    
    console.log(`[DXF Extraction] Found ${dxf.entities.length} entities`);
    
    const textEntities: Array<{ text: string; x: number; y: number; layer: string }> = [];
    const lineEntities: Array<{ start: { x: number; y: number }; end: { x: number; y: number }; layer: string; length: number }> = [];
    
    for (const entity of dxf.entities) {
      if (entity.type === 'TEXT' || entity.type === 'MTEXT') {
        const textEntity = entity as any;
        textEntities.push({
          text: textEntity.text || textEntity.string || '',
          x: textEntity.position?.x || textEntity.x || 0,
          y: textEntity.position?.y || textEntity.y || 0,
          layer: textEntity.layer || '',
        });
      } else if (entity.type === 'LINE') {
        const lineEntity = entity as any;
        const start = { x: lineEntity.vertices?.[0]?.x || 0, y: lineEntity.vertices?.[0]?.y || 0 };
        const end = { x: lineEntity.vertices?.[1]?.x || 0, y: lineEntity.vertices?.[1]?.y || 0 };
        lineEntities.push({
          start,
          end,
          layer: lineEntity.layer || '',
          length: calculateLineLength(start, end),
        });
      } else if (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') {
        const polyEntity = entity as any;
        const vertices = polyEntity.vertices || [];
        for (let i = 0; i < vertices.length - 1; i++) {
          const start = { x: vertices[i].x || 0, y: vertices[i].y || 0 };
          const end = { x: vertices[i + 1].x || 0, y: vertices[i + 1].y || 0 };
          lineEntities.push({
            start,
            end,
            layer: polyEntity.layer || '',
            length: calculateLineLength(start, end),
          });
        }
      }
    }
    
    const components: ExtractedTimberComponent[] = [];
    const processedTexts = new Set<string>();
    
    for (const textEnt of textEntities) {
      const text = textEnt.text;
      if (!text || processedTexts.has(text)) continue;
      
      const dimension = parseDimension(text);
      const length = parseLength(text);
      const itemType = detectItemType(text, textEnt.layer);
      
      if (dimension || length) {
        processedTexts.add(text);
        
        const match = dimension ? matchTimberProduct(dimension.width, dimension.height, timberProducts) : null;
        
        let foundLength = length;
        if (!foundLength) {
          const nearbyLines = lineEntities.filter(line => {
            const dist = Math.min(
              Math.sqrt(Math.pow(line.start.x - textEnt.x, 2) + Math.pow(line.start.y - textEnt.y, 2)),
              Math.sqrt(Math.pow(line.end.x - textEnt.x, 2) + Math.pow(line.end.y - textEnt.y, 2))
            );
            return dist < 500;
          });
          
          if (nearbyLines.length > 0) {
            const longestNearby = nearbyLines.reduce((a, b) => a.length > b.length ? a : b);
            foundLength = Math.round(longestNearby.length);
          }
        }
        
        const existingIndex = components.findIndex(c => 
          c.itemType === (itemType || 'brace') &&
          c.dimensionWidth === (dimension?.width || null) &&
          c.dimensionHeight === (dimension?.height || null) &&
          Math.abs(c.lengthMm - (foundLength || 1000)) < 50
        );
        
        if (existingIndex >= 0) {
          components[existingIndex].quantity++;
        } else {
          components.push({
            itemType: itemType || 'brace',
            itemNumber: 1,
            lengthMm: foundLength || 1000,
            quantity: 1,
            dimensionWidth: dimension?.width || null,
            dimensionHeight: dimension?.height || null,
            dimensionText: dimension ? `${dimension.width} x ${dimension.height}` : text,
            matchedProductId: match?.productId || null,
            confidence: match?.confidence || 0.5,
          });
        }
      }
    }
    
    if (components.length === 0) {
      const significantLines = lineEntities
        .filter(l => l.length >= 100 && l.length <= 10000)
        .sort((a, b) => b.length - a.length)
        .slice(0, 20);
      
      const lengthGroups = new Map<number, number>();
      for (const line of significantLines) {
        const roundedLength = Math.round(line.length / 50) * 50;
        lengthGroups.set(roundedLength, (lengthGroups.get(roundedLength) || 0) + 1);
      }
      
      let itemIndex = 0;
      for (const [length, count] of Array.from(lengthGroups.entries())) {
        if (count >= 1 && length >= 200) {
          components.push({
            itemType: itemIndex === 0 ? 'top_spar' : itemIndex === 1 ? 'bottom_spar' : 'brace',
            itemNumber: 1,
            lengthMm: length,
            quantity: count,
            dimensionWidth: null,
            dimensionHeight: null,
            dimensionText: 'Unknown - needs verification',
            matchedProductId: null,
            confidence: 0.3,
          });
          itemIndex++;
        }
      }
    }
    
    let topSparCount = 0;
    let bottomSparCount = 0;
    let braceCount = 0;
    let nogginCount = 0;
    
    for (const comp of components) {
      switch (comp.itemType) {
        case 'top_spar':
          topSparCount++;
          comp.itemNumber = topSparCount;
          break;
        case 'bottom_spar':
          bottomSparCount++;
          comp.itemNumber = bottomSparCount;
          break;
        case 'brace':
          braceCount++;
          comp.itemNumber = braceCount;
          break;
        case 'noggin':
          nogginCount++;
          comp.itemNumber = nogginCount;
          break;
      }
    }
    
    return {
      success: true,
      method: 'dxf',
      components,
      rawData: {
        textCount: textEntities.length,
        lineCount: lineEntities.length,
        layers: Array.from(new Set([...textEntities.map(t => t.layer), ...lineEntities.map(l => l.layer)])),
      },
    };
  } catch (error: any) {
    return {
      success: false,
      method: 'dxf',
      components: [],
      error: `DXF parsing error: ${error.message}`,
    };
  }
}

export async function extractFromImage(
  fileContent: Buffer,
  mimeType: string,
  timberProducts: ComponentTimberProduct[]
): Promise<ExtractionResult> {
  try {
    console.log('[Image Vision] Starting image extraction...');
    
    const base64Image = fileContent.toString('base64');
    
    const openai = new OpenAI({
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
    });
    
    const productDimensions = timberProducts
      .filter(p => p.nominalWidth && p.nominalHeight)
      .map(p => `${p.nominalWidth}x${p.nominalHeight}`)
      .slice(0, 20)
      .join(', ');
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are an expert at analyzing truss engineering drawings. Extract timber component information from truss drawings.
          
Available timber dimensions in our system: ${productDimensions}

For each timber member you identify, extract:
1. Component type: top_spar, bottom_spar, brace, or noggin
2. Dimensions (width x height in mm, e.g., 47x97)
3. Length in millimeters
4. Quantity (how many of this exact component)

Return your analysis as a JSON array with this structure:
[
  {
    "itemType": "top_spar" | "bottom_spar" | "brace" | "noggin",
    "dimensionWidth": number (mm),
    "dimensionHeight": number (mm),
    "lengthMm": number,
    "quantity": number,
    "confidence": number (0-1)
  }
]

If you cannot identify specific values, make reasonable estimates based on typical truss construction and mark confidence as lower.
Only return the JSON array, no other text.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this truss drawing and extract all timber components. Return only a JSON array.',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
    });
    
    const content = response.choices[0]?.message?.content || '[]';
    
    let parsedComponents: any[] = [];
    try {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        parsedComponents = JSON.parse(jsonMatch[0]);
      }
    } catch {
      return {
        success: false,
        method: 'image_vision',
        components: [],
        error: 'Failed to parse AI response as JSON',
        rawData: { aiResponse: content },
      };
    }
    
    const components: ExtractedTimberComponent[] = [];
    let itemCounts = { top_spar: 0, bottom_spar: 0, brace: 0, noggin: 0 };
    
    for (const parsed of parsedComponents) {
      const validItemTypes = ['top_spar', 'bottom_spar', 'brace', 'noggin'];
      const itemType = (validItemTypes.includes(parsed.itemType) ? parsed.itemType : 'brace') as 'top_spar' | 'bottom_spar' | 'brace' | 'noggin';
      
      const dimWidth = typeof parsed.dimensionWidth === 'number' && parsed.dimensionWidth > 0 && parsed.dimensionWidth < 500 
        ? parsed.dimensionWidth : null;
      const dimHeight = typeof parsed.dimensionHeight === 'number' && parsed.dimensionHeight > 0 && parsed.dimensionHeight < 500 
        ? parsed.dimensionHeight : null;
      
      const lengthMm = typeof parsed.lengthMm === 'number' && parsed.lengthMm >= 100 && parsed.lengthMm <= 15000 
        ? Math.round(parsed.lengthMm) : 1000;
      
      const quantity = typeof parsed.quantity === 'number' && parsed.quantity >= 1 && parsed.quantity <= 100 
        ? Math.round(parsed.quantity) : 1;
      
      const confidence = typeof parsed.confidence === 'number' && parsed.confidence >= 0 && parsed.confidence <= 1 
        ? parsed.confidence : 0.6;
      
      itemCounts[itemType]++;
      
      const match = matchTimberProduct(dimWidth, dimHeight, timberProducts);
      
      components.push({
        itemType,
        itemNumber: itemCounts[itemType],
        lengthMm,
        quantity,
        dimensionWidth: dimWidth,
        dimensionHeight: dimHeight,
        dimensionText: dimWidth && dimHeight 
          ? `${dimWidth} x ${dimHeight}`
          : 'Unknown',
        matchedProductId: match?.productId || null,
        confidence,
      });
    }
    
    console.log(`[Image Vision] Extracted ${components.length} valid components from AI response`);
    
    return {
      success: true,
      method: 'image_vision',
      components,
      rawData: { aiResponse: content },
    };
  } catch (error: any) {
    return {
      success: false,
      method: 'image_vision',
      components: [],
      error: `Image analysis error: ${error.message}`,
    };
  }
}

export async function extractTimberFromDrawing(
  fileContent: Buffer,
  fileName: string,
  fileType: string,
  timberProducts: ComponentTimberProduct[]
): Promise<ExtractionResult> {
  const ext = fileName.toLowerCase().split('.').pop() || '';
  const mimeType = fileType.toLowerCase();
  
  if (ext === 'dxf' || mimeType.includes('dxf')) {
    return extractFromDXF(fileContent, timberProducts);
  }
  
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp' ||
      mimeType.startsWith('image/')) {
    const imageMime = mimeType.startsWith('image/') ? mimeType : `image/${ext}`;
    return extractFromImage(fileContent, imageMime, timberProducts);
  }
  
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return {
      success: false,
      method: 'unsupported',
      components: [],
      error: 'PDF files cannot be processed directly. Please export your drawing as a PNG or JPEG image and upload that instead. Most CAD software and PDF viewers can export to image format.',
    };
  }
  
  if (ext === 'dwg' || mimeType.includes('dwg')) {
    return {
      success: false,
      method: 'unsupported',
      components: [],
      error: 'DWG files cannot be parsed directly. Please export as DXF from your CAD software and upload the DXF file instead.',
    };
  }
  
  return {
    success: false,
    method: 'unsupported',
    components: [],
    error: `Unsupported file format: ${ext}. Please upload a DXF file or an image (PNG, JPEG) of your drawing.`,
  };
}

// ============================================
// I-BEAM EXTRACTION
// ============================================

export interface ExtractedIBeamComponent {
  railType: 'top_rail' | 'bottom_rail';
  lengthMm: number;
  widthMm: number | null;
  heightMm: number | null;
  gaugeMm: number | null;
  quantity: number;
  matchedRailId: string | null;
  confidence: number;
}

export interface IBeamExtractionResult {
  success: boolean;
  method: 'dxf' | 'image_vision' | 'unsupported';
  components: ExtractedIBeamComponent[];
  rawData?: any;
  error?: string;
}

function matchIBeamRail(
  widthMm: number | null,
  heightMm: number | null,
  rails: ComponentIBeamRail[]
): { railId: string; confidence: number } | null {
  if (!widthMm || !heightMm) return null;
  
  const tolerance = 5; // mm tolerance for matching
  
  for (const rail of rails) {
    if (
      Math.abs(rail.widthMm - widthMm) <= tolerance &&
      Math.abs(rail.heightMm - heightMm) <= tolerance
    ) {
      return { railId: rail.id, confidence: 0.95 };
    }
  }
  
  // Try with swapped dimensions
  for (const rail of rails) {
    if (
      Math.abs(rail.widthMm - heightMm) <= tolerance &&
      Math.abs(rail.heightMm - widthMm) <= tolerance
    ) {
      return { railId: rail.id, confidence: 0.85 };
    }
  }
  
  return null;
}

export async function extractIBeamFromDXF(
  fileContent: Buffer,
  rails: ComponentIBeamRail[]
): Promise<IBeamExtractionResult> {
  try {
    const parser = new DxfParser();
    const dxfString = tryDecodeBuffer(fileContent);
    
    let dxf;
    try {
      dxf = parser.parseSync(dxfString);
    } catch (parseError: any) {
      console.error('[I-Beam DXF Extraction] Parse error:', parseError.message);
      return {
        success: false,
        method: 'dxf',
        components: [],
        error: `DXF parsing failed: ${parseError.message}`,
      };
    }
    
    if (!dxf || !dxf.entities) {
      return {
        success: false,
        method: 'dxf',
        components: [],
        error: 'No drawing entities found in the DXF file.',
      };
    }
    
    console.log(`[I-Beam DXF Extraction] Found ${dxf.entities.length} entities`);
    
    const textEntities: Array<{ text: string; x: number; y: number; layer: string }> = [];
    const lineEntities: Array<{ start: { x: number; y: number }; end: { x: number; y: number }; layer: string; length: number }> = [];
    
    for (const entity of dxf.entities) {
      if (entity.type === 'TEXT' || entity.type === 'MTEXT') {
        const textEntity = entity as any;
        textEntities.push({
          text: textEntity.text || textEntity.string || '',
          x: textEntity.position?.x || textEntity.x || 0,
          y: textEntity.position?.y || textEntity.y || 0,
          layer: textEntity.layer || '',
        });
      } else if (entity.type === 'LINE') {
        const lineEntity = entity as any;
        const start = { x: lineEntity.vertices?.[0]?.x || 0, y: lineEntity.vertices?.[0]?.y || 0 };
        const end = { x: lineEntity.vertices?.[1]?.x || 0, y: lineEntity.vertices?.[1]?.y || 0 };
        lineEntities.push({
          start,
          end,
          layer: lineEntity.layer || '',
          length: calculateLineLength(start, end),
        });
      } else if (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') {
        const polyEntity = entity as any;
        const vertices = polyEntity.vertices || [];
        for (let i = 0; i < vertices.length - 1; i++) {
          const start = { x: vertices[i].x || 0, y: vertices[i].y || 0 };
          const end = { x: vertices[i + 1].x || 0, y: vertices[i + 1].y || 0 };
          lineEntities.push({
            start,
            end,
            layer: polyEntity.layer || '',
            length: calculateLineLength(start, end),
          });
        }
      }
    }
    
    const components: ExtractedIBeamComponent[] = [];
    
    // Look for I-beam specific patterns in text
    for (const textEnt of textEntities) {
      const text = textEnt.text.toLowerCase();
      
      // Detect rail type from text
      let railType: 'top_rail' | 'bottom_rail' | null = null;
      if (text.includes('top') || text.includes('upper')) {
        railType = 'top_rail';
      } else if (text.includes('bottom') || text.includes('lower')) {
        railType = 'bottom_rail';
      }
      
      // Look for dimensions in format like "20x30" or "46x60"
      const dimension = parseDimension(textEnt.text);
      const length = parseLength(textEnt.text);
      
      if (dimension || length) {
        const match = dimension ? matchIBeamRail(dimension.width, dimension.height, rails) : null;
        
        components.push({
          railType: railType || 'top_rail',
          lengthMm: length || 3000,
          widthMm: dimension?.width || null,
          heightMm: dimension?.height || null,
          gaugeMm: null,
          quantity: 1,
          matchedRailId: match?.railId || null,
          confidence: match?.confidence || 0.5,
        });
      }
    }
    
    // If no components found, try to infer from line lengths
    if (components.length === 0) {
      const significantLines = lineEntities
        .filter(l => l.length >= 500 && l.length <= 7000)
        .sort((a, b) => b.length - a.length)
        .slice(0, 4);
      
      if (significantLines.length >= 2) {
        components.push({
          railType: 'top_rail',
          lengthMm: Math.round(significantLines[0].length),
          widthMm: null,
          heightMm: null,
          gaugeMm: null,
          quantity: 1,
          matchedRailId: null,
          confidence: 0.3,
        });
        components.push({
          railType: 'bottom_rail',
          lengthMm: Math.round(significantLines[1].length),
          widthMm: null,
          heightMm: null,
          gaugeMm: null,
          quantity: 1,
          matchedRailId: null,
          confidence: 0.3,
        });
      }
    }
    
    return {
      success: true,
      method: 'dxf',
      components,
      rawData: {
        textCount: textEntities.length,
        lineCount: lineEntities.length,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      method: 'dxf',
      components: [],
      error: `DXF parsing error: ${error.message}`,
    };
  }
}

export async function extractIBeamFromImage(
  fileContent: Buffer,
  mimeType: string,
  rails: ComponentIBeamRail[]
): Promise<IBeamExtractionResult> {
  try {
    console.log('[I-Beam Image Vision] Starting image extraction...');
    
    const base64Image = fileContent.toString('base64');
    
    const openai = new OpenAI({
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
    });
    
    const railDimensions = rails
      .map(r => `${r.widthMm}x${r.heightMm}`)
      .slice(0, 10)
      .join(', ');
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are an expert at analyzing I-beam engineering drawings. Extract I-beam component information from the drawings.
          
Available I-beam rail dimensions in our system: ${railDimensions}

For each I-beam rail you identify, extract:
1. Rail type: top_rail or bottom_rail
2. Dimensions (width x height in mm, e.g., 46x60)
3. Length in millimeters
4. Quantity (how many of this exact component)

Return your analysis as a JSON array with this structure:
[
  {
    "railType": "top_rail" | "bottom_rail",
    "widthMm": number,
    "heightMm": number,
    "lengthMm": number,
    "quantity": number,
    "confidence": number (0-1)
  }
]

If you cannot identify specific values, make reasonable estimates and mark confidence as lower.
Only return the JSON array, no other text.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this I-beam drawing and extract all rail components. Return only a JSON array.',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
    });
    
    const content = response.choices[0]?.message?.content || '[]';
    
    let parsedComponents: any[] = [];
    try {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        parsedComponents = JSON.parse(jsonMatch[0]);
      }
    } catch {
      return {
        success: false,
        method: 'image_vision',
        components: [],
        error: 'Failed to parse AI response as JSON',
        rawData: { aiResponse: content },
      };
    }
    
    const components: ExtractedIBeamComponent[] = [];
    
    for (const parsed of parsedComponents) {
      const validRailTypes = ['top_rail', 'bottom_rail'];
      const railType = (validRailTypes.includes(parsed.railType) ? parsed.railType : 'top_rail') as 'top_rail' | 'bottom_rail';
      
      const widthMm = typeof parsed.widthMm === 'number' && parsed.widthMm > 0 && parsed.widthMm < 200 
        ? parsed.widthMm : null;
      const heightMm = typeof parsed.heightMm === 'number' && parsed.heightMm > 0 && parsed.heightMm < 200 
        ? parsed.heightMm : null;
      
      const lengthMm = typeof parsed.lengthMm === 'number' && parsed.lengthMm >= 100 && parsed.lengthMm <= 10000 
        ? Math.round(parsed.lengthMm) : 3000;
      
      const quantity = typeof parsed.quantity === 'number' && parsed.quantity >= 1 && parsed.quantity <= 100 
        ? Math.round(parsed.quantity) : 1;
      
      const confidence = typeof parsed.confidence === 'number' && parsed.confidence >= 0 && parsed.confidence <= 1 
        ? parsed.confidence : 0.6;
      
      const match = matchIBeamRail(widthMm, heightMm, rails);
      
      components.push({
        railType,
        lengthMm,
        widthMm,
        heightMm,
        gaugeMm: null,
        quantity,
        matchedRailId: match?.railId || null,
        confidence,
      });
    }
    
    console.log(`[I-Beam Image Vision] Extracted ${components.length} valid components from AI response`);
    
    return {
      success: true,
      method: 'image_vision',
      components,
      rawData: { aiResponse: content },
    };
  } catch (error: any) {
    return {
      success: false,
      method: 'image_vision',
      components: [],
      error: `Image analysis error: ${error.message}`,
    };
  }
}

export async function extractIBeamFromDrawing(
  fileContent: Buffer,
  fileName: string,
  fileType: string,
  rails: ComponentIBeamRail[]
): Promise<IBeamExtractionResult> {
  const ext = fileName.toLowerCase().split('.').pop() || '';
  const mimeType = fileType.toLowerCase();
  
  if (ext === 'dxf' || mimeType.includes('dxf')) {
    return extractIBeamFromDXF(fileContent, rails);
  }
  
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp' ||
      mimeType.startsWith('image/')) {
    const imageMime = mimeType.startsWith('image/') ? mimeType : `image/${ext}`;
    return extractIBeamFromImage(fileContent, imageMime, rails);
  }
  
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return {
      success: false,
      method: 'unsupported',
      components: [],
      error: 'PDF files cannot be processed directly. Please export your drawing as a PNG or JPEG image and upload that instead.',
    };
  }
  
  return {
    success: false,
    method: 'unsupported',
    components: [],
    error: `Unsupported file format: ${ext}. Please upload a DXF file or an image (PNG, JPEG) of your drawing.`,
  };
}

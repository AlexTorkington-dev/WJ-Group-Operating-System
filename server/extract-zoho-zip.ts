import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { inflateRawSync } from 'zlib';

// Read the ZIP file
const zipPath = 'attached_assets/Accounts_2025_10_31_1761920744764.zip';
const outputDir = 'zoho-data';

// Create output directory if it doesn't exist
if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

// Read ZIP file as buffer
const zipBuffer = readFileSync(zipPath);

// Simple ZIP file parser
function extractZip(buffer: Buffer, outputPath: string): string[] {
  let offset = 0;
  const files: string[] = [];
  
  // Find central directory
  let centralDirOffset = buffer.length - 22; // Start of end of central directory record
  
  // Search backwards for end of central directory signature
  while (centralDirOffset >= 0) {
    if (buffer.readUInt32LE(centralDirOffset) === 0x06054b50) {
      break;
    }
    centralDirOffset--;
  }
  
  if (centralDirOffset < 0) {
    throw new Error('Invalid ZIP file: Central directory not found');
  }
  
  const centralDirStart = buffer.readUInt32LE(centralDirOffset + 16);
  const entryCount = buffer.readUInt16LE(centralDirOffset + 10);
  
  console.log(`Found ${entryCount} entries in ZIP file`);
  
  offset = centralDirStart;
  
  for (let i = 0; i < entryCount; i++) {
    const signature = buffer.readUInt32LE(offset);
    
    if (signature !== 0x02014b50) { // Central directory file header
      console.log(`Warning: Invalid central directory signature at offset ${offset}`);
      break;
    }
    
    const compressionMethod = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);
    
    const fileName = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    
    console.log(`Processing: ${fileName} (${uncompressedSize} bytes)`);
    
    if (!fileName.endsWith('/') && uncompressedSize > 0) { // Not a directory
      // Read local file header
      const localSig = buffer.readUInt32LE(localHeaderOffset);
      if (localSig !== 0x04034b50) {
        console.log(`Warning: Invalid local header for ${fileName}`);
        offset += 46 + nameLength + extraLength + commentLength;
        continue;
      }
      
      const localNameLength = buffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength;
      
      let fileData = buffer.slice(dataStart, dataStart + compressedSize);
      
      // Decompress if needed
      if (compressionMethod === 8) {
        // Deflate compression
        try {
          fileData = inflateRawSync(fileData);
        } catch (error) {
          console.error(`Error decompressing ${fileName}:`, error);
          offset += 46 + nameLength + extraLength + commentLength;
          continue;
        }
      } else if (compressionMethod !== 0) {
        console.log(`Warning: Unsupported compression method ${compressionMethod} for ${fileName}`);
        offset += 46 + nameLength + extraLength + commentLength;
        continue;
      }
      
      const fullPath = join(outputPath, fileName);
      const dir = dirname(fullPath);
      
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      
      writeFileSync(fullPath, fileData);
      files.push(fileName);
      console.log(`  ✓ Extracted: ${fileName}`);
    }
    
    offset += 46 + nameLength + extraLength + commentLength;
  }
  
  return files;
}

try {
  console.log('Extracting ZIP file...');
  const files = extractZip(zipBuffer, outputDir);
  console.log('\n✅ Extraction complete!');
  console.log(`Total: ${files.length} file(s) extracted to ${outputDir}/`);
  console.log('\nExtracted files:');
  files.forEach(file => console.log(`  - ${file}`));
} catch (error) {
  console.error('❌ Error extracting ZIP:', error);
  process.exit(1);
}

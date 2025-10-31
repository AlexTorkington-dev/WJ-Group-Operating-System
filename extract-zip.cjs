const fs = require('fs');
const path = require('path');

// Read the ZIP file
const zipPath = 'attached_assets/Accounts_2025_10_31_1761920744764.zip';
const outputDir = 'zoho-data';

// Create output directory if it doesn't exist
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Read ZIP file as buffer
const zipBuffer = fs.readFileSync(zipPath);

// Simple ZIP file parser
function extractZip(buffer, outputPath) {
  let offset = 0;
  const files = [];
  
  // Find all local file headers (signature: 0x04034b50)
  while (offset < buffer.length - 4) {
    const signature = buffer.readUInt32LE(offset);
    
    if (signature === 0x04034b50) { // Local file header
      const nameLength = buffer.readUInt16LE(offset + 26);
      const extraLength = buffer.readUInt16LE(offset + 28);
      const compressedSize = buffer.readUInt32LE(offset + 18);
      const compressionMethod = buffer.readUInt16LE(offset + 8);
      
      const nameStart = offset + 30;
      const fileName = buffer.toString('utf8', nameStart, nameStart + nameLength);
      
      const dataStart = nameStart + nameLength + extraLength;
      const fileData = buffer.slice(dataStart, dataStart + compressedSize);
      
      if (!fileName.endsWith('/')) { // Not a directory
        const fullPath = path.join(outputPath, fileName);
        const dir = path.dirname(fullPath);
        
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        
        if (compressionMethod === 0) {
          // Stored (no compression)
          fs.writeFileSync(fullPath, fileData);
          files.push(fileName);
        } else if (compressionMethod === 8) {
          // Deflate compression
          const zlib = require('zlib');
          const decompressed = zlib.inflateRawSync(fileData);
          fs.writeFileSync(fullPath, decompressed);
          files.push(fileName);
        }
      }
      
      offset = dataStart + compressedSize;
    } else {
      offset++;
    }
  }
  
  return files;
}

try {
  console.log('Extracting ZIP file...');
  const files = extractZip(zipBuffer, outputDir);
  console.log('Extracted files:');
  files.forEach(file => console.log(`  ✓ ${file}`));
  console.log(`\nTotal: ${files.length} file(s) extracted to ${outputDir}/`);
} catch (error) {
  console.error('Error extracting ZIP:', error.message);
  process.exit(1);
}

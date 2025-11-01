import XLSX from 'xlsx';
import { readFileSync } from 'fs';

const workbook = XLSX.readFile('attached_assets/Kirkburn Sales Funnel IN USE_1761950148864.xlsx');

console.log('Sheet Names:', workbook.SheetNames);
console.log('\n' + '='.repeat(80) + '\n');

workbook.SheetNames.forEach(sheetName => {
  console.log(`\n📊 Sheet: ${sheetName}`);
  console.log('='.repeat(80));
  
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
  
  console.log('\nFirst 30 rows:');
  jsonData.slice(0, 30).forEach((row, index) => {
    console.log(`Row ${index + 1}:`, JSON.stringify(row));
  });
  
  console.log('\n' + '='.repeat(80) + '\n');
});

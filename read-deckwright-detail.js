import XLSX from 'xlsx';

const workbook = XLSX.readFile('attached_assets/Kirkburn Sales Funnel IN USE_1761950148864.xlsx');

const deckwrightSheet = workbook.Sheets['DeckWright Service Sales'];
const deckwrightData = XLSX.utils.sheet_to_json(deckwrightSheet, { header: 1, defval: '' });

console.log('📊 DeckWright Service Sales Sheet');
console.log('='.repeat(80));
console.log('\nFirst 50 rows:');
deckwrightData.slice(0, 50).forEach((row, index) => {
  if (row.some(cell => cell !== '')) {  // Only show rows with some content
    console.log(`Row ${index + 1}:`, JSON.stringify(row));
  }
});

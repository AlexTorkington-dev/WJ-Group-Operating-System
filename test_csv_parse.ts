import { parse } from 'csv-parse/sync';
import { readFile } from 'fs/promises';

async function testParse() {
  const csv = await readFile('data_migration/activities_export.csv', 'utf-8');
  const records = parse(csv, { columns: true, skip_empty_lines: true });
  console.log(`Parsed ${records.length} records`);
  console.log('First record:', records[0]);
}

testParse();

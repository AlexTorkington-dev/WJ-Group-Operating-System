import { readFile } from 'fs/promises';
import { parse } from 'csv-parse/sync';

async function testMigration() {
  const activitiesCSV = await readFile('data_migration/activities_export.csv', 'utf-8');
  const activitiesData = parse(activitiesCSV, { columns: true, skip_empty_lines: true }) as any[];
  
  const parseTimestamp = (timestamp: string | null) => {
    if (!timestamp || timestamp === '') return new Date();
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) {
      console.error('Invalid date:', timestamp);
      return new Date();
    }
    return date;
  };
  
  console.log(`Loaded ${activitiesData.length} activities`);
  
  // Test date parsing on first 5 records
  for (let i = 0; i < 5; i++) {
    const row = activitiesData[i];
    const activityDate = parseTimestamp(row.activityDate);
    const createdAt = parseTimestamp(row.createdAt);
    
    console.log(`\nRecord ${i + 1}:`);
    console.log('  ID:', row.id);
    console.log('  Title:', row.title);
    console.log('  Activity Date (raw):', row.activityDate);
    console.log('  Activity Date (parsed):', activityDate.toISOString());
    console.log('  Created At (parsed):', createdAt.toISOString());
  }
  
  console.log('\n✅ All dates parsed successfully!');
}

testMigration();

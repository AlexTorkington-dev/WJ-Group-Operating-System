import { db } from "./server/db";
import { activities, salesFunnelEntries, fireSalesFunnelEntries } from "./shared/schema";
import { writeFile } from "fs/promises";

async function exportAllData() {
  console.log("Exporting activities...");
  const activitiesData = await db.select().from(activities);
  console.log(`Found ${activitiesData.length} activities`);
  
  if (activitiesData.length > 0) {
    const headers = Object.keys(activitiesData[0]).join(',');
    const rows = activitiesData.map(row => 
      Object.values(row).map(val => {
        if (val === null) return '';
        if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
        return val;
      }).join(',')
    );
    const csv = [headers, ...rows].join('\n');
    await writeFile('data_migration/activities_export.csv', csv);
    console.log('✓ Activities exported');
  }

  console.log("Exporting sales funnel entries...");
  const salesFunnelData = await db.select().from(salesFunnelEntries);
  console.log(`Found ${salesFunnelData.length} sales funnel entries`);
  
  if (salesFunnelData.length > 0) {
    const headers = Object.keys(salesFunnelData[0]).join(',');
    const rows = salesFunnelData.map(row => 
      Object.values(row).map(val => {
        if (val === null) return '';
        if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
        return val;
      }).join(',')
    );
    const csv = [headers, ...rows].join('\n');
    await writeFile('data_migration/sales_funnel_entries_export.csv', csv);
    console.log('✓ Sales funnel entries exported');
  }

  console.log("Exporting fire sales funnel entries...");
  const fireSalesData = await db.select().from(fireSalesFunnelEntries);
  console.log(`Found ${fireSalesData.length} fire sales funnel entries`);
  
  if (fireSalesData.length > 0) {
    const headers = Object.keys(fireSalesData[0]).join(',');
    const rows = fireSalesData.map(row => 
      Object.values(row).map(val => {
        if (val === null) return '';
        if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
        return val;
      }).join(',')
    );
    const csv = [headers, ...rows].join('\n');
    await writeFile('data_migration/fire_sales_funnel_entries_export.csv', csv);
    console.log('✓ Fire sales funnel entries exported');
  }

  console.log("\n=== Export Summary ===");
  console.log(`Activities: ${activitiesData.length}`);
  console.log(`Sales Funnel: ${salesFunnelData.length}`);
  console.log(`Fire Sales: ${fireSalesData.length}`);
  
  process.exit(0);
}

exportAllData().catch(err => {
  console.error("Export failed:", err);
  process.exit(1);
});

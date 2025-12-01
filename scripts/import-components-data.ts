import XLSX from 'xlsx';
import { db } from '../server/db';
import { 
  componentTimberProducts, 
  componentNailPlates, 
  componentMachines,
  componentTimberLengths 
} from '../shared/schema';

async function importComponentsData() {
  console.log('Starting WJ Components data import...');
  
  const workbook = XLSX.readFile('attached_assets/Blank Roof Truss Costing Template 24.09.2024_1764607362196.xlsx');
  
  // Import Timber Products
  console.log('\n--- Importing Timber Products ---');
  const timberSheet = workbook.Sheets['Timber and Nail Plates'];
  const timberData = XLSX.utils.sheet_to_json(timberSheet, { header: 1, defval: '' }) as any[][];
  
  let timberCount = 0;
  for (let i = 1; i < timberData.length; i++) {
    const row = timberData[i];
    const stockRef = row[0];
    const description = row[1];
    const costPrice = row[2];
    const category = row[3];
    const actualSize = row[5]; // "20 x 30" format
    const nominalWidth = row[6];
    const nominalHeight = row[7];
    
    // Only import timber products (TIMB Timber category)
    if (category === 'TIMB Timber' && stockRef && typeof stockRef === 'string' && stockRef.startsWith('P')) {
      // Parse actual dimensions from the size string
      let actualWidth: number | null = null;
      let actualHeight: number | null = null;
      if (actualSize && typeof actualSize === 'string') {
        const match = actualSize.match(/(\d+\.?\d*)\s*[xX]\s*(\d+\.?\d*)/);
        if (match) {
          actualWidth = parseFloat(match[1]);
          actualHeight = parseFloat(match[2]);
        }
      }
      
      try {
        await db.insert(componentTimberProducts).values({
          stockReference: stockRef,
          description: description || '',
          costPricePence: Math.round((costPrice || 0) * 100), // Convert to pence
          category: 'timber',
          nominalWidth: nominalWidth ? Math.round(nominalWidth) : null,
          nominalHeight: nominalHeight ? Math.round(nominalHeight) : null,
          actualWidth: actualWidth ? Math.round(actualWidth) : null,
          actualHeight: actualHeight ? Math.round(actualHeight) : null,
          useDET: false,
          isActive: true,
        }).onConflictDoNothing();
        timberCount++;
      } catch (err: any) {
        if (!err.message?.includes('duplicate key')) {
          console.error(`Error inserting timber ${stockRef}:`, err.message);
        }
      }
    }
  }
  console.log(`Imported ${timberCount} timber products`);
  
  // Import Nail Plates (look for RMTR RM TRUSS category)
  console.log('\n--- Importing Nail Plates ---');
  let nailPlateCount = 0;
  for (let i = 1; i < timberData.length; i++) {
    const row = timberData[i];
    const stockRef = row[0];
    const description = row[1];
    const costPrice = row[2];
    const category = row[3];
    const plateSize = row[4]; // Nail plate size like "168 X 150"
    const width = row[5];
    const height = row[6];
    
    // Only import nail plates (RMTR RM TRUSS category)
    if (category === 'RMTR RM TRUSS' && stockRef && plateSize) {
      // Parse box quantity from description
      let boxQty: number | null = null;
      const boxMatch = description?.match(/(\d+)\/box/i);
      if (boxMatch) {
        boxQty = parseInt(boxMatch[1]);
      }
      
      try {
        await db.insert(componentNailPlates).values({
          stockReference: stockRef,
          description: description || '',
          plateSize: plateSize,
          width: width ? Math.round(width) : null,
          height: height ? Math.round(height) : null,
          costPricePence: Math.round((costPrice || 0) * 10000), // Cost is per plate, store as pence * 100 for precision
          boxQuantity: boxQty,
          isActive: true,
        }).onConflictDoNothing();
        nailPlateCount++;
      } catch (err: any) {
        if (!err.message?.includes('duplicate key')) {
          console.error(`Error inserting nail plate ${stockRef}:`, err.message);
        }
      }
    }
  }
  console.log(`Imported ${nailPlateCount} nail plates`);
  
  // Import Machine Processes
  console.log('\n--- Importing Machine Processes ---');
  const machineSheet = workbook.Sheets['Machine Timings'];
  const machineData = XLSX.utils.sheet_to_json(machineSheet, { header: 1, defval: '' }) as any[][];
  
  const machines = [
    { name: 'Chopsaw 1', operationTime: 15, setupTime: 1, sortOrder: 1 },
    { name: 'Tigerstop', operationTime: 30, setupTime: 1, sortOrder: 2 },
    { name: 'DET', operationTime: 36, setupTime: 40, sortOrder: 3 },
    { name: 'Panel Saw', operationTime: 14, setupTime: 5, sortOrder: 4 },
    { name: 'Notcher', operationTime: 6, setupTime: 1, sortOrder: 5 },
    { name: 'Jigsaw/Morticer', operationTime: 13, setupTime: 2, sortOrder: 6 },
    { name: 'Pillar Drill', operationTime: 14, setupTime: 1, sortOrder: 7 },
    { name: 'Chopsaw 2', operationTime: 10, setupTime: 1, sortOrder: 8 },
  ];
  
  // Get trigger conditions and calculation methods from the Excel
  for (let i = 2; i < Math.min(10, machineData.length); i++) {
    const row = machineData[i];
    const machineName = row[0];
    const triggerCondition = row[3];
    const calculationMethod = row[5];
    
    const machineConfig = machines.find(m => m.name === machineName);
    if (machineConfig) {
      try {
        await db.insert(componentMachines).values({
          name: machineConfig.name,
          description: row[1] || '',
          operationTimeSeconds: machineConfig.operationTime,
          costPerMinutePence: 30, // £0.30 per minute as seen in Excel
          setupTimeMinutes: machineConfig.setupTime,
          triggerCondition: triggerCondition || null,
          calculationMethod: calculationMethod || null,
          sortOrder: machineConfig.sortOrder,
          isActive: true,
        }).onConflictDoNothing();
        console.log(`Imported machine: ${machineConfig.name}`);
      } catch (err: any) {
        if (!err.message?.includes('duplicate key')) {
          console.error(`Error inserting machine ${machineConfig.name}:`, err.message);
        }
      }
    }
  }
  
  // Import standard timber lengths
  console.log('\n--- Importing Timber Lengths ---');
  const lengths = [
    { mm: 1800, metres: 1.8 },
    { mm: 2100, metres: 2.1 },
    { mm: 2400, metres: 2.4 },
    { mm: 2700, metres: 2.7 },
    { mm: 3000, metres: 3.0 },
    { mm: 3300, metres: 3.3 },
    { mm: 3600, metres: 3.6 },
    { mm: 3900, metres: 3.9 },
    { mm: 4200, metres: 4.2 },
    { mm: 4500, metres: 4.5 },
    { mm: 4800, metres: 4.8 },
    { mm: 5100, metres: 5.1 },
    { mm: 5400, metres: 5.4 },
    { mm: 5700, metres: 5.7 },
    { mm: 6000, metres: 6.0 },
  ];
  
  for (const length of lengths) {
    try {
      await db.insert(componentTimberLengths).values({
        lengthMm: length.mm,
        lengthMetres: length.metres,
        isActive: true,
      }).onConflictDoNothing();
    } catch (err: any) {
      if (!err.message?.includes('duplicate key')) {
        console.error(`Error inserting length ${length.mm}:`, err.message);
      }
    }
  }
  console.log(`Imported ${lengths.length} timber lengths`);
  
  console.log('\n--- Import Complete ---');
}

importComponentsData()
  .then(() => {
    console.log('Import finished successfully');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  });

/**
 * Validation script for WJ Group Costing Engine
 * Tests that backend calculations match expected frontend outputs
 */

import { 
  calculateTimberBom,
  calculateNailPlateBom,
  calculateMachineOperations,
  calculatePressOperation,
  calculateCostAggregation,
  calculateCommercialOverlay,
  calculateTrussCosting,
  getNextTimberLength
} from './server/services/costing';

import { PRESS_HOURLY_RATE_PENCE, MACHINE_COST_PER_MINUTE_PENCE, CostingReferenceData } from './shared/costing';

// Sample reference data
const referenceData: CostingReferenceData = {
  timberProducts: [
    { id: 'timber-1', name: '47 x 97 C24', actualWidth: 47, actualHeight: 97, costPricePence: 100 },
    { id: 'timber-2', name: '47 x 147 C24', actualWidth: 47, actualHeight: 147, costPricePence: 150 },
  ],
  nailPlates: [
    { id: 'plate-1', plateSize: '76 x 152', costPricePence: 500 }, // 500p per 100 = 5p each
    { id: 'plate-2', plateSize: '102 x 203', costPricePence: 800 }, // 800p per 100 = 8p each
  ],
  machines: [
    { id: 'machine-1', name: 'SAW', operationTimeSeconds: 10 },
    { id: 'machine-2', name: 'DET', operationTimeSeconds: 15 },
  ],
  timberLengths: [
    { id: 'length-1', lengthMm: 2400 },
    { id: 'length-2', lengthMm: 3000 },
    { id: 'length-3', lengthMm: 3600 },
    { id: 'length-4', lengthMm: 4200 },
  ],
};

function test(name: string, expected: any, actual: any, tolerance = 0) {
  let pass: boolean;
  if (typeof expected === 'number' && typeof actual === 'number' && tolerance > 0) {
    pass = Math.abs(expected - actual) <= tolerance;
  } else {
    pass = JSON.stringify(expected) === JSON.stringify(actual);
  }
  if (pass) {
    console.log(`✓ ${name}`);
  } else {
    console.log(`✗ ${name}`);
    console.log(`  Expected: ${JSON.stringify(expected)}`);
    console.log(`  Actual:   ${JSON.stringify(actual)}`);
  }
  return pass;
}

let allPassed = true;

console.log('\n=== Testing Timber Length Rounding ===');
// Test: 2500mm should round to 3000mm (next available)
allPassed = test('2500mm rounds to 3000mm', 3000, getNextTimberLength(2500, referenceData.timberLengths)) && allPassed;
// Test: 2400mm should stay at 2400mm (exact match)
allPassed = test('2400mm stays at 2400mm', 2400, getNextTimberLength(2400, referenceData.timberLengths)) && allPassed;
// Test: 5000mm should use largest available (4200mm)
allPassed = test('5000mm uses largest (4200mm)', 4200, getNextTimberLength(5000, referenceData.timberLengths)) && allPassed;

console.log('\n=== Testing Timber BOM Calculations ===');
// Formula: pricePerMetre * (costedLengthMm / 1000) * quantity * batchQuantity
// timber-1: 100p/m * (3000/1000)m * 2 * 100 = 100 * 3 * 2 * 100 = 60000p
const timberResult = calculateTimberBom(
  [{ itemType: 'top_spar', itemNumber: 1, lengthMm: 2500, quantity: 2 }],
  100,
  referenceData
);
// Unit cost: 100 * 3 = 300p per piece, Line cost: 300 * 2 * 100 = 60000p
// BUT - there's no timberProductId, so it should use 0 rate
allPassed = test('Timber without product uses 0 rate', 0, timberResult.totalCostPence) && allPassed;

// Test with product ID
const timberResult2 = calculateTimberBom(
  [{ itemType: 'top_spar', itemNumber: 1, lengthMm: 2500, quantity: 2, timberProductId: 'timber-1' }],
  100,
  referenceData
);
// Unit cost: 100 * 3 = 300p, Line cost: 300 * 2 * 100 = 60000p
allPassed = test('Timber with product - unit cost', 300, timberResult2.lines[0].unitCostPence) && allPassed;
allPassed = test('Timber with product - total cost', 60000, timberResult2.totalCostPence) && allPassed;

console.log('\n=== Testing Nail Plate BOM Calculations ===');
// Formula: (costPricePence / 100) * 2 * quantity * batchQuantity
// plate-1: (500 / 100) * 2 * 5 * 100 = 5 * 2 * 5 * 100 = 5000p
const nailResult = calculateNailPlateBom(
  [{ plateNumber: 1, nailPlateId: 'plate-1', quantity: 5 }],
  100,
  referenceData
);
// Unit cost: Math.round(5 * 2) = 10p per joint
allPassed = test('Nail plate - unit cost', 10, nailResult.lines[0].unitCostPence) && allPassed;
// Line cost: 10 * 5 * 100 = 5000p
allPassed = test('Nail plate - total cost', 5000, nailResult.totalCostPence) && allPassed;

console.log('\n=== Testing Machine Operations ===');
// Formula: (totalTimeSeconds / 60) * MACHINE_COST_PER_MINUTE_PENCE
// SAW: 10s * 5 parts = 50s total, cost = (50/60) * 30 = 25p
const machineResult = calculateMachineOperations(
  [{ machineId: 'machine-1', isInUse: true, partsCount: 5 }],
  referenceData
);
allPassed = test('Machine op - total time', 50, machineResult.totalTimeSeconds) && allPassed;
allPassed = test('Machine op - cost', Math.round((50/60) * MACHINE_COST_PER_MINUTE_PENCE), machineResult.totalCostPence) && allPassed;

console.log('\n=== Testing Press Operation ===');
// Formula: (batchQuantity / pressOutputPerHour) * pressMenCount * PRESS_HOURLY_RATE_PENCE
// (100 / 15) * 1 * 1500 = 6.67 * 1 * 1500 = 10000p (rounded)
const pressResult = calculatePressOperation(100, 15, 1);
const expectedPressHours = 100 / 15;
const expectedPressCost = Math.round(expectedPressHours * 1 * PRESS_HOURLY_RATE_PENCE);
allPassed = test('Press operation - cost', expectedPressCost, pressResult.operationCostPence) && allPassed;

console.log('\n=== Testing Cost Aggregation ===');
// Material = 60000 + 5000 = 65000p
// Machine = 25p
// Press = 10000p
// Delivery = 500p
// Total = 65000 + 25 + 10000 + 500 = 75525p
const mockBom = {
  lines: [],
  totalTimberCostPence: 60000,
  totalNailPlateCostPence: 5000,
  totalConsumableCostPence: 0,
  totalMaterialCostPence: 65000,
};
const mockRouting = {
  machineOperations: [],
  pressOperation: pressResult,
  totalMachineTimeSeconds: 50,
  totalMachineShopCostPence: 25,
  totalPressingCostPence: expectedPressCost,
  totalDirectLabourCostPence: expectedPressCost,
};
const aggResult = calculateCostAggregation(mockBom as any, mockRouting as any, 500, 100);
allPassed = test('Aggregation - material cost', 65000, aggResult.totalMaterialCostPence) && allPassed;
allPassed = test('Aggregation - total manufactured cost', 65000 + 25 + expectedPressCost + 500, aggResult.totalManufacturedCostPence) && allPassed;
allPassed = test('Aggregation - cost per unit', (65000 + 25 + expectedPressCost + 500) / 100, aggResult.costPerUnitPence, 0.01) && allPassed;

console.log('\n=== Testing Commercial Overlay ===');
// Sell price = costPerUnit / (1 - margin)
// costPerUnit from above, margin = 30%
const commercialResult = calculateCommercialOverlay(aggResult, 30);
const expectedSellPrice = Math.round(aggResult.costPerUnitPence / 0.7);
allPassed = test('Commercial - sell price per unit', expectedSellPrice, commercialResult.requiredSellPricePence) && allPassed;

console.log('\n=== Testing Full Pipeline (calculateTrussCosting) ===');

// Full pipeline test with batch qty > 1 and inactive machines
const fullInput = {
  name: 'Test Truss Full Pipeline',
  batchQuantity: 50,
  pressOutputPerHour: 20,
  pressMenCount: 2,
  targetGrossMargin: 25, // As percentage (25%)
  deliveryCostPence: 1000,
  timberItems: [
    { itemType: 'top_spar' as const, itemNumber: 1, lengthMm: 2500, quantity: 2, timberProductId: 'timber-1' },
    { itemType: 'bottom_spar' as const, itemNumber: 2, lengthMm: 3000, quantity: 1, timberProductId: 'timber-2' },
  ],
  nailPlates: [
    { plateNumber: 1, nailPlateId: 'plate-1', quantity: 4 },
  ],
  machineOps: [
    { machineId: 'machine-1', machineName: 'SAW', isInUse: true, partsCount: 10, timePerOperationSeconds: 10 },
    { machineId: 'machine-2', machineName: 'DET', isInUse: false, partsCount: 5, timePerOperationSeconds: 15 }, // INACTIVE
  ],
};

const fullResult = calculateTrussCosting(fullInput as any, referenceData);

// Calculate expected values manually (matching frontend formulas)
// Timber 1: unitCost = Math.round(100 * 3) = 300, lineCost = 300 * 2 * 50 = 30000
// Timber 2: unitCost = Math.round(150 * 3) = 450, lineCost = 450 * 1 * 50 = 22500
const expTimberCost = 30000 + 22500; // 52500
allPassed = test('Full pipeline - timber cost', expTimberCost, fullResult.bom.totalTimberCostPence) && allPassed;

// Nail plate: unitCost = Math.round(5 * 2) = 10, lineCost = 10 * 4 * 50 = 2000
const expNailPlateCost = 2000;
allPassed = test('Full pipeline - nail plate cost', expNailPlateCost, fullResult.bom.totalNailPlateCostPence) && allPassed;

// Material cost
allPassed = test('Full pipeline - material cost', expTimberCost + expNailPlateCost, fullResult.bom.totalMaterialCostPence) && allPassed;

// Machine time: only SAW is in use: 10s * 10 parts = 100s
allPassed = test('Full pipeline - machine time (only active)', 100, fullResult.routing.totalMachineTimeSeconds) && allPassed;

// Machine cost: Math.round(100/60 * 30) = 50
allPassed = test('Full pipeline - machine cost', Math.round((100/60) * MACHINE_COST_PER_MINUTE_PENCE), fullResult.routing.totalMachineShopCostPence) && allPassed;

// Press cost: (50/20) * 2 * 1500 = 2.5 * 2 * 1500 = 7500
const expPressCost = Math.round((50/20) * 2 * PRESS_HOURLY_RATE_PENCE);
allPassed = test('Full pipeline - press cost', expPressCost, fullResult.routing.totalPressingCostPence) && allPassed;

// Total manufactured cost
const expMachineCost = Math.round((100/60) * MACHINE_COST_PER_MINUTE_PENCE);
const expTotalMfgCost = expTimberCost + expNailPlateCost + expMachineCost + expPressCost + 1000;
allPassed = test('Full pipeline - total manufactured cost', expTotalMfgCost, fullResult.costAggregation.totalManufacturedCostPence) && allPassed;

// Cost per unit (not rounded in the calculation)
const expCostPerUnit = expTotalMfgCost / 50;
allPassed = test('Full pipeline - cost per unit', expCostPerUnit, fullResult.costAggregation.costPerUnitPence, 0.01) && allPassed;

// Sell price: costPerUnit / (1 - 0.25) = costPerUnit / 0.75
const expSellPrice = Math.round(expCostPerUnit / 0.75);
allPassed = test('Full pipeline - sell price per unit', expSellPrice, fullResult.commercialSummary.sellPricePerUnitPence) && allPassed;

// Verify BOM line quantities are NOT multiplied by batch
allPassed = test('Full pipeline - timber line keeps original qty', 2, fullResult.bom.lines.find(l => l.materialType === 'timber' && (l as any).itemNumber === 1)?.quantity) && allPassed;
allPassed = test('Full pipeline - nail plate line keeps original qty', 4, fullResult.bom.lines.find(l => l.materialType === 'nail_plate')?.quantity) && allPassed;

console.log('\n' + '='.repeat(50));
if (allPassed) {
  console.log('✓ All tests passed! Backend calculations match expected values.');
  process.exit(0);
} else {
  console.log('✗ Some tests failed. Review the output above.');
  process.exit(1);
}

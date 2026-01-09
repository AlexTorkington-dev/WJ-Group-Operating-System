/**
 * WJ Group Costing Engine
 * 
 * Backend service implementing the 5-layer canonical cost model.
 * This module contains all cost calculation logic, moved from frontend.
 * 
 * CRITICAL: All formulas must match existing calculator.tsx exactly.
 * DO NOT modify calculations without validation.
 */

import {
  PRESS_HOURLY_RATE_PENCE,
  MACHINE_COST_PER_MINUTE_PENCE,
  TrussCostingInput,
  CostingReferenceData,
  CostingResult,
  ProductDefinition,
  BillOfMaterials,
  Routing,
  CostAggregation,
  CommercialOverlay,
  CommercialSummary,
  TimberBomLine,
  NailPlateBomLine,
  RoutingOperation,
  PressOperation,
  TimberItemInput,
  NailPlateInput,
  MachineOpInput,
} from '@shared/costing';
import { calculateTimberVolumeM3, calculateTimberCost } from '../utils/timberCost';

/**
 * Get the next available timber length for wastage calculation
 * Matches existing getNextTimberLength function exactly
 */
export function getNextTimberLength(lengthMm: number, timberLengths: CostingReferenceData['timberLengths']): number {
  if (!lengthMm || lengthMm === 0) return 0;
  const sortedLengths = [...timberLengths].sort((a, b) => a.lengthMm - b.lengthMm);
  for (const tl of sortedLengths) {
    if (tl.lengthMm >= lengthMm) {
      return tl.lengthMm;
    }
  }
  return sortedLengths.length > 0 ? sortedLengths[sortedLengths.length - 1].lengthMm : lengthMm;
}

/**
 * Calculate timber BOM lines
 * 
 * Uses VOLUME-BASED pricing when pricePerCubicMetrePence is available:
 *   volume (m³) × pricePerCubicMetrePence × quantity × batchQuantity
 *   Volume = (widthMm/1000) × (heightMm/1000) × (lengthMm/1000)
 * 
 * Falls back to LEGACY per-metre pricing when pricePerCubicMetrePence is missing:
 *   pricePerMetre × (lengthMm / 1000) × quantity × batchQuantity
 * 
 * Example (volume): 25mm × 46mm × 2210mm at £360/m³ (36000 pence/m³)
 * Volume = 0.025 × 0.046 × 2.21 = 0.0025415 m³
 * Cost = 0.0025415 × 36000 = 91.5 pence ≈ £0.92
 */
export function calculateTimberBom(
  timberItems: TimberItemInput[],
  batchQuantity: number,
  referenceData: CostingReferenceData
): { lines: TimberBomLine[]; totalCostPence: number } {
  let totalCostPence = 0;
  
  const lines: TimberBomLine[] = timberItems.map((item) => {
    const product = referenceData.timberProducts.find((p) => p.id === item.timberProductId);
    const costedLengthMm = getNextTimberLength(item.lengthMm, referenceData.timberLengths);
    
    // Get dimensions and pricing from product
    const widthMm = product?.actualWidth || 0;
    const heightMm = product?.actualHeight || 0;
    const pricePerM3Pence = product?.pricePerCubicMetrePence || 0;
    const legacyPricePerMetre = product?.costPricePence || 0;
    
    let unitCostPence: number;
    let displayRate: number;
    
    // Use volume-based pricing if pricePerCubicMetrePence is available
    if (pricePerM3Pence > 0 && widthMm > 0 && heightMm > 0) {
      // Calculate volume in m³ using the DRAWN length (not stock length)
      const volumeM3 = calculateTimberVolumeM3(widthMm, heightMm, item.lengthMm);
      unitCostPence = Math.round(volumeM3 * pricePerM3Pence);
      displayRate = unitCostPence; // Show per-piece cost in rate field
    } else {
      // Fallback to legacy per-metre pricing
      const costedLengthM = costedLengthMm / 1000;
      unitCostPence = Math.round(legacyPricePerMetre * costedLengthM);
      displayRate = unitCostPence; // Show per-piece cost in rate field
    }
    
    // Line cost = unit cost * quantity * batch quantity
    const lineCostPence = unitCostPence * (item.quantity || 1) * batchQuantity;
    
    totalCostPence += lineCostPence;
    
    const dimension = product ? `${product.actualWidth} x ${product.actualHeight}` : undefined;
    
    return {
      materialType: 'timber' as const,
      itemType: item.itemType,
      itemNumber: item.itemNumber,
      timberProductId: item.timberProductId || null,
      timberDimension: dimension || null,
      stockCode: null,
      description: product?.name || `${item.itemType} ${item.itemNumber}`,
      lengthMm: item.lengthMm,
      costedLengthMm,
      quantity: item.quantity || 1, // Original quantity per truss (NOT multiplied by batch)
      unit: 'each' as const,
      ratePence: displayRate, // Per-piece cost for UI display
      unitCostPence,
      extendedCostPence: lineCostPence, // This IS multiplied by batch (unitCost * qty * batch)
    };
  });
  
  return { lines, totalCostPence };
}

/**
 * Calculate nail plate BOM lines
 * Formula: (costPricePence / 100) * 2 * quantity * batchQuantity
 * Note: costPricePence is per 100 plates, so divide by 100
 * Note: * 2 because each joint needs 2 plates (front and back)
 */
export function calculateNailPlateBom(
  nailPlates: NailPlateInput[],
  batchQuantity: number,
  referenceData: CostingReferenceData
): { lines: NailPlateBomLine[]; totalCostPence: number } {
  let totalCostPence = 0;
  
  const lines: NailPlateBomLine[] = nailPlates
    .filter((plate) => plate.quantity > 0)
    .map((plate) => {
      const plateProduct = referenceData.nailPlates.find((p) => p.id === plate.nailPlateId);
      
      // Price per single plate (costPricePence is per 100)
      const pricePerPlate = plateProduct ? plateProduct.costPricePence / 100 : 0;
      
      // Unit cost = price per plate * 2 (front and back)
      const unitCostPence = Math.round(pricePerPlate * 2);
      
      // Line cost = unit cost * quantity * batch quantity
      const lineCostPence = unitCostPence * (plate.quantity || 0) * batchQuantity;
      
      totalCostPence += lineCostPence;
      
      return {
        materialType: 'nail_plate' as const,
        plateNumber: plate.plateNumber,
        nailPlateId: plate.nailPlateId || null,
        plateSize: plateProduct?.plateSize || null,
        stockCode: null,
        description: `Nail Plate ${plate.plateNumber}`,
        quantity: plate.quantity || 0, // Original quantity per truss (NOT multiplied by batch)
        unit: 'each' as const,
        ratePence: pricePerPlate,
        unitCostPence,
        extendedCostPence: lineCostPence, // This IS multiplied by batch (unitCost * qty * batch)
      };
    });
  
  return { lines, totalCostPence };
}

/**
 * Calculate complete Bill of Materials
 */
export function calculateBom(
  input: TrussCostingInput,
  referenceData: CostingReferenceData
): BillOfMaterials {
  const timber = calculateTimberBom(input.timberItems, input.batchQuantity, referenceData);
  const nailPlates = calculateNailPlateBom(input.nailPlates, input.batchQuantity, referenceData);
  
  return {
    lines: [...timber.lines, ...nailPlates.lines],
    totalTimberCostPence: timber.totalCostPence,
    totalNailPlateCostPence: nailPlates.totalCostPence,
    totalConsumableCostPence: 0, // No consumables in current model
    totalMaterialCostPence: timber.totalCostPence + nailPlates.totalCostPence,
  };
}

/**
 * Calculate machine operations
 * Formula: (totalTimeSeconds / 60) * MACHINE_COST_PER_MINUTE_PENCE
 */
export function calculateMachineOperations(
  machineOps: MachineOpInput[],
  referenceData: CostingReferenceData
): { operations: RoutingOperation[]; totalTimeSeconds: number; totalCostPence: number } {
  let totalTimeSeconds = 0;
  
  const operations: RoutingOperation[] = machineOps.map((op) => {
    const machine = referenceData.machines.find((m) => m.id === op.machineId);
    const timePerOp = machine?.operationTimeSeconds || op.timePerOperationSeconds || 0;
    
    // Total time = time per operation * parts count (only if in use)
    const totalTime = op.isInUse ? timePerOp * (op.partsCount || 0) : 0;
    
    // Cost = (time in seconds / 60) * cost per minute
    const costPence = Math.round((totalTime / 60) * MACHINE_COST_PER_MINUTE_PENCE);
    
    if (op.isInUse) {
      totalTimeSeconds += totalTime;
    }
    
    return {
      operationName: op.machineName,
      operationType: 'machine_shop' as const,
      machineId: op.machineId,
      machineType: machine?.name || null,
      isInUse: op.isInUse,
      partsCount: op.partsCount,
      timePerUnitSeconds: timePerOp,
      totalTimeSeconds: totalTime,
      machineRatePence: MACHINE_COST_PER_MINUTE_PENCE,
      operationCostPence: costPence,
    };
  });
  
  // Total machine shop cost
  const totalCostPence = Math.round((totalTimeSeconds / 60) * MACHINE_COST_PER_MINUTE_PENCE);
  
  return { operations, totalTimeSeconds, totalCostPence };
}

/**
 * Calculate press operation
 * Formula: (batchQuantity / pressOutputPerHour) * pressMenCount * PRESS_HOURLY_RATE_PENCE
 */
export function calculatePressOperation(
  batchQuantity: number,
  pressOutputPerHour: number,
  pressMenCount: number
): PressOperation {
  const pressingHours = batchQuantity / (pressOutputPerHour || 15);
  const costPence = Math.round(pressingHours * (pressMenCount || 1) * PRESS_HOURLY_RATE_PENCE);
  
  return {
    operationType: 'pressing',
    batchQuantity,
    pressOutputPerHour: pressOutputPerHour || 15,
    pressMenCount: pressMenCount || 1,
    pressingHours,
    labourRatePence: PRESS_HOURLY_RATE_PENCE,
    operationCostPence: costPence,
  };
}

/**
 * Calculate complete Routing
 */
export function calculateRouting(
  input: TrussCostingInput,
  referenceData: CostingReferenceData
): Routing {
  const machineCalc = calculateMachineOperations(input.machineOps, referenceData);
  const pressOp = calculatePressOperation(
    input.batchQuantity,
    input.pressOutputPerHour,
    input.pressMenCount
  );
  
  return {
    machineOperations: machineCalc.operations,
    pressOperation: pressOp,
    totalMachineTimeSeconds: machineCalc.totalTimeSeconds,
    totalMachineShopCostPence: machineCalc.totalCostPence,
    totalPressingCostPence: pressOp.operationCostPence,
    totalDirectLabourCostPence: pressOp.operationCostPence, // Pressing is the main labor cost
  };
}

/**
 * Calculate Cost Aggregation (the "should cost")
 * Formula: material + machine shop + pressing + delivery
 */
export function calculateCostAggregation(
  bom: BillOfMaterials,
  routing: Routing,
  deliveryCostPence: number,
  batchQuantity: number
): CostAggregation {
  const totalManufacturedCostPence = 
    bom.totalMaterialCostPence +
    routing.totalMachineShopCostPence +
    routing.totalPressingCostPence +
    deliveryCostPence;
  
  const costPerUnitPence = batchQuantity > 0 ? totalManufacturedCostPence / batchQuantity : 0;
  
  return {
    calculationDate: new Date(),
    
    // From BOM
    totalMaterialCostPence: bom.totalMaterialCostPence,
    timberCostPence: bom.totalTimberCostPence,
    nailPlateCostPence: bom.totalNailPlateCostPence,
    consumableCostPence: bom.totalConsumableCostPence,
    
    // From Routing
    machineShopCostPence: routing.totalMachineShopCostPence,
    pressingCostPence: routing.totalPressingCostPence,
    
    // Additional costs
    deliveryCostPence,
    treatmentCostPence: 0, // Not in current model
    overheadAllocationPence: 0, // Not in current model
    
    // Totals
    totalManufacturedCostPence,
    batchQuantity,
    costPerUnitPence,
    
    // Timing
    totalMachineTimeSeconds: routing.totalMachineTimeSeconds,
    pressOutputPerHour: routing.pressOperation?.pressOutputPerHour,
  };
}

/**
 * Calculate Commercial Overlay (pricing and margins)
 * Formula: requiredSellPrice = costPerUnit / (1 - targetMargin)
 * 
 * IMPORTANT: This is SEPARATE from costing - it's a commercial decision
 */
export function calculateCommercialOverlay(
  costAggregation: CostAggregation,
  targetGrossMarginPercent: number
): CommercialOverlay {
  const marginDecimal = targetGrossMarginPercent / 100;
  
  // Sell price formula: cost / (1 - margin)
  // If margin >= 100%, default to 2x cost (safety fallback)
  const requiredSellPricePence = marginDecimal < 1
    ? costAggregation.costPerUnitPence / (1 - marginDecimal)
    : costAggregation.costPerUnitPence * 2;
  
  return {
    totalUnitCostPence: costAggregation.costPerUnitPence,
    targetGrossMargin: marginDecimal,
    requiredSellPricePence: Math.round(requiredSellPricePence),
  };
}

/**
 * Calculate Commercial Summary for batch
 */
export function calculateCommercialSummary(
  costAggregation: CostAggregation,
  commercial: CommercialOverlay
): CommercialSummary {
  return {
    batchQuantity: costAggregation.batchQuantity,
    costPerUnitPence: Math.round(costAggregation.costPerUnitPence),
    sellPricePerUnitPence: Math.round(commercial.requiredSellPricePence),
    totalBatchCostPence: costAggregation.totalManufacturedCostPence,
    totalBatchSellPricePence: Math.round(commercial.requiredSellPricePence * costAggregation.batchQuantity),
    targetGrossMargin: commercial.targetGrossMargin,
    actualGrossMargin: commercial.targetGrossMargin, // Same as target when using calculated price
  };
}

/**
 * Main Costing Engine - Calculate complete truss costing
 * 
 * This is the orchestrator that runs all 5 layers in sequence:
 * 1. Product Definition
 * 2. Bill of Materials
 * 3. Routing / Operations
 * 4. Cost Aggregation
 * 5. Commercial Overlay
 */
export function calculateTrussCosting(
  input: TrussCostingInput,
  referenceData: CostingReferenceData
): CostingResult {
  // 1. Product Definition
  const product: ProductDefinition = {
    productType: 'roof_truss',
    status: 'draft',
    name: input.name,
    projectReference: input.projectReference,
    companyId: input.companyId,
    contactId: input.contactId,
    batchQuantity: input.batchQuantity,
  };
  
  // 2. Bill of Materials
  const bom = calculateBom(input, referenceData);
  
  // 3. Routing / Operations
  const routing = calculateRouting(input, referenceData);
  
  // 4. Cost Aggregation
  const costAggregation = calculateCostAggregation(
    bom,
    routing,
    input.deliveryCostPence,
    input.batchQuantity
  );
  
  // 5. Commercial Overlay
  const commercial = calculateCommercialOverlay(
    costAggregation,
    input.targetGrossMargin
  );
  
  // Commercial Summary
  const commercialSummary = calculateCommercialSummary(costAggregation, commercial);
  
  return {
    product,
    bom,
    routing,
    costAggregation,
    commercial,
    commercialSummary,
  };
}

/**
 * Prepare payload for saving to database
 * Maps CostingResult to the format expected by storage
 */
export function prepareSavePayload(
  input: TrussCostingInput,
  result: CostingResult
) {
  return {
    name: input.name,
    projectReference: input.projectReference || null,
    companyId: input.companyId || null,
    contactId: input.contactId || null,
    batchQuantity: input.batchQuantity,
    pressOutputPerHour: input.pressOutputPerHour,
    pressMenCount: input.pressMenCount,
    targetGrossMargin: input.targetGrossMargin / 100, // Convert to decimal for storage
    deliveryCostPence: input.deliveryCostPence,
    materialCostPence: result.bom.totalMaterialCostPence,
    machineShopCostPence: result.routing.totalMachineShopCostPence,
    pressingCostPence: result.routing.totalPressingCostPence,
    totalManufacturedCostPence: result.costAggregation.totalManufacturedCostPence,
    sellPricePence: result.commercialSummary.totalBatchSellPricePence,
    totalMachineTimeSeconds: result.routing.totalMachineTimeSeconds,
    status: 'draft',
    
    // Timber items
    timberItems: result.bom.lines
      .filter((line): line is TimberBomLine => line.materialType === 'timber')
      .map((line, idx) => ({
        itemType: line.itemType,
        itemNumber: line.itemNumber,
        timberProductId: line.timberProductId,
        lengthMm: line.lengthMm,
        costedLengthMm: line.costedLengthMm,
        quantity: input.timberItems[idx]?.quantity || 1,
        unitCostPence: line.unitCostPence,
        totalCostPence: line.extendedCostPence,
        timberDimension: line.timberDimension,
        sortOrder: idx,
      })),
    
    // Nail plates
    nailPlates: result.bom.lines
      .filter((line): line is NailPlateBomLine => line.materialType === 'nail_plate')
      .map((line, idx) => ({
        plateNumber: line.plateNumber,
        nailPlateId: line.nailPlateId,
        quantity: input.nailPlates.find(p => p.plateNumber === line.plateNumber)?.quantity || 0,
        plateSize: line.plateSize,
        unitCostPence: line.unitCostPence,
        totalCostPence: line.extendedCostPence,
        sortOrder: idx,
      })),
    
    // Machine ops
    machineOps: result.routing.machineOperations
      .filter((op) => op.isInUse)
      .map((op, idx) => ({
        machineId: op.machineId,
        machineName: op.operationName,
        isInUse: op.isInUse,
        partsCount: op.partsCount,
        timePerOperationSeconds: op.timePerUnitSeconds,
        totalTimeSeconds: op.totalTimeSeconds,
        costPence: op.operationCostPence,
        sortOrder: idx,
      })),
  };
}

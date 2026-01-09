/**
 * WJ Group Canonical Costing Model
 * 
 * This module defines the 5-layer cost model structure:
 * 1. Product Definition - What we're costing (drivers, specs, references)
 * 2. Bill of Materials (BOM) - Itemized materials with quantities and rates
 * 3. Routing / Operations - Machine and labor operations with times and costs
 * 4. Cost Aggregation - True unit cost calculation (the "should cost")
 * 5. Commercial Overlay - Pricing, margins, and sell prices (separate from costing)
 * 
 * RULE: If two products have identical drivers, they must cost identically.
 * RULE: Pricing must be separate from costing - never mix the two layers.
 */

// ============================================================================
// CONSTANTS - These match the existing Excel/portal values exactly
// ============================================================================

/** Press labour hourly rate in pence (£15.00/hour) */
export const PRESS_HOURLY_RATE_PENCE = 1500;

/** Machine shop cost per minute in pence (£0.30/minute) */
export const MACHINE_COST_PER_MINUTE_PENCE = 30;

// ============================================================================
// 1. PRODUCT DEFINITION
// ============================================================================

/** Product status lifecycle */
export type ProductStatus = 'draft' | 'active' | 'obsolete';

/** Product type for categorization */
export type ProductType = 'roof_truss' | 'i_beam' | 'other';

/** Timber item types within a truss */
export type TimberItemType = 'top_spar' | 'bottom_spar' | 'brace' | 'noggin';

/**
 * Product Definition - the geometric and specification drivers
 * These determine what materials and operations are needed
 */
export interface ProductDefinition {
  productId?: string;
  productType: ProductType;
  revision?: number;
  status: ProductStatus;
  name: string;
  projectReference?: string | null;
  companyId?: string | null;
  contactId?: string | null;
  
  // Geometric drivers (for roof truss)
  batchQuantity: number;
  
  // Treatment / fire spec
  treatmentSpec?: string | null;
  fireSpec?: string | null;
  
  // Linked drawings
  drawingReferences?: string[];
}

// ============================================================================
// 2. BILL OF MATERIALS (BOM)
// ============================================================================

/** Material types in BOM */
export type MaterialType = 'timber' | 'nail_plate' | 'consumable';

/** Unit of measure for BOM lines */
export type BomUnit = 'each' | 'metre' | 'kg' | 'pack';

/**
 * Base BOM line - common fields for all material types
 */
export interface BomLineBase {
  materialType: MaterialType;
  stockCode?: string | null;
  description: string;
  quantity: number;
  unit: BomUnit;
  ratePence: number;          // Cost rate per unit in pence
  extendedCostPence: number;  // quantity * ratePence (calculated)
}

/**
 * Timber BOM line - specific to timber items
 */
export interface TimberBomLine extends BomLineBase {
  materialType: 'timber';
  itemType: TimberItemType;
  itemNumber: number;
  timberProductId?: string | null;
  timberDimension?: string | null;  // e.g., "47 x 97"
  lengthMm: number;                 // Original length from drawing
  costedLengthMm: number;           // Rounded up to next available timber length
  unitCostPence: number;            // Cost per single piece
}

/**
 * Nail plate BOM line
 */
export interface NailPlateBomLine extends BomLineBase {
  materialType: 'nail_plate';
  plateNumber: number;
  nailPlateId?: string | null;
  plateSize?: string | null;
  unitCostPence: number;
}

/**
 * Consumables BOM line (for future extensibility)
 */
export interface ConsumableBomLine extends BomLineBase {
  materialType: 'consumable';
  consumableType?: string;
}

/** Union type for all BOM lines */
export type BomLine = TimberBomLine | NailPlateBomLine | ConsumableBomLine;

/**
 * Complete Bill of Materials for a product
 */
export interface BillOfMaterials {
  productId?: string;
  lines: BomLine[];
  totalTimberCostPence: number;
  totalNailPlateCostPence: number;
  totalConsumableCostPence: number;
  totalMaterialCostPence: number;
}

// ============================================================================
// 3. ROUTING / OPERATIONS
// ============================================================================

/** Operation types */
export type OperationType = 'cutting' | 'assembly' | 'pressing' | 'handling' | 'machine_shop';

/**
 * Individual operation in the routing
 */
export interface RoutingOperation {
  operationId?: string;
  operationName: string;
  operationType: OperationType;
  machineId?: string | null;
  machineType?: string | null;
  
  isInUse: boolean;
  partsCount: number;
  timePerUnitSeconds: number;
  totalTimeSeconds: number;
  
  labourRatePence?: number;     // Labour rate per hour in pence
  machineRatePence?: number;    // Machine rate per minute in pence
  operationCostPence: number;   // Total cost for this operation
}

/**
 * Press operation - specific to truss pressing
 */
export interface PressOperation {
  operationType: 'pressing';
  batchQuantity: number;
  pressOutputPerHour: number;
  pressMenCount: number;
  pressingHours: number;
  labourRatePence: number;
  operationCostPence: number;
}

/**
 * Complete routing for a product
 */
export interface Routing {
  productId?: string;
  machineOperations: RoutingOperation[];
  pressOperation?: PressOperation;
  totalMachineTimeSeconds: number;
  totalMachineShopCostPence: number;
  totalPressingCostPence: number;
  totalDirectLabourCostPence: number;
}

// ============================================================================
// 4. COST AGGREGATION - The "Should Cost"
// ============================================================================

/**
 * Aggregated cost summary - the true unit cost
 * This is what the product SHOULD cost to manufacture
 */
export interface CostAggregation {
  productId?: string;
  costVersion?: number;
  calculationDate: Date;
  
  // From BOM
  totalMaterialCostPence: number;
  timberCostPence: number;
  nailPlateCostPence: number;
  consumableCostPence: number;
  
  // From Routing
  machineShopCostPence: number;
  pressingCostPence: number;
  
  // Additional costs
  deliveryCostPence: number;
  treatmentCostPence: number;
  overheadAllocationPence: number;
  
  // Totals
  totalManufacturedCostPence: number;  // Sum of all costs
  
  // Per unit (for batch costing)
  batchQuantity: number;
  costPerUnitPence: number;
  
  // Timing info
  totalMachineTimeSeconds: number;
  pressOutputPerHour?: number;
}

// ============================================================================
// 5. COMMERCIAL OVERLAY - Pricing & Margins (SEPARATE FROM COST)
// ============================================================================

/**
 * Commercial overlay for pricing decisions
 * This is NOT part of the cost calculation - it's a separate concern
 */
export interface CommercialOverlay {
  productId?: string;
  customerId?: string | null;
  
  // Cost inputs (from Cost Aggregation)
  totalUnitCostPence: number;
  
  // Margin settings
  targetGrossMargin: number;  // As decimal, e.g., 0.30 for 30%
  
  // Calculated prices
  requiredSellPricePence: number;  // totalUnitCost / (1 - targetMargin)
  
  // Actual pricing (if overridden)
  currentSellPricePence?: number;
  
  // Margin analysis
  actualMargin?: number;
  marginGapPence?: number;  // Difference between required and actual
}

/**
 * Commercial summary for batch
 */
export interface CommercialSummary {
  batchQuantity: number;
  costPerUnitPence: number;
  sellPricePerUnitPence: number;
  totalBatchCostPence: number;
  totalBatchSellPricePence: number;
  targetGrossMargin: number;
  actualGrossMargin: number;
}

// ============================================================================
// COMPLETE COSTING RESULT
// ============================================================================

/**
 * Complete costing calculation result with all 5 layers
 */
export interface CostingResult {
  product: ProductDefinition;
  bom: BillOfMaterials;
  routing: Routing;
  costAggregation: CostAggregation;
  commercial: CommercialOverlay;
  commercialSummary: CommercialSummary;
}

// ============================================================================
// INPUT TYPES FOR CALCULATION
// ============================================================================

/**
 * Input for timber item calculation
 */
export interface TimberItemInput {
  itemType: TimberItemType;
  itemNumber: number;
  timberProductId?: string;
  lengthMm: number;
  quantity: number;
}

/**
 * Input for nail plate calculation
 */
export interface NailPlateInput {
  plateNumber: number;
  nailPlateId?: string;
  quantity: number;
}

/**
 * Input for machine operation
 */
export interface MachineOpInput {
  machineId: string;
  machineName: string;
  isInUse: boolean;
  partsCount: number;
  timePerOperationSeconds?: number;
}

/**
 * Complete input for truss costing calculation
 */
export interface TrussCostingInput {
  // Product definition
  name: string;
  projectReference?: string;
  companyId?: string;
  contactId?: string;
  
  // Batch settings
  batchQuantity: number;
  
  // Press settings
  pressOutputPerHour: number;
  pressMenCount: number;
  
  // Margin settings
  targetGrossMargin: number;  // As percentage, e.g., 30 for 30%
  
  // Delivery
  deliveryCostPence: number;
  
  // BOM inputs
  timberItems: TimberItemInput[];
  nailPlates: NailPlateInput[];
  
  // Routing inputs
  machineOps: MachineOpInput[];
}

/**
 * Reference data needed for calculations
 */
export interface CostingReferenceData {
  timberProducts: Array<{
    id: string;
    name: string;
    actualWidth: number;
    actualHeight: number;
    costPricePence: number;  // Per metre (legacy)
    pricePerCubicMetrePence: number;  // Per m³ in pence (e.g. £360/m³ = 36000)
  }>;
  nailPlates: Array<{
    id: string;
    plateSize: string;
    costPricePence: number;  // Per 100 plates
  }>;
  machines: Array<{
    id: string;
    name: string;
    operationTimeSeconds: number;
  }>;
  timberLengths: Array<{
    id: string;
    lengthMm: number;
  }>;
}

/**
 * Timber cost calculation utilities
 * 
 * These are the ONLY functions that should be used to calculate timber volume and cost.
 * All dimensions must be provided in millimetres.
 */

/**
 * Calculate timber volume in m³ from mm inputs
 * 
 * Note: Validates that dimensions are positive but allows large sections
 * (some timber can exceed 100mm in width/depth)
 */
export function calculateTimberVolumeM3(
  widthMm: number,
  depthMm: number,
  lengthMm: number
): number {
  if (widthMm <= 0 || depthMm <= 0 || lengthMm <= 0) {
    return 0; // Return 0 for invalid dimensions instead of throwing
  }
  
  return (
    (widthMm / 1000) *
    (depthMm / 1000) *
    (lengthMm / 1000)
  );
}

/**
 * Calculate timber cost (£) from mm inputs and £/m³ rate
 * 
 * @param widthMm - Width in millimetres (e.g. 25)
 * @param depthMm - Depth in millimetres (e.g. 46)
 * @param lengthMm - Length in millimetres (e.g. 2210)
 * @param pricePerM3 - Price per cubic metre in £ (e.g. 550)
 * @returns Cost in £
 * 
 * Example:
 *   widthMm = 25, depthMm = 46, lengthMm = 2210, pricePerM3 = 550
 *   volume = 0.025 × 0.046 × 2.21 = 0.0025415 m³
 *   cost = 0.0025415 × 550 ≈ £1.40
 */
export function calculateTimberCost(
  widthMm: number,
  depthMm: number,
  lengthMm: number,
  pricePerM3: number
): number {
  const volumeM3 = calculateTimberVolumeM3(widthMm, depthMm, lengthMm);
  return volumeM3 * pricePerM3;
}

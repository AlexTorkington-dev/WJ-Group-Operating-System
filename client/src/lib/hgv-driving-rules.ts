/**
 * UK HGV Driving Time Directive Rules
 * Based on EU Regulation 561/2006 (still applicable in UK post-Brexit)
 * 
 * Key Rules:
 * - Maximum 4.5 hours continuous driving before a 45-minute break
 * - Break can be split: 15 minutes + 30 minutes (in that order)
 * - Maximum 9 hours daily driving (can extend to 10 hours twice per week)
 * - Maximum 56 hours weekly driving
 * - Maximum 90 hours fortnightly driving
 */

export interface DrivingSegment {
  type: 'driving' | 'break';
  duration: number; // in minutes
  description: string;
}

export interface JourneyBreakdown {
  totalDrivingTime: number; // in minutes
  totalBreakTime: number; // in minutes
  totalJourneyTime: number; // in minutes
  segments: DrivingSegment[];
  warnings: string[];
  exceedsDailyLimit: boolean;
  exceedsExtendedLimit: boolean;
}

// Constants based on UK HGV regulations
const MAX_CONTINUOUS_DRIVING_MINUTES = 270; // 4.5 hours = 270 minutes
const STANDARD_BREAK_MINUTES = 45;
const SPLIT_BREAK_FIRST = 15;
const SPLIT_BREAK_SECOND = 30;
const DAILY_DRIVING_LIMIT_MINUTES = 540; // 9 hours = 540 minutes
const EXTENDED_DAILY_LIMIT_MINUTES = 600; // 10 hours = 600 minutes (twice per week max)

/**
 * Calculate the journey breakdown with required breaks
 * @param estimatedDrivingMinutes - Total driving time in minutes (excluding breaks)
 * @returns Journey breakdown with segments, breaks, and warnings
 */
export function calculateJourneyBreakdown(estimatedDrivingMinutes: number): JourneyBreakdown {
  const segments: DrivingSegment[] = [];
  const warnings: string[] = [];
  let remainingDriving = estimatedDrivingMinutes;
  let totalBreakTime = 0;

  // Check daily limits
  const exceedsDailyLimit = estimatedDrivingMinutes > DAILY_DRIVING_LIMIT_MINUTES;
  const exceedsExtendedLimit = estimatedDrivingMinutes > EXTENDED_DAILY_LIMIT_MINUTES;

  if (exceedsExtendedLimit) {
    warnings.push(`Journey exceeds maximum daily driving limit of 10 hours. This journey cannot be completed in a single day and requires an overnight rest.`);
  } else if (exceedsDailyLimit) {
    warnings.push(`Journey exceeds standard 9-hour daily limit. Extended 10-hour driving is only permitted twice per week.`);
  }

  // Build segments
  while (remainingDriving > 0) {
    // Driving segment (max 4.5 hours)
    const drivingDuration = Math.min(remainingDriving, MAX_CONTINUOUS_DRIVING_MINUTES);
    
    segments.push({
      type: 'driving',
      duration: drivingDuration,
      description: `Drive for ${formatDuration(drivingDuration)}`
    });
    
    remainingDriving -= drivingDuration;

    // Add break if more driving remains
    if (remainingDriving > 0) {
      segments.push({
        type: 'break',
        duration: STANDARD_BREAK_MINUTES,
        description: `Mandatory 45-minute break (or 15 + 30 min split)`
      });
      totalBreakTime += STANDARD_BREAK_MINUTES;
    }
  }

  // Add warning for journeys approaching the 4.5 hour limit
  if (estimatedDrivingMinutes > 240 && estimatedDrivingMinutes <= MAX_CONTINUOUS_DRIVING_MINUTES) {
    warnings.push(`Journey approaching 4.5-hour limit. Consider taking a break before reaching destination.`);
  }

  return {
    totalDrivingTime: estimatedDrivingMinutes,
    totalBreakTime,
    totalJourneyTime: estimatedDrivingMinutes + totalBreakTime,
    segments,
    warnings,
    exceedsDailyLimit,
    exceedsExtendedLimit
  };
}

/**
 * Format duration in minutes to human-readable string
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  
  if (hours === 0) {
    return `${mins} min`;
  } else if (mins === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${mins}m`;
  }
}

/**
 * Get a summary of HGV driving rules for display
 */
export function getHGVRulesSummary(): string[] {
  return [
    "Maximum 4.5 hours continuous driving before a 45-minute break",
    "Break can be split: 15 minutes first, then 30 minutes",
    "Maximum 9 hours daily driving (10 hours twice per week)",
    "11 hours minimum daily rest period",
    "Maximum 56 hours weekly driving"
  ];
}

/**
 * Calculate if a driver can complete a journey based on their current driving time
 * @param currentDrivingToday - Minutes already driven today
 * @param journeyDrivingTime - Estimated journey driving time in minutes
 * @returns Object with canComplete flag and reason
 */
export function canCompleteJourney(
  currentDrivingToday: number,
  journeyDrivingTime: number
): { canComplete: boolean; reason: string; useExtended: boolean } {
  const totalDriving = currentDrivingToday + journeyDrivingTime;
  
  if (totalDriving <= DAILY_DRIVING_LIMIT_MINUTES) {
    return {
      canComplete: true,
      reason: `Within standard 9-hour daily limit`,
      useExtended: false
    };
  } else if (totalDriving <= EXTENDED_DAILY_LIMIT_MINUTES) {
    return {
      canComplete: true,
      reason: `Requires extended 10-hour limit (only twice per week)`,
      useExtended: true
    };
  } else {
    return {
      canComplete: false,
      reason: `Exceeds maximum 10-hour daily limit. Journey must be split across multiple days.`,
      useExtended: false
    };
  }
}

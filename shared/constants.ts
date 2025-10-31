export const WJ_DIVISIONS = [
  'WJ Timber Treatments',
  'WJ Fire Retardant Ltd',
  'WJ Components',
  'DeckWright',
] as const;

export type WJDivision = typeof WJ_DIVISIONS[number];

export const DIVISION_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'WJ Timber Treatments': {
    bg: 'bg-[#2FAC66]/10',
    text: 'text-[#2FAC66]',
    border: 'border-[#2FAC66]/20',
  },
  'WJ Fire Retardant Ltd': {
    bg: 'bg-[#DB2128]/10',
    text: 'text-[#DB2128]',
    border: 'border-[#DB2128]/20',
  },
  'WJ Components': {
    bg: 'bg-[#009FE3]/10',
    text: 'text-[#009FE3]',
    border: 'border-[#009FE3]/20',
  },
  'DeckWright': {
    bg: 'bg-[#F28C00]/10',
    text: 'text-[#F28C00]',
    border: 'border-[#F28C00]/20',
  },
};

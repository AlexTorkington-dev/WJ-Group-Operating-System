import { Badge } from "@/components/ui/badge";

interface DivisionBadgeProps {
  division: string | null | undefined;
  className?: string;
}

const DIVISION_BADGE_CLASSES: Record<string, string> = {
  'DeckWright': 'badge-deckwright',
  'WJ Fire Retardant Ltd': 'badge-firewright',
  'WJ Timber Treatments': 'badge-timber',
  'WJ Components': 'badge-components',
};

export function DivisionBadge({ division, className }: DivisionBadgeProps) {
  if (!division) return null;

  const badgeClass = DIVISION_BADGE_CLASSES[division];
  if (!badgeClass) {
    return (
      <Badge 
        variant="outline" 
        data-testid={`division-badge-${division.toLowerCase().replace(/\s+/g, "-")}`}
      >
        {division}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className={`${badgeClass} border ${className || ''}`}
      data-testid={`division-badge-${division.toLowerCase().replace(/\s+/g, "-")}`}
    >
      {division}
    </Badge>
  );
}

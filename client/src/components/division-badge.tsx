import { Badge } from "@/components/ui/badge";
import { DIVISION_COLORS } from "@shared/constants";

interface DivisionBadgeProps {
  division: string | null | undefined;
  className?: string;
}

export function DivisionBadge({ division, className }: DivisionBadgeProps) {
  if (!division) return null;

  const colors = DIVISION_COLORS[division];
  if (!colors) return <Badge variant="outline">{division}</Badge>;

  return (
    <Badge
      variant="outline"
      className={`${colors.bg} ${colors.text} ${colors.border} border ${className || ''}`}
    >
      {division}
    </Badge>
  );
}

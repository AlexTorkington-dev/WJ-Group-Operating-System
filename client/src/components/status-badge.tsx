import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { LucideIcon, Check, AlertCircle, XCircle, Info, Archive } from "lucide-react";

const statusBadgeVariants = cva(
  "inline-flex items-center rounded-md font-semibold transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        success: "status-success",
        warning: "status-warning",
        error: "status-error",
        info: "status-info",
        neutral: "bg-muted text-muted-foreground",
      },
      size: {
        sm: "px-1.5 py-0.5 text-[10px] gap-1",
        default: "px-2 py-0.5 text-xs gap-1.5",
        lg: "px-2.5 py-1 text-sm gap-2",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "default",
    },
  }
);

const dotVariants = cva("rounded-full flex-shrink-0", {
  variants: {
    variant: {
      success: "bg-[hsl(var(--status-success))]",
      warning: "bg-[hsl(var(--status-warning))]",
      error: "bg-[hsl(var(--status-error))]",
      info: "bg-[hsl(var(--status-info))]",
      neutral: "bg-muted-foreground",
    },
    size: {
      sm: "w-1.5 h-1.5",
      default: "w-2 h-2",
      lg: "w-2.5 h-2.5",
    },
  },
  defaultVariants: {
    variant: "neutral",
    size: "default",
  },
});

export type StatusVariant = "success" | "warning" | "error" | "info" | "neutral";

export interface StatusBadgeProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children">,
    VariantProps<typeof statusBadgeVariants> {
  children: React.ReactNode;
  icon?: LucideIcon;
  showIcon?: boolean;
  showDot?: boolean;
}

const variantIcons: Record<StatusVariant, LucideIcon> = {
  success: Check,
  warning: AlertCircle,
  error: XCircle,
  info: Info,
  neutral: Archive,
};

const iconSizeMap: Record<"sm" | "default" | "lg", string> = {
  sm: "w-2.5 h-2.5",
  default: "w-3 h-3",
  lg: "w-4 h-4",
};

export function StatusBadge({
  className,
  variant = "neutral",
  size = "default",
  children,
  icon,
  showIcon = false,
  showDot = false,
  ...props
}: StatusBadgeProps) {
  const IconComponent = icon || (variant ? variantIcons[variant] : variantIcons.neutral);
  const iconSize = iconSizeMap[size || "default"];

  return (
    <div
      className={cn(statusBadgeVariants({ variant, size }), className)}
      data-testid={`status-badge-${variant}`}
      {...props}
    >
      {showDot && (
        <span
          className={cn(dotVariants({ variant, size }))}
          data-testid="status-badge-dot"
        />
      )}
      {showIcon && !showDot && (
        <IconComponent
          className={cn(iconSize, "flex-shrink-0")}
          data-testid="status-badge-icon"
        />
      )}
      <span data-testid="status-badge-text">{children}</span>
    </div>
  );
}

const STATUS_MAP: Record<string, StatusVariant> = {
  won: "success",
  completed: "success",
  active: "success",
  approved: "success",
  "closed won": "success",
  paid: "success",
  confirmed: "success",
  
  pending: "warning",
  "in progress": "warning",
  draft: "warning",
  review: "warning",
  "pending review": "warning",
  processing: "warning",
  waiting: "warning",
  "on hold": "warning",
  
  lost: "error",
  rejected: "error",
  cancelled: "error",
  critical: "error",
  failed: "error",
  "closed lost": "error",
  overdue: "error",
  expired: "error",
  
  new: "info",
  open: "info",
  assigned: "info",
  scheduled: "info",
  started: "info",
  
  archived: "neutral",
  closed: "neutral",
  inactive: "neutral",
  unknown: "neutral",
};

export function getStatusVariant(status: string | null | undefined): StatusVariant {
  if (!status) return "neutral";
  const normalized = status.toLowerCase().trim();
  return STATUS_MAP[normalized] || "neutral";
}

export function getStatusLabel(status: string | null | undefined): string {
  if (!status) return "Unknown";
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export function AutoStatusBadge({
  status,
  className,
  size = "default",
  showIcon = false,
  showDot = false,
  label,
  ...props
}: {
  status: string | null | undefined;
  className?: string;
  size?: "sm" | "default" | "lg";
  showIcon?: boolean;
  showDot?: boolean;
  label?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "children">) {
  const variant = getStatusVariant(status);
  const displayLabel = label || getStatusLabel(status);

  return (
    <StatusBadge
      variant={variant}
      size={size}
      showIcon={showIcon}
      showDot={showDot}
      className={className}
      data-testid={`auto-status-badge-${status?.toLowerCase().replace(/\s+/g, "-") || "unknown"}`}
      {...props}
    >
      {displayLabel}
    </StatusBadge>
  );
}

export { statusBadgeVariants };

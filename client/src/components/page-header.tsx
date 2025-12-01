import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  testId?: string;
}

export function PageHeader({ 
  title, 
  description, 
  actions, 
  icon,
  className,
  testId = "page-header"
}: PageHeaderProps) {
  return (
    <div className={cn("page-header", className)} data-testid={testId}>
      <div className="page-header-row">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              {icon}
            </div>
          )}
          <div>
            <h1 className="page-title" data-testid="text-page-title">{title}</h1>
            {description && (
              <p className="page-description" data-testid="text-page-description">{description}</p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex items-center gap-2" data-testid="page-header-actions">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

interface PageSectionProps {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function PageSection({ 
  title, 
  description, 
  actions,
  children, 
  className 
}: PageSectionProps) {
  return (
    <section className={cn("space-y-4", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            {title && <h2 className="text-lg font-semibold">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

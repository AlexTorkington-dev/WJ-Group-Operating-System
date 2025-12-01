import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Wrench, ClipboardList, HardHat, Calendar, ArrowRight } from "lucide-react";
import { SECTIONS } from "@/lib/navigation-config";

export default function MaintenanceDashboard() {
  return (
    <div className="space-y-6" data-testid="maintenance-dashboard">
      <PageHeader
        title="Maintenance & Engineering"
        description="Equipment maintenance, work orders, and facility management"
        icon={<Wrench className="h-5 w-5 text-primary" />}
        testId="maintenance-page-header"
      />

      <PageSection title="Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="maintenance-stats-grid">
          <StatCard
            title="Open Work Orders"
            value="0"
            icon={ClipboardList}
            variant="blue"
            testId="stat-open-work-orders"
          />
          <StatCard
            title="Equipment Items"
            value="0"
            icon={HardHat}
            variant="green"
            testId="stat-equipment-items"
          />
          <StatCard
            title="Scheduled Today"
            value="0"
            icon={Calendar}
            variant="orange"
            testId="stat-scheduled-today"
          />
          <StatCard
            title="Overdue Tasks"
            value="0"
            icon={Wrench}
            variant="red"
            testId="stat-overdue-tasks"
          />
        </div>
      </PageSection>

      <PageSection title="Quick Access">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="maintenance-quick-access">
          {SECTIONS.maintenance.menuItems.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.url} href={item.url}>
                <Card 
                  className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group h-full"
                  data-testid={`card-quick-access-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 transition-transform group-hover:scale-110">
                        <Icon className="h-4 w-4 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground">Coming soon</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </PageSection>

      <PageSection title="Coming Soon">
        <Card className="p-8" data-testid="maintenance-coming-soon">
          <div className="flex flex-col items-center justify-center text-center">
            <Wrench className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">Maintenance Module Under Development</h3>
            <p className="text-muted-foreground max-w-md">
              This module will provide comprehensive equipment maintenance tracking, 
              work order management, preventive maintenance scheduling, and facility management tools.
            </p>
          </div>
        </Card>
      </PageSection>
    </div>
  );
}

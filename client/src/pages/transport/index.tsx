import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Truck, Route, MapPin, Clock, ArrowRight } from "lucide-react";
import { SECTIONS } from "@/lib/navigation-config";

export default function TransportDashboard() {
  return (
    <div className="space-y-6" data-testid="transport-dashboard">
      <PageHeader
        title="Transport Planning"
        description="Fleet management, route planning, and delivery logistics"
        icon={<Truck className="h-5 w-5 text-primary" />}
        testId="transport-page-header"
      />

      <PageSection title="Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="transport-stats-grid">
          <StatCard
            title="Active Vehicles"
            value="0"
            icon={Truck}
            variant="blue"
            testId="stat-active-vehicles"
          />
          <StatCard
            title="Routes Today"
            value="0"
            icon={Route}
            variant="green"
            testId="stat-routes-today"
          />
          <StatCard
            title="Pending Deliveries"
            value="0"
            icon={MapPin}
            variant="orange"
            testId="stat-pending-deliveries"
          />
          <StatCard
            title="On Schedule"
            value="0%"
            icon={Clock}
            variant="red"
            testId="stat-on-schedule"
          />
        </div>
      </PageSection>

      <PageSection title="Quick Access">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="transport-quick-access">
          {SECTIONS.transport.menuItems.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.url} href={item.url}>
                <Card 
                  className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group h-full"
                  data-testid={`card-quick-access-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 transition-transform group-hover:scale-110">
                        <Icon className="h-4 w-4 text-cyan-600" />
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
        <Card className="p-8" data-testid="transport-coming-soon">
          <div className="flex flex-col items-center justify-center text-center">
            <Truck className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">Transport Module Under Development</h3>
            <p className="text-muted-foreground max-w-md">
              This module will provide fleet management, route optimization, 
              delivery scheduling, vehicle tracking, and logistics coordination tools.
            </p>
          </div>
        </Card>
      </PageSection>
    </div>
  );
}

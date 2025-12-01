import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { Shield, AlertTriangle, ClipboardList, CheckSquare, ArrowRight, HeartPulse } from "lucide-react";
import { SECTIONS } from "@/lib/navigation-config";

export default function HealthSafetyDashboard() {
  return (
    <div className="space-y-6" data-testid="hs-dashboard">
      <PageHeader
        title="Health & Safety"
        description="Safety compliance, incident reporting, and risk assessments"
        icon={<Shield className="h-5 w-5 text-primary" />}
        testId="hs-page-header"
      />

      <PageSection title="Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="hs-stats-grid">
          <StatCard
            title="Open Incidents"
            value="0"
            icon={AlertTriangle}
            variant="red"
            testId="stat-open-incidents"
          />
          <StatCard
            title="Risk Assessments"
            value="0"
            changeLabel="Active"
            icon={ClipboardList}
            variant="orange"
            testId="stat-risk-assessments"
          />
          <StatCard
            title="Compliance Tasks"
            value="0"
            icon={CheckSquare}
            variant="green"
            testId="stat-compliance-tasks"
          />
          <StatCard
            title="Days Since Incident"
            value="0"
            icon={HeartPulse}
            variant="blue"
            testId="stat-days-since-incident"
          />
        </div>
      </PageSection>

      <PageSection title="Quick Access">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="hs-quick-access">
          {SECTIONS.hs.menuItems.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.url} href={item.url}>
                <Card 
                  className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group h-full"
                  data-testid={`card-quick-access-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 transition-transform group-hover:scale-110">
                        <Icon className="h-4 w-4 text-red-600" />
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
        <Card className="p-8" data-testid="hs-coming-soon">
          <div className="flex flex-col items-center justify-center text-center">
            <Shield className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">Health & Safety Module Under Development</h3>
            <p className="text-muted-foreground max-w-md">
              This module will provide incident reporting, risk assessment management, 
              safety compliance tracking, and audit documentation.
            </p>
          </div>
        </Card>
      </PageSection>
    </div>
  );
}

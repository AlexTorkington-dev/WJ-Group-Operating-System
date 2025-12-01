import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Shield, Users, HeartPulse, AlertTriangle, Target, ArrowRight } from "lucide-react";
import { SECTIONS } from "@/lib/navigation-config";

export default function HRDashboard() {
  return (
    <div className="space-y-6" data-testid="hr-dashboard">
      <PageHeader
        title="H&S and HR"
        description="Health, safety, human resources, and employee management"
        icon={<Shield className="h-5 w-5 text-primary" />}
        testId="hr-page-header"
      />

      <PageSection title="Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="hr-stats-grid">
          <StatCard
            title="Total Employees"
            value="0"
            icon={Users}
            variant="blue"
            testId="stat-total-employees"
          />
          <StatCard
            title="Safety Incidents"
            value="0"
            changeLabel="This month"
            icon={AlertTriangle}
            variant="green"
            testId="stat-safety-incidents"
          />
          <StatCard
            title="Training Due"
            value="0"
            icon={Target}
            variant="orange"
            testId="stat-training-due"
          />
          <StatCard
            title="Days Since Incident"
            value="0"
            icon={HeartPulse}
            variant="red"
            testId="stat-days-since-incident"
          />
        </div>
      </PageSection>

      <PageSection title="Quick Access">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="hr-quick-access">
          {SECTIONS.hr.menuItems.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.url} href={item.url}>
                <Card 
                  className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group h-full"
                  data-testid={`card-quick-access-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-500/10 transition-transform group-hover:scale-110">
                        <Icon className="h-4 w-4 text-purple-600" />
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
        <Card className="p-8" data-testid="hr-coming-soon">
          <div className="flex flex-col items-center justify-center text-center">
            <Shield className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">HR Module Under Development</h3>
            <p className="text-muted-foreground max-w-md">
              This module will provide employee management, health & safety compliance, 
              incident reporting, training records, and HR documentation tools.
            </p>
          </div>
        </Card>
      </PageSection>
    </div>
  );
}

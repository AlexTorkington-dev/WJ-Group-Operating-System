import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { FolderKanban, CheckSquare, HardDrive, ArrowRight, Clock, ListChecks } from "lucide-react";
import { SECTIONS } from "@/lib/navigation-config";

export default function ProjectsDashboard() {
  return (
    <div className="space-y-6" data-testid="projects-dashboard">
      <PageHeader
        title="Projects"
        description="Project management, task tracking, and resource allocation"
        icon={<FolderKanban className="h-5 w-5 text-primary" />}
        testId="projects-page-header"
      />

      <PageSection title="Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="projects-stats-grid">
          <StatCard
            title="Active Projects"
            value="0"
            icon={FolderKanban}
            variant="blue"
            testId="stat-active-projects"
          />
          <StatCard
            title="Tasks Due"
            value="0"
            changeLabel="This week"
            icon={ListChecks}
            variant="orange"
            testId="stat-tasks-due"
          />
          <StatCard
            title="Completed"
            value="0"
            icon={CheckSquare}
            variant="green"
            testId="stat-completed-tasks"
          />
          <StatCard
            title="Overdue"
            value="0"
            icon={Clock}
            variant="red"
            testId="stat-overdue-tasks"
          />
        </div>
      </PageSection>

      <PageSection title="Quick Access">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="projects-quick-access">
          {SECTIONS.projects.menuItems.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.url} href={item.url}>
                <Card 
                  className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group h-full"
                  data-testid={`card-quick-access-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 transition-transform group-hover:scale-110">
                        <Icon className="h-4 w-4 text-amber-600" />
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
        <Card className="p-8" data-testid="projects-coming-soon">
          <div className="flex flex-col items-center justify-center text-center">
            <FolderKanban className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">Projects Module Under Development</h3>
            <p className="text-muted-foreground max-w-md">
              This module will provide project planning, task management, 
              resource allocation, and progress tracking tools.
            </p>
          </div>
        </Card>
      </PageSection>
    </div>
  );
}

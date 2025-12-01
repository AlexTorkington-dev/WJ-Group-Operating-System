import { useQuery } from "@tanstack/react-query";
import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Users, Briefcase, Phone, TrendingUp, Calendar } from "lucide-react";
import { DivisionBadge } from "@/components/division-badge";
import { format } from "date-fns";
import type { Company, Contact, Deal, Activity } from "@shared/schema";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function CRMDashboard() {
  const { data: companies, isLoading: companiesLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: contacts, isLoading: contactsLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: deals, isLoading: dealsLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const isLoading = companiesLoading || contactsLoading || dealsLoading || activitiesLoading;

  const companiesCount = companies?.length ?? 0;
  const contactsCount = contacts?.length ?? 0;
  const dealsCount = deals?.length ?? 0;
  const activitiesCount = activities?.length ?? 0;

  const openDeals = deals?.filter(d => d.stage !== 'won' && d.stage !== 'lost') ?? [];
  const openDealsValue = openDeals.reduce((sum, d) => sum + (d.value || 0), 0);

  const recentDeals = deals?.slice(0, 5) ?? [];
  const recentActivities = activities?.slice(0, 5) ?? [];

  const dealsByDivision = deals?.reduce((acc, deal) => {
    const division = deal.division || 'Unassigned';
    if (!acc[division]) {
      acc[division] = { count: 0, value: 0 };
    }
    acc[division].count += 1;
    acc[division].value += deal.value || 0;
    return acc;
  }, {} as Record<string, { count: number; value: number }>) ?? {};

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "meeting": return Users;
      case "call": return Phone;
      case "visit": return Building2;
      default: return Phone;
    }
  };

  return (
    <div className="space-y-6" data-testid="crm-dashboard">
      <PageHeader
        title="CRM Dashboard"
        description="Manage your customer relationships, deals, and activities"
        icon={<Briefcase className="h-5 w-5 text-primary" />}
        testId="crm-page-header"
        actions={
          <div className="flex items-center gap-2">
            <Link href="/crm/companies">
              <Button variant="outline" size="sm" data-testid="button-view-companies">
                <Building2 className="h-4 w-4 mr-2" />
                Companies
              </Button>
            </Link>
            <Link href="/crm/deals">
              <Button size="sm" data-testid="button-view-deals">
                <Briefcase className="h-4 w-4 mr-2" />
                Deals
              </Button>
            </Link>
          </div>
        }
      />

      <PageSection>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="stats-grid">
          <StatCard
            title="Companies"
            value={companiesCount.toLocaleString()}
            icon={Building2}
            variant="blue"
            loading={companiesLoading}
            testId="stat-companies-count"
          />
          <StatCard
            title="Contacts"
            value={contactsCount.toLocaleString()}
            icon={Users}
            variant="green"
            loading={contactsLoading}
            testId="stat-contacts-count"
          />
          <StatCard
            title="Deals"
            value={dealsCount.toLocaleString()}
            icon={Briefcase}
            variant="orange"
            loading={dealsLoading}
            testId="stat-deals-count"
          />
          <StatCard
            title="Activities"
            value={activitiesCount.toLocaleString()}
            icon={Phone}
            variant="red"
            loading={activitiesLoading}
            testId="stat-activities-count"
          />
        </div>
      </PageSection>

      <PageSection title="Open Deals Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2" data-testid="open-deals-overview">
          <Card className="transition-all-normal hover-elevate" data-testid="card-open-deals-count">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  {dealsLoading ? (
                    <>
                      <Skeleton className="h-8 w-16 mb-2" />
                      <Skeleton className="h-4 w-24" />
                    </>
                  ) : (
                    <>
                      <div className="text-2xl font-bold" data-testid="text-open-deals-count">
                        {openDeals.length}
                      </div>
                      <p className="text-sm text-muted-foreground">Open Deals</p>
                    </>
                  )}
                </div>
                <div className="h-10 w-10 rounded-full bg-[hsl(var(--division-deckwright)/0.15)] flex items-center justify-center">
                  <Briefcase className="h-5 w-5 text-[hsl(var(--division-deckwright))]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="transition-all-normal hover-elevate" data-testid="card-pipeline-value">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  {dealsLoading ? (
                    <>
                      <Skeleton className="h-8 w-24 mb-2" />
                      <Skeleton className="h-4 w-20" />
                    </>
                  ) : (
                    <>
                      <div className="text-2xl font-bold" data-testid="text-pipeline-value">
                        £{openDealsValue.toLocaleString()}
                      </div>
                      <p className="text-sm text-muted-foreground">Pipeline Value</p>
                    </>
                  )}
                </div>
                <div className="h-10 w-10 rounded-full bg-[hsl(var(--division-timber)/0.15)] flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-[hsl(var(--division-timber))]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </PageSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <PageSection title="Deals by Division">
          <Card className="transition-all-normal" data-testid="card-deals-by-division">
            <CardContent className="p-4">
              {dealsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : Object.keys(dealsByDivision).length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-division-deals">
                  No deals found
                </p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(dealsByDivision)
                    .sort(([, a], [, b]) => b.value - a.value)
                    .map(([division, stats]) => {
                      const maxValue = Math.max(...Object.values(dealsByDivision).map(d => d.value));
                      const percentage = maxValue > 0 ? (stats.value / maxValue) * 100 : 0;
                      return (
                        <div key={division} className="space-y-2" data-testid={`division-stat-${division.toLowerCase().replace(/\s+/g, '-')}`}>
                          <div className="flex items-center justify-between">
                            {division !== 'Unassigned' ? (
                              <DivisionBadge division={division} />
                            ) : (
                              <span className="text-sm text-muted-foreground">Unassigned</span>
                            )}
                            <div className="text-right">
                              <span className="text-sm font-semibold">£{stats.value.toLocaleString()}</span>
                              <span className="text-xs text-muted-foreground ml-2">({stats.count} deals)</span>
                            </div>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div 
                              className="h-full rounded-full bg-primary transition-all-normal"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </CardContent>
          </Card>
        </PageSection>

        <PageSection title="Recent Activities">
          <Card className="transition-all-normal" data-testid="card-recent-activities">
            <CardContent className="p-4">
              {activitiesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-activities">
                  No recent activities
                </p>
              ) : (
                <div className="space-y-4">
                  {recentActivities.map((activity) => {
                    const IconComponent = getActivityIcon(activity.type);
                    return (
                      <div 
                        key={activity.id} 
                        className="flex items-start gap-3 transition-all-normal"
                        data-testid={`activity-item-${activity.id}`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--division-components)/0.15)] flex-shrink-0">
                          <IconComponent className="h-5 w-5 text-[hsl(var(--division-components))]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{activity.title}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {activity.type} • {activity.activityDate ? format(new Date(activity.activityDate), "MMM d, yyyy") : "N/A"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </PageSection>
      </div>

      <PageSection title="Recent Deals">
        <Card className="transition-all-normal" data-testid="card-recent-deals">
          <CardContent className="p-4">
            {dealsLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-5 w-1/2" />
                  </div>
                ))}
              </div>
            ) : recentDeals.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-deals">
                No recent deals
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {recentDeals.map((deal) => (
                  <Link key={deal.id} href={`/crm/deals/${deal.id}`}>
                    <div 
                      className="p-3 rounded-lg border bg-card hover-elevate transition-all-normal cursor-pointer"
                      data-testid={`deal-card-${deal.id}`}
                    >
                      <p className="font-medium text-sm truncate">{deal.title}</p>
                      <p className="text-xs text-muted-foreground capitalize mt-1">
                        {deal.stage.replace(/_/g, ' ')}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-semibold text-primary">
                          £{(deal.value || 0).toLocaleString()}
                        </span>
                        {deal.division && (
                          <DivisionBadge division={deal.division} />
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </PageSection>

      <div className="grid gap-6 lg:grid-cols-3">
        <PageSection title="Quick Stats" className="lg:col-span-1">
          <div className="space-y-3" data-testid="quick-stats">
            <Card className="transition-all-normal hover-elevate" data-testid="card-avg-deal-value">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Avg Deal Value</span>
                  {dealsLoading ? (
                    <Skeleton className="h-5 w-16" />
                  ) : (
                    <span className="text-sm font-semibold" data-testid="text-avg-deal-value">
                      £{dealsCount > 0 ? Math.round((deals?.reduce((sum, d) => sum + (d.value || 0), 0) ?? 0) / dealsCount).toLocaleString() : 0}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card className="transition-all-normal hover-elevate" data-testid="card-contacts-per-company">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Contacts per Company</span>
                  {isLoading ? (
                    <Skeleton className="h-5 w-8" />
                  ) : (
                    <span className="text-sm font-semibold" data-testid="text-contacts-per-company">
                      {companiesCount > 0 ? (contactsCount / companiesCount).toFixed(1) : 0}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card className="transition-all-normal hover-elevate" data-testid="card-activities-per-deal">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Activities per Deal</span>
                  {isLoading ? (
                    <Skeleton className="h-5 w-8" />
                  ) : (
                    <span className="text-sm font-semibold" data-testid="text-activities-per-deal">
                      {dealsCount > 0 ? (activitiesCount / dealsCount).toFixed(1) : 0}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </PageSection>

        <PageSection title="Navigation" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="navigation-cards">
            <Link href="/crm/companies">
              <Card className="transition-all-normal hover-elevate cursor-pointer" data-testid="nav-card-companies">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[hsl(var(--division-components)/0.15)] flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-5 w-5 text-[hsl(var(--division-components))]" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Companies</p>
                    <p className="text-xs text-muted-foreground">Manage accounts</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/crm/contacts">
              <Card className="transition-all-normal hover-elevate cursor-pointer" data-testid="nav-card-contacts">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[hsl(var(--division-timber)/0.15)] flex items-center justify-center flex-shrink-0">
                    <Users className="h-5 w-5 text-[hsl(var(--division-timber))]" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Contacts</p>
                    <p className="text-xs text-muted-foreground">View all contacts</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/crm/deals">
              <Card className="transition-all-normal hover-elevate cursor-pointer" data-testid="nav-card-deals">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[hsl(var(--division-deckwright)/0.15)] flex items-center justify-center flex-shrink-0">
                    <Briefcase className="h-5 w-5 text-[hsl(var(--division-deckwright))]" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Deals</p>
                    <p className="text-xs text-muted-foreground">Track opportunities</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/crm/activities">
              <Card className="transition-all-normal hover-elevate cursor-pointer" data-testid="nav-card-activities">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[hsl(var(--division-firewright)/0.15)] flex items-center justify-center flex-shrink-0">
                    <Phone className="h-5 w-5 text-[hsl(var(--division-firewright))]" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Activities</p>
                    <p className="text-xs text-muted-foreground">Calls & meetings</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/crm/sales-funnel">
              <Card className="transition-all-normal hover-elevate cursor-pointer" data-testid="nav-card-funnel">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Sales Funnel</p>
                    <p className="text-xs text-muted-foreground">Pipeline stages</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/crm/analytics/activity">
              <Card className="transition-all-normal hover-elevate cursor-pointer" data-testid="nav-card-analytics">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                    <Calendar className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Analytics</p>
                    <p className="text-xs text-muted-foreground">Reports & insights</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </PageSection>
      </div>
    </div>
  );
}

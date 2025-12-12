import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone, PoundSterling, TrendingUp, CheckCircle, Briefcase, AlertTriangle, Users, Building2, ThumbsUp, ThumbsDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Activity, Deal, QualityIssue } from "@shared/schema";
import { format } from "date-fns";
import { DivisionBadge } from "@/components/division-badge";
import { StatCard } from "@/components/stat-card";

interface DashboardStats {
  totalContacts: number;
  totalCompanies: number;
  openDeals: number;
  openDealValue: number;
  activitiesThisWeek: number;
  openQualityIssues: number;
  dealsByDivision: Array<{ division: string | null; count: number; value: number }>;
  dealsByOwner: Array<{ ownerId: string | null; ownerName: string | null; count: number; value: number }>;
  dealsWonThisMonth: { count: number; value: number };
  dealsLostThisMonth: { count: number; value: number };
}

interface ActivityRevenueData {
  scope: 'organization' | 'company';
  activity: {
    totalCalls: number;
    totalMeetings: number;
    totalInteractions: number;
  };
  revenue: {
    totalRevenuePounds: number;
  };
  comparison?: Array<{
    classification: 'efficient' | 'engaged' | 'time-wasting' | 'balanced';
  }>;
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery<ActivityRevenueData>({
    queryKey: ['/api/analytics/activity-revenue'],
  });

  const { data: recentActivities, isLoading: activitiesLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities/recent"],
  });

  const { data: recentDeals, isLoading: dealsLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals/recent"],
  });

  const { data: recentIssues, isLoading: issuesLoading } = useQuery<QualityIssue[]>({
    queryKey: ["/api/quality-issues/recent"],
  });

  const totalInteractions = analytics?.activity?.totalInteractions ?? 0;
  const totalRevenue = analytics?.revenue?.totalRevenuePounds ?? 0;
  const efficientCount = (analytics?.comparison?.filter(c => c.classification === 'efficient') ?? []).length;
  const revenuePerInteraction = totalInteractions > 0 ? Math.round(totalRevenue / totalInteractions) : 0;

  const getActivityTypeIcon = (type: string) => {
    switch (type) {
      case "meeting": return Users;
      case "call": return Phone;
      case "visit": return Building2;
      default: return Phone;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "text-destructive";
      case "high": return "text-orange-600 dark:text-orange-400";
      case "medium": return "text-yellow-600 dark:text-yellow-400";
      default: return "text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="heading-dashboard">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Overview of your business operations and key metrics
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Interactions"
          value={totalInteractions.toLocaleString()}
          icon={Phone}
          variant="blue"
          loading={analyticsLoading}
          testId="stat-interactions"
        />
        <StatCard
          title="Total Revenue"
          value={`£${Math.round(totalRevenue).toLocaleString()}`}
          icon={PoundSterling}
          variant="green"
          loading={analyticsLoading}
          testId="stat-revenue"
        />
        <StatCard
          title="Revenue/Interaction"
          value={`£${revenuePerInteraction.toLocaleString()}`}
          icon={TrendingUp}
          variant="orange"
          loading={analyticsLoading}
          testId="stat-revenue-per-interaction"
        />
        <StatCard
          title="Efficient Companies"
          value={efficientCount}
          icon={CheckCircle}
          variant="red"
          loading={analyticsLoading}
          testId="stat-efficient"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-testid="stat-companies">
                  {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalCompanies || 0}
                </div>
                <p className="text-sm text-muted-foreground">Companies</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-[#009FE3]" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-testid="stat-contacts">
                  {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalContacts || 0}
                </div>
                <p className="text-sm text-muted-foreground">Contacts</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Users className="h-5 w-5 text-[#2FAC66]" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-testid="stat-open-deals">
                  {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.openDeals || 0}
                </div>
                <p className="text-sm text-muted-foreground">Open Deals</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Briefcase className="h-5 w-5 text-[#F28C00]" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold" data-testid="stat-issues">
                  {statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.openQualityIssues || 0}
                </div>
                <p className="text-sm text-muted-foreground">Quality Issues</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-[#DB2128]" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Won/Lost Deals */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-green-200 dark:border-green-900">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Deals Won This Month</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-green-600 dark:text-green-400" data-testid="stat-won-count">
                    {statsLoading ? <Skeleton className="h-8 w-12 inline-block" /> : stats?.dealsWonThisMonth?.count || 0}
                  </span>
                  <span className="text-sm text-muted-foreground">deals</span>
                </div>
                <div className="text-lg font-semibold text-green-600 dark:text-green-400" data-testid="stat-won-value">
                  {statsLoading ? <Skeleton className="h-6 w-24" /> : `£${(stats?.dealsWonThisMonth?.value || 0).toLocaleString()}`}
                </div>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <ThumbsUp className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-200 dark:border-red-900">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Deals Lost This Month</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-red-600 dark:text-red-400" data-testid="stat-lost-count">
                    {statsLoading ? <Skeleton className="h-8 w-12 inline-block" /> : stats?.dealsLostThisMonth?.count || 0}
                  </span>
                  <span className="text-sm text-muted-foreground">deals</span>
                </div>
                <div className="text-lg font-semibold text-red-600 dark:text-red-400" data-testid="stat-lost-value">
                  {statsLoading ? <Skeleton className="h-6 w-24" /> : `£${(stats?.dealsLostThisMonth?.value || 0).toLocaleString()}`}
                </div>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <ThumbsDown className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base font-semibold">Open Deals by Division</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : !stats?.dealsByDivision || stats.dealsByDivision.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-division-deals">
                No open deals
              </p>
            ) : (
              <div className="space-y-4">
                {stats.dealsByDivision
                  .sort((a, b) => b.value - a.value)
                  .map((divisionStat) => {
                    const maxValue = Math.max(...stats.dealsByDivision.map(d => d.value));
                    const percentage = maxValue > 0 ? (divisionStat.value / maxValue) * 100 : 0;
                    return (
                      <div key={divisionStat.division || 'unassigned'} className="space-y-2" data-testid={`division-${divisionStat.division}`}>
                        <div className="flex items-center justify-between">
                          {divisionStat.division ? (
                            <DivisionBadge division={divisionStat.division} />
                          ) : (
                            <span className="text-sm text-muted-foreground">No Division</span>
                          )}
                          <div className="text-right">
                            <span className="text-sm font-semibold">£{divisionStat.value.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground ml-2">({divisionStat.count} deals)</span>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-primary transition-all duration-500"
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base font-semibold">Deals by Owner</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : !stats?.dealsByOwner || stats.dealsByOwner.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-owner-deals">
                No open deals
              </p>
            ) : (
              <div className="space-y-4">
                {stats.dealsByOwner
                  .sort((a, b) => b.value - a.value)
                  .map((ownerStat) => {
                    const maxValue = Math.max(...stats.dealsByOwner.map(d => d.value));
                    const percentage = maxValue > 0 ? (ownerStat.value / maxValue) * 100 : 0;
                    return (
                      <div key={ownerStat.ownerId || 'unassigned'} className="space-y-2" data-testid={`owner-${ownerStat.ownerId}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            {ownerStat.ownerName || "Unassigned"}
                          </span>
                          <div className="text-right">
                            <span className="text-sm font-semibold">£{ownerStat.value.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground ml-2">({ownerStat.count} deals)</span>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-[#2FAC66] transition-all duration-500"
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
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base font-semibold">Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            {activitiesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : !recentActivities || recentActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center" data-testid="text-no-activities">
                No recent activities
              </p>
            ) : (
              <div className="space-y-4">
                {recentActivities.slice(0, 5).map((activity) => {
                  const IconComponent = getActivityTypeIcon(activity.type);
                  return (
                    <div key={activity.id} className="flex items-start gap-3" data-testid={`activity-${activity.id}`}>
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <IconComponent className="h-5 w-5 text-primary" />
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base font-semibold">Recent Deals</CardTitle>
          </CardHeader>
          <CardContent>
            {dealsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ))}
              </div>
            ) : !recentDeals || recentDeals.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center" data-testid="text-no-deals">
                No recent deals
              </p>
            ) : (
              <div className="space-y-4">
                {recentDeals.slice(0, 5).map((deal) => (
                  <div key={deal.id} className="flex items-center justify-between gap-2" data-testid={`deal-${deal.id}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{deal.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{deal.stage.replace(/_/g, ' ')}</p>
                    </div>
                    <span className="text-sm font-semibold text-primary">£{deal.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base font-semibold">Recent Quality Issues</CardTitle>
        </CardHeader>
        <CardContent>
          {issuesLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : !recentIssues || recentIssues.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center" data-testid="text-no-issues">
              No recent quality issues
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentIssues.slice(0, 6).map((issue) => (
                <div 
                  key={issue.id} 
                  className="p-3 rounded-lg border bg-card hover-elevate transition-colors"
                  data-testid={`issue-${issue.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-sm flex-1 truncate">{issue.title}</p>
                    <span className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full ${
                      issue.severity === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      issue.severity === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                      issue.severity === 'medium' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                    }`}>
                      {issue.severity}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 capitalize">{issue.status}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

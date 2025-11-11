import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Briefcase, TrendingUp, Calendar, AlertTriangle, DollarSign, Phone, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Activity, Deal, QualityIssue } from "@shared/schema";
import { format } from "date-fns";
import { DivisionBadge } from "@/components/division-badge";

interface DashboardStats {
  totalContacts: number;
  totalCompanies: number;
  openDeals: number;
  openDealValue: number;
  activitiesThisWeek: number;
  openQualityIssues: number;
  dealsByDivision: Array<{ division: string | null; count: number; value: number }>;
  dealsByOwner: Array<{ ownerId: string | null; ownerName: string | null; count: number; value: number }>;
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
  
  const statCards = [
    {
      title: "Total Interactions",
      value: totalInteractions,
      icon: Phone,
      testId: "stat-interactions",
      loading: analyticsLoading,
    },
    {
      title: "Total Revenue",
      value: `£${Math.round(totalRevenue).toLocaleString()}`,
      icon: DollarSign,
      testId: "stat-revenue",
      loading: analyticsLoading,
    },
    {
      title: "Revenue per Interaction",
      value: totalInteractions > 0
        ? `£${Math.round(totalRevenue / totalInteractions).toLocaleString()}`
        : '£0',
      icon: TrendingUp,
      testId: "stat-revenue-per-interaction",
      loading: analyticsLoading,
    },
    {
      title: "Efficient Companies",
      value: efficientCount,
      icon: CheckCircle,
      testId: "stat-efficient-companies",
      loading: analyticsLoading,
    },
    {
      title: "Open Deals",
      value: stats?.openDeals || 0,
      icon: Briefcase,
      testId: "stat-deals",
      loading: statsLoading,
    },
    {
      title: "Open Quality Issues",
      value: stats?.openQualityIssues || 0,
      icon: AlertTriangle,
      testId: "stat-issues",
      loading: statsLoading,
    },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "meeting":
        return "👥";
      case "call":
        return "📞";
      case "visit":
        return "📍";
      default:
        return "📝";
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "text-destructive";
      case "high":
        return "text-orange-600 dark:text-orange-400";
      case "medium":
        return "text-yellow-600 dark:text-yellow-400";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="heading-dashboard">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your CRM activities and key metrics
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {card.loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold" data-testid={card.testId}>
                  {card.value}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Open Deals by Division</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                  </div>
                ))}
              </div>
            ) : !stats?.dealsByDivision || stats.dealsByDivision.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-division-deals">
                No open deals
              </p>
            ) : (
              <div className="space-y-4">
                {stats.dealsByDivision
                  .sort((a, b) => b.value - a.value)
                  .map((divisionStat) => (
                  <div key={divisionStat.division || 'unassigned'} className="space-y-2" data-testid={`division-${divisionStat.division}`}>
                    <div className="flex items-center justify-between">
                      {divisionStat.division ? (
                        <DivisionBadge division={divisionStat.division} />
                      ) : (
                        <span className="text-sm text-muted-foreground">No Division</span>
                      )}
                      <span className="text-sm font-medium">{divisionStat.count} deals</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Total Value:</span>
                      <span className="font-semibold">£{divisionStat.value.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Open Deals by Owner</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                  </div>
                ))}
              </div>
            ) : !stats?.dealsByOwner || stats.dealsByOwner.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-owner-deals">
                No open deals
              </p>
            ) : (
              <div className="space-y-4">
                {stats.dealsByOwner
                  .sort((a, b) => b.value - a.value)
                  .map((ownerStat) => (
                  <div key={ownerStat.ownerId || 'unassigned'} className="space-y-2" data-testid={`owner-${ownerStat.ownerId}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {ownerStat.ownerName || "Unassigned"}
                      </span>
                      <span className="text-sm text-muted-foreground">{ownerStat.count} deals</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Total Value:</span>
                      <span className="font-semibold">£{ownerStat.value.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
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
              <p className="text-sm text-muted-foreground" data-testid="text-no-activities">
                No recent activities
              </p>
            ) : (
              <div className="space-y-4">
                {recentActivities.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3" data-testid={`activity-${activity.id}`}>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-lg">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{activity.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {activity.type} • {activity.activityDate ? format(new Date(activity.activityDate), "MMM d, yyyy") : "N/A"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Deals</CardTitle>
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
              <p className="text-sm text-muted-foreground" data-testid="text-no-deals">
                No recent deals
              </p>
            ) : (
              <div className="space-y-4">
                {recentDeals.slice(0, 5).map((deal) => (
                  <div key={deal.id} data-testid={`deal-${deal.id}`}>
                    <p className="font-medium text-sm truncate">{deal.title}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-muted-foreground capitalize">{deal.stage.replace(/_/g, ' ')}</span>
                      <span className="text-xs font-medium">£{deal.value.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Quality Issues</CardTitle>
        </CardHeader>
        <CardContent>
          {issuesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))}
            </div>
          ) : !recentIssues || recentIssues.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="text-no-issues">
              No recent quality issues
            </p>
          ) : (
            <div className="space-y-4">
              {recentIssues.slice(0, 5).map((issue) => (
                <div key={issue.id} data-testid={`issue-${issue.id}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-sm flex-1 truncate">{issue.title}</p>
                    <span className={`text-xs font-medium capitalize ${getSeverityColor(issue.severity)}`}>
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

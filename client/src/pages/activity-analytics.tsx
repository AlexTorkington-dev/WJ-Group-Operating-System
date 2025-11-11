import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO, getYear, getMonth } from "date-fns";
import { Phone, Calendar, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import { useAnalyticsFilters } from "@/hooks/useAnalyticsFilters";
import { useAnalyticsNavigation } from "@/hooks/useAnalyticsNavigation";
import { AnalyticsFiltersComponent } from "@/components/analytics-filters";

interface WeeklyDataPoint {
  weekStart: string;
  userId: string;
  userName: string;
  callCount: number;
  meetingCount: number;
}

interface WeeklyOpportunityDataPoint {
  weekStart: string;
  openedCount: number;
  quotedCount: number;
  closedWonCount: number;
  closedLostCount: number;
}

interface AnalyticsData {
  weeklyData: WeeklyDataPoint[];
  weeklyOpportunities: WeeklyOpportunityDataPoint[];
}

interface ActivityRevenueComparison {
  companyId: string;
  companyName: string;
  division: string | null;
  callCount: number;
  meetingCount: number;
  interactionCount: number;
  totalRevenuePounds: number;
  activityToRevenueRatio: number;
  classification: "efficient" | "engaged" | "time-wasting" | "balanced";
}

interface ActivityRevenueAnalyticsData {
  activity: {
    totalInteractions: number;
    totalCalls: number;
    totalMeetings: number;
  };
  revenue: {
    totalRevenuePounds: number;
    dealRevenuePounds: number;
    deckwrightFunnelRevenuePounds: number;
    firewrightFunnelRevenuePounds: number;
  };
  comparison: ActivityRevenueComparison[];
  comparisonMeta: {
    activityThresholds: { p25: number; p50: number; p75: number };
    revenueThresholds: { p25: number; p50: number; p75: number };
  };
}

function calculateLinearRegression(data: { count: number }[]) {
  const n = data.length;
  
  if (n === 0) {
    return { slope: 0, intercept: 0 };
  }
  
  if (n === 1) {
    return { slope: 0, intercept: data[0].count };
  }
  
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  
  data.forEach((point, i) => {
    sumX += i;
    sumY += point.count;
    sumXY += i * point.count;
    sumX2 += i * i;
  });
  
  const denominator = n * sumX2 - sumX * sumX;
  
  if (denominator === 0) {
    return { slope: 0, intercept: sumY / n };
  }
  
  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  
  return { slope, intercept };
}

export default function ActivityAnalytics() {
  const {
    filters,
    setSelectedYear,
    setSelectedMonth,
    setSelectedUser,
    clearFilters,
    hasActiveFilters,
  } = useAnalyticsFilters();
  const { getAnalyticsHref } = useAnalyticsNavigation();

  const { data: users } = useQuery<Array<{ id: string; firstName: string; lastName: string }>>({
    queryKey: ["/api/users/with-deals"],
  });

  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", filters.selectedUser],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.selectedUser && filters.selectedUser !== "all") {
        params.append("userId", filters.selectedUser);
      }
      const response = await fetch(`/api/analytics?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch analytics");
      return response.json();
    },
  });

  const { data: comparisonData } = useQuery<ActivityRevenueAnalyticsData>({
    queryKey: ["/api/analytics/activity-revenue"],
  });

  const availableYears = useMemo(() => {
    if (!analytics?.weeklyData) return [];
    const years = new Set<number>();
    analytics.weeklyData.forEach(d => {
      const year = getYear(parseISO(d.weekStart));
      years.add(year);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [analytics?.weeklyData]);

  const filterData = useMemo(() => {
    return (data: WeeklyDataPoint[]) => {
      return data.filter(d => {
        const date = parseISO(d.weekStart);
        const year = getYear(date);
        const month = getMonth(date);

        const yearMatch = filters.selectedYear === "all" || year === parseInt(filters.selectedYear);
        const monthMatch = filters.selectedMonth === "all" || month === parseInt(filters.selectedMonth);

        return yearMatch && monthMatch;
      });
    };
  }, [filters.selectedYear, filters.selectedMonth]);

  const aggregatedActivityData = useMemo(() => {
    if (!analytics?.weeklyData) return [];
    
    const filteredData = filterData(analytics.weeklyData);
    
    const weekMap = new Map<string, { weekStart: string; callCount: number; meetingCount: number }>();
    
    filteredData.forEach(d => {
      const existing = weekMap.get(d.weekStart);
      if (existing) {
        existing.callCount += d.callCount;
        existing.meetingCount += d.meetingCount;
      } else {
        weekMap.set(d.weekStart, {
          weekStart: d.weekStart,
          callCount: d.callCount,
          meetingCount: d.meetingCount,
        });
      }
    });
    
    return Array.from(weekMap.values()).sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  }, [analytics?.weeklyData, filterData]);

  if (isLoading) {
    return (
      <div className="p-8" data-testid="loading-activity-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Activity Analytics</h1>
          <p className="text-muted-foreground mt-1">Loading activity data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8" data-testid="error-activity-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Activity Analytics</h1>
          <p className="text-destructive mt-1">Failed to load analytics data. Please try again.</p>
        </div>
      </div>
    );
  }

  if (!analytics?.weeklyData || analytics.weeklyData.length === 0) {
    return (
      <div className="p-8" data-testid="empty-activity-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Activity Analytics</h1>
          <p className="text-muted-foreground mt-1">No activity data available yet.</p>
        </div>
      </div>
    );
  }

  const formatWeekData = (data: Array<{ weekStart: string; callCount: number; meetingCount: number }>, type: "calls" | "meetings") => {
    const formatted = data.map(d => ({
      week: format(parseISO(d.weekStart), "MMM d, yyyy"),
      count: type === "calls" ? d.callCount : d.meetingCount,
    }));
    
    const { slope, intercept } = calculateLinearRegression(formatted);
    
    return formatted.map((d, i) => ({
      ...d,
      trend: Math.max(0, slope * i + intercept),
    }));
  };

  const callsData = formatWeekData(aggregatedActivityData, "calls");
  const meetingsData = formatWeekData(aggregatedActivityData, "meetings");

  const totalCalls = aggregatedActivityData.reduce((sum, d) => sum + d.callCount, 0);
  const totalMeetings = aggregatedActivityData.reduce((sum, d) => sum + d.meetingCount, 0);

  const comparison = comparisonData?.comparison || [];
  const comparisonMeta = comparisonData?.comparisonMeta;

  const getClassificationBadge = (classification: string) => {
    switch (classification) {
      case "efficient":
        return { label: "Efficient Success", className: "bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/20" };
      case "engaged":
        return { label: "Engaged Success", className: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border border-orange-500/20" };
      case "time-wasting":
        return { label: "Time Wasting", className: "bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20" };
      default:
        return { label: "Balanced", className: "bg-muted text-muted-foreground border border-border" };
    }
  };

  return (
    <div className="p-8" data-testid="page-activity-analytics">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold" data-testid="heading-activity-analytics">Activity Analytics</h1>
        </div>
        <p className="text-muted-foreground">Weekly activity trends and company performance comparison</p>
        
        <Tabs value="activity" className="mt-4">
          <TabsList>
            <TabsTrigger value="activity" asChild>
              <Link href={getAnalyticsHref("/activity-analytics")} data-testid="tab-activity">
                <Phone className="h-4 w-4 mr-2" />
                Activity
              </Link>
            </TabsTrigger>
            <TabsTrigger value="opportunities" asChild>
              <Link href={getAnalyticsHref("/opportunities-analytics")} data-testid="tab-opportunities">
                <TrendingUp className="h-4 w-4 mr-2" />
                Opportunities
              </Link>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <AnalyticsFiltersComponent
        filters={filters}
        setSelectedYear={setSelectedYear}
        setSelectedMonth={setSelectedMonth}
        setSelectedUser={setSelectedUser}
        clearFilters={clearFilters}
        hasActiveFilters={hasActiveFilters}
        availableYears={availableYears}
        users={users}
        disabled={isLoading}
      />

      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold mb-4" data-testid="heading-activity">Activity Trends</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card data-testid="card-calls">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Calls
                </CardTitle>
                <CardDescription>
                  Total: {totalCalls.toLocaleString()} calls
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={callsData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="week" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      className="text-xs"
                    />
                    <YAxis className="text-xs" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '6px'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      name="Calls"
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--primary))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="trend" 
                      name="Trend"
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      opacity={0.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card data-testid="card-meetings">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Meetings
                </CardTitle>
                <CardDescription>
                  Total: {totalMeetings.toLocaleString()} meetings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={meetingsData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="week" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      className="text-xs"
                    />
                    <YAxis className="text-xs" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '6px'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      name="Meetings"
                      stroke="hsl(var(--chart-2))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--chart-2))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="trend" 
                      name="Trend"
                      stroke="hsl(var(--chart-2))" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      opacity={0.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Company Performance Comparison Table */}
        {comparison.length > 0 && (
          <Card data-testid="card-company-comparison">
            <CardHeader>
              <CardTitle>Company Performance Comparison</CardTitle>
              <CardDescription>
                Efficiency analysis based on activity and revenue
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <div className="min-w-full inline-block align-middle">
                  <table className="min-w-full">
                    <thead className="border-b">
                      <tr>
                        <th className="p-3 text-left font-medium">Company</th>
                        <th className="p-3 text-center font-medium">Division</th>
                        <th className="p-3 text-right font-medium">Calls</th>
                        <th className="p-3 text-right font-medium">Meetings</th>
                        <th className="p-3 text-right font-medium">Total</th>
                        <th className="p-3 text-right font-medium">Revenue</th>
                        <th className="p-3 text-right font-medium">Per Interaction</th>
                        <th className="p-3 text-center font-medium">Classification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparison.map((company) => {
                        const badge = getClassificationBadge(company.classification);
                        return (
                          <tr 
                            key={company.companyId} 
                            className="border-b last:border-0 hover-elevate"
                            data-testid={`row-company-${company.companyId}`}
                          >
                            <td className="p-3 font-medium">{company.companyName}</td>
                            <td className="p-3 text-center">
                              {company.division && (
                                <span className="text-xs text-muted-foreground">{company.division}</span>
                              )}
                            </td>
                            <td className="p-3 text-right text-muted-foreground">{company.callCount}</td>
                            <td className="p-3 text-right text-muted-foreground">{company.meetingCount}</td>
                            <td className="p-3 text-right font-medium">{company.interactionCount}</td>
                            <td className="p-3 text-right font-medium">£{Math.round(company.totalRevenuePounds).toLocaleString()}</td>
                            <td className="p-3 text-right text-muted-foreground">
                              £{company.interactionCount > 0 
                                ? Math.round(company.activityToRevenueRatio).toLocaleString()
                                : '0'}
                            </td>
                            <td className="p-3 text-center">
                              <span 
                                className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${badge.className || ''}`}
                                data-testid={`badge-classification-${company.companyId}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Percentile Information */}
              {comparisonMeta && (
                <div className="mt-4 p-4 rounded-md bg-muted/50 text-xs space-y-2">
                  <p className="font-medium">Classification Criteria:</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-muted-foreground mb-1">Activity Thresholds:</p>
                      <div className="space-y-0.5">
                        <p>Leading: ≥{Math.round(comparisonMeta.activityThresholds.p75)} interactions</p>
                        <p>Average: {Math.round(comparisonMeta.activityThresholds.p25)}–{Math.round(comparisonMeta.activityThresholds.p75)}</p>
                        <p>Lagging: ≤{Math.round(comparisonMeta.activityThresholds.p25)}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground mb-1">Revenue Thresholds:</p>
                      <div className="space-y-0.5">
                        <p>Leading: ≥£{Math.round(comparisonMeta.revenueThresholds.p75).toLocaleString()}</p>
                        <p>Average: £{Math.round(comparisonMeta.revenueThresholds.p25).toLocaleString()}–£{Math.round(comparisonMeta.revenueThresholds.p75).toLocaleString()}</p>
                        <p>Lagging: ≤£{Math.round(comparisonMeta.revenueThresholds.p25).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                    <p><span className="inline-block w-3 h-3 rounded-sm bg-green-500/30 mr-1"></span><strong>Efficient Success:</strong> High revenue + Low activity</p>
                    <p><span className="inline-block w-3 h-3 rounded-sm bg-orange-500/30 mr-1"></span><strong>Engaged Success:</strong> High revenue + High activity</p>
                    <p><span className="inline-block w-3 h-3 rounded-sm bg-red-500/30 mr-1"></span><strong>Time Wasting:</strong> Low revenue + High activity</p>
                    <p><span className="inline-block w-3 h-3 rounded-sm bg-muted mr-1"></span><strong>Balanced:</strong> All other combinations</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

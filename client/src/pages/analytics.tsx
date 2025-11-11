import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO, getYear, getMonth } from "date-fns";
import { Phone, Calendar, X, TrendingUp, TrendingDown, CheckCircle, XCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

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

const MONTHS = [
  { value: "0", label: "January" },
  { value: "1", label: "February" },
  { value: "2", label: "March" },
  { value: "3", label: "April" },
  { value: "4", label: "May" },
  { value: "5", label: "June" },
  { value: "6", label: "July" },
  { value: "7", label: "August" },
  { value: "8", label: "September" },
  { value: "9", label: "October" },
  { value: "10", label: "November" },
  { value: "11", label: "December" },
];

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

export default function Analytics() {
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<string>("all");

  const { data: users } = useQuery<Array<{ id: string; firstName: string; lastName: string }>>({
    queryKey: ["/api/users/with-deals"],
  });

  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", selectedUser],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedUser && selectedUser !== "all") {
        params.append("userId", selectedUser);
      }
      const response = await fetch(`/api/analytics?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch analytics");
      return response.json();
    },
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

        const yearMatch = selectedYear === "all" || year === parseInt(selectedYear);
        const monthMatch = selectedMonth === "all" || month === parseInt(selectedMonth);

        return yearMatch && monthMatch;
      });
    };
  }, [selectedYear, selectedMonth]);

  // Aggregate weekly data by week (summing across users if multiple)
  const aggregatedActivityData = useMemo(() => {
    if (!analytics?.weeklyData) return [];
    
    const filteredData = filterData(analytics.weeklyData);
    
    // Group by week and sum counts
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

  const filterOpportunityData = useMemo(() => {
    return (data: WeeklyOpportunityDataPoint[]) => {
      return data.filter(d => {
        const date = parseISO(d.weekStart);
        const year = getYear(date);
        const month = getMonth(date);

        const yearMatch = selectedYear === "all" || year === parseInt(selectedYear);
        const monthMatch = selectedMonth === "all" || month === parseInt(selectedMonth);

        return yearMatch && monthMatch;
      });
    };
  }, [selectedYear, selectedMonth]);

  const opportunitiesData = useMemo(() => {
    if (!analytics?.weeklyOpportunities) return [];
    return filterOpportunityData(analytics.weeklyOpportunities);
  }, [analytics?.weeklyOpportunities, filterOpportunityData]);

  if (isLoading) {
    return (
      <div className="p-8" data-testid="loading-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground mt-1">Loading activity data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8" data-testid="error-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-destructive mt-1">Failed to load analytics data. Please try again.</p>
        </div>
      </div>
    );
  }

  if (!analytics?.weeklyData || analytics.weeklyData.length === 0) {
    return (
      <div className="p-8" data-testid="empty-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Analytics</h1>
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

  const formatOpportunityData = (data: WeeklyOpportunityDataPoint[], type: "opened" | "quoted" | "closedWon" | "closedLost") => {
    const formatted = data.map(d => ({
      week: format(parseISO(d.weekStart), "MMM d, yyyy"),
      count: type === "opened" ? d.openedCount : 
             type === "quoted" ? d.quotedCount :
             type === "closedWon" ? d.closedWonCount :
             d.closedLostCount,
    }));
    
    const { slope, intercept } = calculateLinearRegression(formatted);
    
    return formatted.map((d, i) => ({
      ...d,
      trend: Math.max(0, slope * i + intercept),
    }));
  };

  const callsData = formatWeekData(aggregatedActivityData, "calls");
  const meetingsData = formatWeekData(aggregatedActivityData, "meetings");

  const opportunitiesOpenedData = formatOpportunityData(opportunitiesData, "opened");
  const opportunitiesQuotedData = formatOpportunityData(opportunitiesData, "quoted");
  const opportunitiesClosedWonData = formatOpportunityData(opportunitiesData, "closedWon");
  const opportunitiesClosedLostData = formatOpportunityData(opportunitiesData, "closedLost");

  const totalCalls = aggregatedActivityData.reduce((sum, d) => sum + d.callCount, 0);
  const totalMeetings = aggregatedActivityData.reduce((sum, d) => sum + d.meetingCount, 0);

  const totalOpened = opportunitiesData.reduce((sum, d) => sum + d.openedCount, 0);
  const totalQuoted = opportunitiesData.reduce((sum, d) => sum + d.quotedCount, 0);
  const totalClosedWon = opportunitiesData.reduce((sum, d) => sum + d.closedWonCount, 0);
  const totalClosedLost = opportunitiesData.reduce((sum, d) => sum + d.closedLostCount, 0);

  const hasActiveFilters = selectedYear !== "all" || selectedMonth !== "all" || selectedUser !== "all";

  const clearFilters = () => {
    setSelectedYear("all");
    setSelectedMonth("all");
    setSelectedUser("all");
  };

  return (
    <div className="p-8" data-testid="page-analytics">
      <div className="mb-6">
        <h1 className="text-3xl font-bold" data-testid="heading-analytics">Analytics</h1>
        <p className="text-muted-foreground mt-1">Weekly activity trends for calls and meetings</p>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Salesperson:</label>
          <Select value={selectedUser} onValueChange={setSelectedUser}>
            <SelectTrigger className="w-[200px]" data-testid="select-user">
              <SelectValue placeholder="All salespeople" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All salespeople</SelectItem>
              {users?.map(user => (
                <SelectItem key={user.id} value={user.id}>
                  {user.firstName} {user.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Year:</label>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[140px]" data-testid="select-year">
              <SelectValue placeholder="All years" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All years</SelectItem>
              {availableYears.map(year => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Month:</label>
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[140px]" data-testid="select-month">
              <SelectValue placeholder="All months" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All months</SelectItem>
              {MONTHS.map(month => (
                <SelectItem key={month.value} value={month.value}>
                  {month.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={clearFilters}
            data-testid="button-clear-filters"
          >
            <X className="h-4 w-4 mr-1" />
            Clear Filters
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold mb-4" data-testid="heading-activity">Activity</h2>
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

        <div>
          <h2 className="text-2xl font-semibold mb-4" data-testid="heading-opportunities">Opportunities</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card data-testid="card-opportunities-opened">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Opened
                </CardTitle>
                <CardDescription>
                  Total: {totalOpened.toLocaleString()} opportunities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={opportunitiesOpenedData}>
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
                      name="Opened"
                      stroke="hsl(var(--chart-3))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--chart-3))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="trend" 
                      name="Trend"
                      stroke="hsl(var(--chart-3))" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      opacity={0.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card data-testid="card-opportunities-quoted">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5" />
                  Quoted
                </CardTitle>
                <CardDescription>
                  Total: {totalQuoted.toLocaleString()} opportunities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={opportunitiesQuotedData}>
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
                      name="Quoted"
                      stroke="hsl(var(--chart-4))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--chart-4))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="trend" 
                      name="Trend"
                      stroke="hsl(var(--chart-4))" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      opacity={0.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card data-testid="card-opportunities-closed-won">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Closed Won
                </CardTitle>
                <CardDescription>
                  Total: {totalClosedWon.toLocaleString()} opportunities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={opportunitiesClosedWonData}>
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
                      name="Closed Won"
                      stroke="hsl(var(--chart-5))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--chart-5))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="trend" 
                      name="Trend"
                      stroke="hsl(var(--chart-5))" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      opacity={0.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card data-testid="card-opportunities-closed-lost">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <XCircle className="h-5 w-5" />
                  Closed Lost
                </CardTitle>
                <CardDescription>
                  Total: {totalClosedLost.toLocaleString()} opportunities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={opportunitiesClosedLostData}>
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
                      name="Closed Lost"
                      stroke="hsl(var(--destructive))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--destructive))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="trend" 
                      name="Trend"
                      stroke="hsl(var(--destructive))" 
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

        {/* Activity-Revenue Analytics Section */}
        <ActivityRevenueAnalytics />
      </div>
    </div>
  );
}

interface MonthlyTrend {
  bucketStart: string;
  bucketEnd: string;
  label: string;
  calls: number;
  meetings: number;
  interactions: number;
  closedWonPounds: number;
  funnelPounds: number;
  fireFunnelPounds: number;
  totalRevenuePounds: number;
  marginPounds?: number;
  marginPercent?: number;
}

interface ActivityRevenueData {
  scope: 'organization' | 'company';
  range: {
    from: string;
    to: string;
    granularity: 'day' | 'week' | 'month';
  };
  activity: {
    totalCalls: number;
    totalMeetings: number;
    totalInteractions: number;
    averagePerBucket: number;
    latestBucketDelta: number;
  };
  revenue: {
    closedWonPounds: number;
    funnelPounds: number;
    fireFunnelPounds: number;
    totalRevenuePounds: number;
    marginPounds?: number;
    marginPercent?: number;
    averagePerBucket: number;
  };
  trends: MonthlyTrend[];
  comparisonMeta?: {
    totalCompanies: number;
    activityThresholds: { p25: number; p50: number; p75: number };
    revenueThresholds: { p25: number; p50: number; p75: number };
  };
  comparison?: Array<{
    companyId: string;
    companyName: string;
    division: string | null;
    callCount: number;
    meetingCount: number;
    interactionCount: number;
    totalRevenuePounds: number;
    marginPounds?: number;
    activityToRevenueRatio: number;
    activityPercentile: {
      percentileRank: number;
      percentileBand: 'lagging' | 'average' | 'leading';
      threshold25: number;
      threshold50: number;
      threshold75: number;
    };
    revenuePercentile: {
      percentileRank: number;
      percentileBand: 'lagging' | 'average' | 'leading';
      threshold25: number;
      threshold50: number;
      threshold75: number;
    };
    classification: 'efficient' | 'engaged' | 'time-wasting' | 'balanced';
  }>;
}

function ActivityRevenueAnalytics() {
  const { data: analytics, isLoading, error } = useQuery<ActivityRevenueData>({
    queryKey: ['/api/analytics/activity-revenue'],
  });

  if (isLoading) {
    return (
      <div className="space-y-4 mt-8">
        <h2 className="text-2xl font-bold">Activity & Revenue Analysis</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card><CardContent className="h-32" /></Card>
          <Card><CardContent className="h-32" /></Card>
          <Card><CardContent className="h-32" /></Card>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="space-y-4 mt-8">
        <h2 className="text-2xl font-bold">Activity & Revenue Analysis</h2>
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-destructive">Failed to load activity-revenue analytics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { activity, revenue, comparisonMeta, comparison } = analytics;

  // Helper to get badge color based on efficiency classification
  const getClassificationBadge = (classification: 'efficient' | 'engaged' | 'time-wasting' | 'balanced') => {
    switch (classification) {
      case 'efficient':
        return { variant: 'default' as const, label: 'Efficient Success', className: 'bg-green-600 text-white hover:bg-green-700' };
      case 'engaged':
        return { variant: 'default' as const, label: 'Engaged Success', className: 'bg-primary text-primary-foreground' };
      case 'time-wasting':
        return { variant: 'destructive' as const, label: 'Time Wasting', className: '' };
      case 'balanced':
        return { variant: 'secondary' as const, label: 'Balanced', className: '' };
    }
  };

  return (
    <div className="space-y-4 mt-8" data-testid="activity-revenue-analytics">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Activity & Revenue Analysis</h2>
        <p className="text-sm text-muted-foreground">
          {comparisonMeta && `${comparisonMeta.totalCompanies} companies analyzed`}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Interactions</CardTitle>
            <Phone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-org-total-interactions">
              {activity.totalInteractions.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {activity.totalCalls} calls, {activity.totalMeetings} meetings
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-org-total-revenue">
              £{Math.round(revenue.totalRevenuePounds).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Past 90 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue per Interaction</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-org-revenue-per-interaction">
              £{activity.totalInteractions > 0 
                ? Math.round(revenue.totalRevenuePounds / activity.totalInteractions).toLocaleString()
                : '0'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Organization average
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Efficient Companies</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-500" data-testid="text-org-efficient-count">
              {comparison?.filter(c => c.classification === 'efficient').length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Low effort, high revenue
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Scatter Plot: Activity vs Revenue Correlation */}
      {comparison && comparison.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Activity-Revenue Efficiency</CardTitle>
            <CardDescription>
              Visual relationship showing efficiency. Efficient Success (green) = high revenue with low effort. 
              Engaged Success (orange) = high revenue with high effort. Time-Wasting (red) = high effort with low revenue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart
                data={comparison.map(c => ({
                  name: c.companyName,
                  interactions: c.interactionCount,
                  revenue: Math.round(c.totalRevenuePounds),
                  classification: c.classification,
                }))}
                margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="interactions" 
                  type="number"
                  label={{ value: 'Total Interactions (Calls + Meetings)', position: 'insideBottom', offset: -10 }}
                  className="text-xs"
                />
                <YAxis 
                  dataKey="revenue" 
                  type="number"
                  label={{ value: 'Revenue (£)', angle: -90, position: 'insideLeft' }}
                  className="text-xs"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload[0]) return null;
                    const data = payload[0].payload;
                    const badge = getClassificationBadge(data.classification);
                    return (
                      <div className="bg-card border border-border rounded-md p-3 text-xs space-y-1">
                        <p className="font-medium">{data.name}</p>
                        <p>Interactions: {data.interactions}</p>
                        <p>Revenue: £{data.revenue.toLocaleString()}</p>
                        <p>
                          <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${badge.className || ''}`}>
                            {badge.label}
                          </span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    const badge = getClassificationBadge(payload.classification);
                    // Color mapping: efficient=green, engaged=orange, time-wasting=red, balanced=grey
                    const color = payload.classification === 'efficient' 
                      ? 'rgb(22, 163, 74)' 
                      : payload.classification === 'engaged'
                      ? 'hsl(var(--primary))'
                      : payload.classification === 'time-wasting'
                      ? 'hsl(var(--destructive))'
                      : 'hsl(var(--muted-foreground))';
                    return (
                      <circle 
                        cx={cx} 
                        cy={cy} 
                        r={6} 
                        fill={color}
                        stroke="white"
                        strokeWidth={2}
                      />
                    );
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Company Comparison Table */}
      {comparison && comparison.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Company Performance Comparison</CardTitle>
            <CardDescription>
              Companies ranked by efficiency. "Efficient Success" = high revenue with low effort (best ROI). 
              "Engaged Success" = high revenue with high effort. "Time Wasting" = high effort with low revenue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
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
                <p className="text-muted-foreground mt-2">
                  <strong>Success:</strong> High activity + High revenue | 
                  <strong className="ml-2">Time Wasting:</strong> High activity + Low revenue | 
                  <strong className="ml-2">Average:</strong> All other combinations
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

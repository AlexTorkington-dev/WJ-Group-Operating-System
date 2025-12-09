import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { format, parseISO, getYear, getMonth } from "date-fns";
import { Phone, TrendingUp, TrendingDown, CheckCircle, XCircle } from "lucide-react";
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

export default function OpportunitiesAnalytics() {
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

  const { data: activityRevenueData } = useQuery<ActivityRevenueAnalyticsData>({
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

  const filterOpportunityData = useMemo(() => {
    return (data: WeeklyOpportunityDataPoint[]) => {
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

  const opportunitiesData = useMemo(() => {
    if (!analytics?.weeklyOpportunities) return [];
    return filterOpportunityData(analytics.weeklyOpportunities);
  }, [analytics?.weeklyOpportunities, filterOpportunityData]);

  if (isLoading) {
    return (
      <div className="p-8" data-testid="loading-opportunities-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Opportunities Analytics</h1>
          <p className="text-muted-foreground mt-1">Loading opportunities data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8" data-testid="error-opportunities-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Opportunities Analytics</h1>
          <p className="text-destructive mt-1">Failed to load analytics data. Please try again.</p>
        </div>
      </div>
    );
  }

  if (!analytics?.weeklyOpportunities || analytics.weeklyOpportunities.length === 0) {
    return (
      <div className="p-8" data-testid="empty-opportunities-analytics">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Opportunities Analytics</h1>
          <p className="text-muted-foreground mt-1">No opportunities data available yet.</p>
        </div>
      </div>
    );
  }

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

  const opportunitiesOpenedData = formatOpportunityData(opportunitiesData, "opened");
  const opportunitiesQuotedData = formatOpportunityData(opportunitiesData, "quoted");
  const opportunitiesClosedWonData = formatOpportunityData(opportunitiesData, "closedWon");
  const opportunitiesClosedLostData = formatOpportunityData(opportunitiesData, "closedLost");

  const totalOpened = opportunitiesData.reduce((sum, d) => sum + d.openedCount, 0);
  const totalQuoted = opportunitiesData.reduce((sum, d) => sum + d.quotedCount, 0);
  const totalClosedWon = opportunitiesData.reduce((sum, d) => sum + d.closedWonCount, 0);
  const totalClosedLost = opportunitiesData.reduce((sum, d) => sum + d.closedLostCount, 0);

  // Conversion rates calculation
  const conversionRatesData = useMemo(() => {
    const safePercentage = (numerator: number, denominator: number) => 
      denominator > 0 ? Math.round((numerator / denominator) * 1000) / 10 : 0;

    return [
      { 
        name: "Open → Won", 
        rate: safePercentage(totalClosedWon, totalOpened),
        color: "hsl(var(--chart-2))",
        description: `${totalClosedWon} of ${totalOpened} opened`
      },
      { 
        name: "Open → Lost", 
        rate: safePercentage(totalClosedLost, totalOpened),
        color: "hsl(var(--destructive))",
        description: `${totalClosedLost} of ${totalOpened} opened`
      },
      { 
        name: "Qualified → Quoted", 
        rate: safePercentage(totalQuoted, totalOpened),
        color: "hsl(var(--chart-3))",
        description: `${totalQuoted} of ${totalOpened} qualified`
      },
      { 
        name: "Quoted → Won", 
        rate: safePercentage(totalClosedWon, totalQuoted),
        color: "hsl(var(--chart-1))",
        description: `${totalClosedWon} of ${totalQuoted} quoted`
      },
      { 
        name: "Quoted → Lost", 
        rate: safePercentage(totalClosedLost, totalQuoted),
        color: "hsl(var(--chart-4))",
        description: `${totalClosedLost} of ${totalQuoted} quoted`
      },
      { 
        name: "Qualified → Won", 
        rate: safePercentage(totalClosedWon, totalOpened),
        color: "hsl(var(--chart-5))",
        description: `${totalClosedWon} of ${totalOpened} qualified`
      },
      { 
        name: "Qualified → Lost", 
        rate: safePercentage(totalClosedLost, totalOpened),
        color: "hsl(var(--muted-foreground))",
        description: `${totalClosedLost} of ${totalOpened} qualified`
      },
    ];
  }, [totalOpened, totalQuoted, totalClosedWon, totalClosedLost]);

  const activity = activityRevenueData?.activity;
  const revenue = activityRevenueData?.revenue;
  const comparison = activityRevenueData?.comparison || [];
  const comparisonMeta = activityRevenueData?.comparisonMeta;

  const getClassificationBadge = (classification: "efficient" | "engaged" | "time-wasting" | "balanced") => {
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
    <div className="p-8" data-testid="page-opportunities-analytics">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold" data-testid="heading-opportunities-analytics">Opportunities Analytics</h1>
        </div>
        <p className="text-muted-foreground">Opportunity trends and activity-revenue efficiency analysis</p>
        
        <Tabs value="opportunities" className="mt-4">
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
          <h2 className="text-2xl font-semibold mb-4" data-testid="heading-opportunities">Opportunity Trends</h2>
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

        {/* Conversion Rates Section */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold" data-testid="heading-conversion-rates">Conversion Rates</h2>
          <Card data-testid="card-conversion-rates">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Pipeline Conversion Analysis
              </CardTitle>
              <CardDescription>
                Percentage conversion rates between opportunity stages based on filtered data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart 
                  data={conversionRatesData} 
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 120, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={true} vertical={false} />
                  <XAxis 
                    type="number" 
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    className="text-xs"
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    className="text-xs"
                    width={110}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                    formatter={(value: number, name: string, props: any) => [
                      `${value}%`,
                      props.payload.description
                    ]}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="rate" radius={[0, 4, 4, 0]}>
                    {conversionRatesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              
              {/* Summary stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400" data-testid="text-open-won-rate">
                    {conversionRatesData[0].rate}%
                  </p>
                  <p className="text-xs text-muted-foreground">Open → Won</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary" data-testid="text-quoted-won-rate">
                    {conversionRatesData[3].rate}%
                  </p>
                  <p className="text-xs text-muted-foreground">Quoted → Won</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold" data-testid="text-qualified-quoted-rate">
                    {conversionRatesData[2].rate}%
                  </p>
                  <p className="text-xs text-muted-foreground">Qualified → Quoted</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-destructive" data-testid="text-open-lost-rate">
                    {conversionRatesData[1].rate}%
                  </p>
                  <p className="text-xs text-muted-foreground">Open → Lost</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Activity-Revenue Analytics Section */}
        {activity && revenue && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Activity & Revenue Analysis</h2>
              <p className="text-sm text-muted-foreground">
                {comparisonMeta && `${comparison.length} companies analyzed`}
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
                    {comparison.filter(c => c.classification === 'efficient').length}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Low effort, high revenue
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Scatter Plot: Activity vs Revenue Correlation */}
            {comparison.length > 0 && (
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
                          const color = payload.classification === 'efficient' 
                            ? 'rgb(22, 163, 74)' 
                            : payload.classification === 'engaged'
                            ? 'rgb(249, 115, 22)'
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
            {comparison.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Activity-Revenue Efficiency Table</CardTitle>
                  <CardDescription>
                    Companies ranked by efficiency. "Efficient Success" = high revenue with low effort (best ROI). 
                    "Engaged Success" = high revenue with high effort. "Time Wasting" = high effort with low revenue.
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
        )}
      </div>
    </div>
  );
}

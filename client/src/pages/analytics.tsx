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

  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics"],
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

  const zacData = useMemo(() => {
    if (!analytics?.weeklyData) return [];
    return filterData(analytics.weeklyData.filter(d => d.userId === "zac-yeats-001"));
  }, [analytics?.weeklyData, filterData]);

  const adisData = useMemo(() => {
    if (!analytics?.weeklyData) return [];
    return filterData(analytics.weeklyData.filter(d => d.userId === "adis-talic-001"));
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

  const formatWeekData = (data: WeeklyDataPoint[], type: "calls" | "meetings") => {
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

  const zacCallsData = formatWeekData(zacData, "calls");
  const zacMeetingsData = formatWeekData(zacData, "meetings");
  const adisCallsData = formatWeekData(adisData, "calls");
  const adisMeetingsData = formatWeekData(adisData, "meetings");

  const opportunitiesOpenedData = formatOpportunityData(opportunitiesData, "opened");
  const opportunitiesQuotedData = formatOpportunityData(opportunitiesData, "quoted");
  const opportunitiesClosedWonData = formatOpportunityData(opportunitiesData, "closedWon");
  const opportunitiesClosedLostData = formatOpportunityData(opportunitiesData, "closedLost");

  const totalZacCalls = zacData.reduce((sum, d) => sum + d.callCount, 0);
  const totalZacMeetings = zacData.reduce((sum, d) => sum + d.meetingCount, 0);
  const totalAdisCalls = adisData.reduce((sum, d) => sum + d.callCount, 0);
  const totalAdisMeetings = adisData.reduce((sum, d) => sum + d.meetingCount, 0);

  const totalOpened = opportunitiesData.reduce((sum, d) => sum + d.openedCount, 0);
  const totalQuoted = opportunitiesData.reduce((sum, d) => sum + d.quotedCount, 0);
  const totalClosedWon = opportunitiesData.reduce((sum, d) => sum + d.closedWonCount, 0);
  const totalClosedLost = opportunitiesData.reduce((sum, d) => sum + d.closedLostCount, 0);

  const hasActiveFilters = selectedYear !== "all" || selectedMonth !== "all";

  const clearFilters = () => {
    setSelectedYear("all");
    setSelectedMonth("all");
  };

  return (
    <div className="p-8" data-testid="page-analytics">
      <div className="mb-6">
        <h1 className="text-3xl font-bold" data-testid="heading-analytics">Analytics</h1>
        <p className="text-muted-foreground mt-1">Weekly activity trends for calls and meetings</p>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-4">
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
          <h2 className="text-2xl font-semibold mb-4" data-testid="heading-zac-yeats">Zac Yeats</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card data-testid="card-zac-calls">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Calls
                </CardTitle>
                <CardDescription>
                  Total: {totalZacCalls.toLocaleString()} calls
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={zacCallsData}>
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

            <Card data-testid="card-zac-meetings">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Meetings
                </CardTitle>
                <CardDescription>
                  Total: {totalZacMeetings.toLocaleString()} meetings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={zacMeetingsData}>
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
          <h2 className="text-2xl font-semibold mb-4" data-testid="heading-adis-talic">Adis Talic</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card data-testid="card-adis-calls">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Calls
                </CardTitle>
                <CardDescription>
                  Total: {totalAdisCalls.toLocaleString()} calls
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={adisCallsData}>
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

            <Card data-testid="card-adis-meetings">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Meetings
                </CardTitle>
                <CardDescription>
                  Total: {totalAdisMeetings.toLocaleString()} meetings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={adisMeetingsData}>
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
      </div>
    </div>
  );
}

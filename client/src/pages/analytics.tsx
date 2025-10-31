import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";
import { Phone, Calendar } from "lucide-react";

interface WeeklyDataPoint {
  weekStart: string;
  userId: string;
  userName: string;
  callCount: number;
  meetingCount: number;
}

interface AnalyticsData {
  weeklyData: WeeklyDataPoint[];
}

export default function Analytics() {
  const { data: analytics, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics"],
  });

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

  const zacData = analytics.weeklyData.filter(d => d.userId === "zac-yeats-001") || [];
  const adisData = analytics.weeklyData.filter(d => d.userId === "adis-talic-001") || [];

  const formatWeekData = (data: WeeklyDataPoint[], type: "calls" | "meetings") => {
    return data.map(d => ({
      week: format(parseISO(d.weekStart), "MMM d, yyyy"),
      count: type === "calls" ? d.callCount : d.meetingCount,
    }));
  };

  const zacCallsData = formatWeekData(zacData, "calls");
  const zacMeetingsData = formatWeekData(zacData, "meetings");
  const adisCallsData = formatWeekData(adisData, "calls");
  const adisMeetingsData = formatWeekData(adisData, "meetings");

  const totalZacCalls = zacData.reduce((sum, d) => sum + d.callCount, 0);
  const totalZacMeetings = zacData.reduce((sum, d) => sum + d.meetingCount, 0);
  const totalAdisCalls = adisData.reduce((sum, d) => sum + d.callCount, 0);
  const totalAdisMeetings = adisData.reduce((sum, d) => sum + d.meetingCount, 0);

  return (
    <div className="p-8" data-testid="page-analytics">
      <div className="mb-6">
        <h1 className="text-3xl font-bold" data-testid="heading-analytics">Analytics</h1>
        <p className="text-muted-foreground mt-1">Weekly activity trends for calls and meetings</p>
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

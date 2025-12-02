import { useQuery } from "@tanstack/react-query";
import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Truck, Route, MapPin, Clock, ArrowRight, Users, Wrench, Calendar, AlertTriangle, Plus } from "lucide-react";
import { SECTIONS } from "@/lib/navigation-config";
import type { TransportVehicle, TransportDriver, TransportJourneyWithRelations, TransportMaintenanceWithRelations } from "@shared/schema";
import { format, isToday, isTomorrow, isPast, startOfDay, addDays } from "date-fns";

interface TransportStats {
  totalVehicles: number;
  availableVehicles: number;
  vehiclesInUse: number;
  vehiclesInMaintenance: number;
  totalDrivers: number;
  availableDrivers: number;
  journeysToday: number;
  journeysThisWeek: number;
  completedJourneys: number;
  pendingMaintenance: number;
  overdueMaintenance: number;
}

const statusStyles: Record<string, string> = {
  planned: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  in_progress: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  completed: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

export default function TransportDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<TransportStats>({
    queryKey: ["/api/transport/stats"],
  });

  const { data: journeys = [] } = useQuery<TransportJourneyWithRelations[]>({
    queryKey: ["/api/transport/journeys"],
  });

  const { data: vehicles = [] } = useQuery<TransportVehicle[]>({
    queryKey: ["/api/transport/vehicles"],
  });

  const { data: drivers = [] } = useQuery<TransportDriver[]>({
    queryKey: ["/api/transport/drivers"],
  });

  const { data: maintenance = [] } = useQuery<TransportMaintenanceWithRelations[]>({
    queryKey: ["/api/transport/maintenance"],
  });

  const todayJourneys = journeys.filter(j => isToday(new Date(j.date)));
  const upcomingJourneys = journeys.filter(j => {
    const jDate = new Date(j.date);
    return jDate >= startOfDay(new Date()) && jDate <= addDays(new Date(), 7);
  }).slice(0, 5);

  const upcomingMaintenance = maintenance.filter(m => {
    const mDate = new Date(m.scheduledDate);
    return mDate >= startOfDay(new Date()) && m.status !== "completed" && m.status !== "cancelled";
  }).slice(0, 5);

  const overdueMaintenance = maintenance.filter(m => {
    return isPast(new Date(m.scheduledDate)) && 
           m.status !== "completed" && 
           m.status !== "cancelled" &&
           !isToday(new Date(m.scheduledDate));
  });

  return (
    <div className="space-y-6" data-testid="transport-dashboard">
      <PageHeader
        title="Transport Planning"
        description="Fleet management, route planning, and delivery logistics"
        icon={<Truck className="h-5 w-5 text-cyan-600" />}
        testId="transport-page-header"
        actions={
          <div className="flex items-center gap-2">
            <Link href="/transport/journeys">
              <Button data-testid="button-new-journey">
                <Plus className="h-4 w-4 mr-2" />
                New Journey
              </Button>
            </Link>
          </div>
        }
      />

      <PageSection title="Overview">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" data-testid="transport-stats-grid">
          <StatCard
            title="Active Vehicles"
            value={statsLoading ? "..." : `${stats?.availableVehicles || 0} / ${stats?.totalVehicles || 0}`}
            icon={Truck}
            variant="blue"
            testId="stat-active-vehicles"
          />
          <StatCard
            title="Routes Today"
            value={statsLoading ? "..." : String(stats?.journeysToday || 0)}
            icon={Route}
            variant="green"
            testId="stat-routes-today"
          />
          <StatCard
            title="Available Drivers"
            value={statsLoading ? "..." : `${stats?.availableDrivers || 0} / ${stats?.totalDrivers || 0}`}
            icon={Users}
            variant="orange"
            testId="stat-available-drivers"
          />
          <StatCard
            title="Pending Maintenance"
            value={statsLoading ? "..." : String(stats?.pendingMaintenance || 0)}
            icon={Wrench}
            variant={stats?.overdueMaintenance ? "red" : "blue"}
            testId="stat-pending-maintenance"
          />
        </div>
      </PageSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <PageSection>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <Route className="h-4 w-4 text-cyan-600" />
                Upcoming Journeys
              </CardTitle>
              <Link href="/transport/journeys">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingJourneys.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Route className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p>No upcoming journeys</p>
                  <Link href="/transport/journeys">
                    <Button variant="link" className="mt-2">Plan a journey</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingJourneys.map((journey) => (
                    <div key={journey.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50" data-testid={`journey-preview-${journey.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(journey.date), "EEE")}
                          </div>
                          <div className={`text-lg font-semibold ${isToday(new Date(journey.date)) ? "text-cyan-600" : ""}`}>
                            {format(new Date(journey.date), "d")}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium">{journey.customer}</div>
                          <div className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {journey.originPostcode} → {journey.destinationPostcode}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className={statusStyles[journey.status || "planned"]}>
                        {journey.status || "planned"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </PageSection>

        <PageSection>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <Wrench className="h-4 w-4 text-orange-600" />
                Upcoming Maintenance
              </CardTitle>
              <Link href="/transport/maintenance">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {overdueMaintenance.length > 0 && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <div className="flex items-center gap-2 text-red-600 font-medium">
                    <AlertTriangle className="h-4 w-4" />
                    {overdueMaintenance.length} overdue maintenance item{overdueMaintenance.length > 1 ? "s" : ""}
                  </div>
                </div>
              )}
              {upcomingMaintenance.length === 0 && overdueMaintenance.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Wrench className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p>No upcoming maintenance</p>
                  <Link href="/transport/maintenance">
                    <Button variant="link" className="mt-2">Schedule maintenance</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingMaintenance.map((record) => (
                    <div key={record.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50" data-testid={`maintenance-preview-${record.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(record.scheduledDate), "EEE")}
                          </div>
                          <div className="text-lg font-semibold">
                            {format(new Date(record.scheduledDate), "d")}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium">{record.title}</div>
                          <div className="text-sm text-muted-foreground flex items-center gap-1">
                            <Truck className="h-3 w-3" />
                            {record.vehicle?.registration} - {record.maintenanceType}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {record.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </PageSection>
      </div>

      <PageSection title="Quick Access">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" data-testid="transport-quick-access">
          {SECTIONS.transport.menuItems.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.url} href={item.url}>
                <Card 
                  className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group h-full"
                  data-testid={`card-quick-access-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 transition-transform group-hover:scale-110">
                        <Icon className="h-4 w-4 text-cyan-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{item.title}</p>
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

      <PageSection title="Fleet Overview">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Vehicles by Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Available</span>
                  <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                    {stats?.availableVehicles || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">In Use</span>
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                    {stats?.vehiclesInUse || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Maintenance</span>
                  <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-500/20">
                    {stats?.vehiclesInMaintenance || 0}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Drivers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Total Drivers</span>
                  <span className="font-medium">{stats?.totalDrivers || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Available</span>
                  <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                    {stats?.availableDrivers || 0}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Journeys This Week</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Total Planned</span>
                  <span className="font-medium">{stats?.journeysThisWeek || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Completed</span>
                  <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                    {stats?.completedJourneys || 0}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </PageSection>
    </div>
  );
}

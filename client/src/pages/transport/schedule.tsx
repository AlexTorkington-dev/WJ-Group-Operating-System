import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, PageSection } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarDays, ChevronLeft, ChevronRight, Truck, User, Clock, MapPin, Route } from "lucide-react";
import type { TransportVehicle, TransportDriver, TransportJourneyWithRelations, TransportMaintenanceWithRelations } from "@shared/schema";
import { format, startOfWeek, endOfWeek, addDays, addWeeks, subWeeks, isSameDay, parseISO } from "date-fns";
import { Link } from "wouter";

const statusStyles: Record<string, string> = {
  planned: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  in_progress: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  completed: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const maintenanceStyles: Record<string, string> = {
  service: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  mot: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
  repair: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  inspection: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  other: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

type ViewMode = "week" | "vehicle" | "driver";

export default function SchedulePage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("all");
  const [selectedDriverId, setSelectedDriverId] = useState<string>("all");

  const { data: journeys = [], isLoading: journeysLoading } = useQuery<TransportJourneyWithRelations[]>({
    queryKey: ["/api/transport/journeys"],
  });

  const { data: maintenance = [], isLoading: maintenanceLoading } = useQuery<TransportMaintenanceWithRelations[]>({
    queryKey: ["/api/transport/maintenance"],
  });

  const { data: vehicles = [] } = useQuery<TransportVehicle[]>({
    queryKey: ["/api/transport/vehicles"],
  });

  const { data: drivers = [] } = useQuery<TransportDriver[]>({
    queryKey: ["/api/transport/drivers"],
  });

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const navigateWeek = (direction: "prev" | "next") => {
    setCurrentDate(direction === "next" ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getJourneysForDay = (date: Date) => {
    return journeys.filter(j => {
      const journeyDate = new Date(j.date);
      const matches = isSameDay(journeyDate, date);
      
      if (selectedVehicleId !== "all" && j.vehicleId !== selectedVehicleId) return false;
      if (selectedDriverId !== "all" && j.driverId !== selectedDriverId) return false;
      
      return matches;
    });
  };

  const getMaintenanceForDay = (date: Date) => {
    return maintenance.filter(m => {
      const schedDate = new Date(m.scheduledDate);
      const matches = isSameDay(schedDate, date);
      
      if (selectedVehicleId !== "all" && m.vehicleId !== selectedVehicleId) return false;
      
      return matches;
    });
  };

  const formatTime = (minutes: number | null | undefined) => {
    if (!minutes) return "";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const isToday = (date: Date) => isSameDay(date, new Date());

  const isLoading = journeysLoading || maintenanceLoading;

  return (
    <div className="space-y-6" data-testid="transport-schedule-page">
      <PageHeader
        title="Transport Schedule"
        description="Weekly overview of journeys and maintenance"
        icon={<CalendarDays className="h-5 w-5 text-cyan-600" />}
        testId="schedule-page-header"
        actions={
          <div className="flex items-center gap-2">
            <Link href="/transport/journeys">
              <Button variant="outline" size="sm">
                <Route className="h-4 w-4 mr-2" />
                Journey Planner
              </Button>
            </Link>
            <Link href="/transport/maintenance">
              <Button variant="outline" size="sm">
                Maintenance
              </Button>
            </Link>
          </div>
        }
      />

      <PageSection>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => navigateWeek("prev")} data-testid="button-prev-week">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" onClick={goToToday} data-testid="button-today">
                Today
              </Button>
              <Button variant="outline" size="icon" onClick={() => navigateWeek("next")} data-testid="button-next-week">
                <ChevronRight className="h-4 w-4" />
              </Button>
              <span className="ml-4 font-medium">
                {format(weekStart, "d MMM")} - {format(weekEnd, "d MMM yyyy")}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                <SelectTrigger className="w-[180px]" data-testid="select-vehicle-filter">
                  <Truck className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Vehicles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Vehicles</SelectItem>
                  {vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      {vehicle.registration}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                <SelectTrigger className="w-[180px]" data-testid="select-driver-filter">
                  <User className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Drivers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Drivers</SelectItem>
                  {drivers.map((driver) => (
                    <SelectItem key={driver.id} value={driver.id}>
                      {driver.firstName} {driver.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading schedule...</div>
            ) : (
              <div className="grid grid-cols-7 border-t">
                {weekDays.map((day) => {
                  const dayJourneys = getJourneysForDay(day);
                  const dayMaintenance = getMaintenanceForDay(day);
                  const hasItems = dayJourneys.length > 0 || dayMaintenance.length > 0;
                  
                  return (
                    <div
                      key={day.toISOString()}
                      className={`min-h-[200px] border-r last:border-r-0 ${
                        isToday(day) ? "bg-cyan-50/50 dark:bg-cyan-950/20" : ""
                      }`}
                      data-testid={`day-${format(day, "yyyy-MM-dd")}`}
                    >
                      <div className={`sticky top-0 p-2 border-b text-center ${
                        isToday(day) ? "bg-cyan-100/50 dark:bg-cyan-900/30" : "bg-muted/30"
                      }`}>
                        <div className="text-sm font-medium">{format(day, "EEE")}</div>
                        <div className={`text-lg ${isToday(day) ? "font-bold text-cyan-600" : ""}`}>
                          {format(day, "d")}
                        </div>
                      </div>
                      <div className="p-2 space-y-2">
                        {dayJourneys.map((journey) => (
                          <div
                            key={journey.id}
                            className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/50 text-xs space-y-1"
                            data-testid={`journey-card-${journey.id}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-medium truncate">{journey.customer}</span>
                              <Badge variant="outline" className={statusStyles[journey.status || "planned"] + " text-[10px] px-1"}>
                                {journey.status?.charAt(0).toUpperCase()}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate">{journey.originPostcode} → {journey.destinationPostcode}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              {journey.vehicle && (
                                <span className="flex items-center gap-0.5">
                                  <Truck className="h-3 w-3" />
                                  {journey.vehicle.registration}
                                </span>
                              )}
                              {journey.driver && (
                                <span className="flex items-center gap-0.5">
                                  <User className="h-3 w-3" />
                                  {journey.driver.firstName}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {journey.miles} mi / {formatTime(journey.estimatedTimeMinutes)}
                            </div>
                          </div>
                        ))}
                        {dayMaintenance.map((record) => (
                          <div
                            key={record.id}
                            className="p-2 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200/50 dark:border-orange-800/50 text-xs space-y-1"
                            data-testid={`maintenance-card-${record.id}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <Badge variant="outline" className={maintenanceStyles[record.maintenanceType] + " text-[10px] px-1"}>
                                {record.maintenanceType.toUpperCase()}
                              </Badge>
                            </div>
                            <div className="font-medium truncate">{record.title}</div>
                            {record.vehicle && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Truck className="h-3 w-3" />
                                {record.vehicle.registration}
                              </div>
                            )}
                            {record.provider && (
                              <div className="text-muted-foreground truncate">
                                @ {record.provider}
                              </div>
                            )}
                          </div>
                        ))}
                        {!hasItems && (
                          <div className="text-center text-xs text-muted-foreground py-4">
                            No events
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </PageSection>

      <PageSection>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Route className="h-4 w-4 text-blue-600" />
                This Week's Journeys
              </CardTitle>
            </CardHeader>
            <CardContent>
              {journeys.filter(j => {
                const jDate = new Date(j.date);
                return jDate >= weekStart && jDate <= weekEnd;
              }).length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center">
                  No journeys scheduled this week
                </div>
              ) : (
                <div className="space-y-2">
                  {journeys
                    .filter(j => {
                      const jDate = new Date(j.date);
                      return jDate >= weekStart && jDate <= weekEnd;
                    })
                    .slice(0, 5)
                    .map((journey) => (
                      <div key={journey.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                        <div className="flex items-center gap-3">
                          <div className="text-sm font-medium w-16">
                            {format(new Date(journey.date), "EEE d")}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{journey.customer}</div>
                            <div className="text-xs text-muted-foreground">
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

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-orange-600" />
                This Week's Maintenance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {maintenance.filter(m => {
                const mDate = new Date(m.scheduledDate);
                return mDate >= weekStart && mDate <= weekEnd;
              }).length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center">
                  No maintenance scheduled this week
                </div>
              ) : (
                <div className="space-y-2">
                  {maintenance
                    .filter(m => {
                      const mDate = new Date(m.scheduledDate);
                      return mDate >= weekStart && mDate <= weekEnd;
                    })
                    .slice(0, 5)
                    .map((record) => (
                      <div key={record.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                        <div className="flex items-center gap-3">
                          <div className="text-sm font-medium w-16">
                            {format(new Date(record.scheduledDate), "EEE d")}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{record.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {record.vehicle?.registration} - {record.maintenanceType}
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline" className={maintenanceStyles[record.maintenanceType]}>
                          {record.maintenanceType}
                        </Badge>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </PageSection>
    </div>
  );
}

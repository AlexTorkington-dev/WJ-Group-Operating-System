import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PageHeader, PageSection } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Route, Plus, Pencil, Trash2, AlertTriangle, Clock, MapPin, Calculator, Truck, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TransportVehicle, TransportDriver, TransportJourneyWithRelations, Company } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";

const journeyFormSchema = z.object({
  date: z.string().min(1, "Date is required"),
  scheduledDeparture: z.string().optional(),
  customer: z.string().min(1, "Customer name is required"),
  originPostcode: z.string().min(1, "Origin postcode is required"),
  destinationPostcode: z.string().min(1, "Destination postcode is required"),
  miles: z.number().min(0.1, "Miles must be greater than 0"),
  estimatedTimeMinutes: z.number().optional(),
  vehicleId: z.string().optional(),
  driverId: z.string().optional(),
  companyId: z.string().optional(),
  loadDescription: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["planned", "in_progress", "completed", "cancelled"]).default("planned"),
});

type JourneyFormData = z.infer<typeof journeyFormSchema>;

const statusStyles: Record<string, string> = {
  planned: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  in_progress: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  completed: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const statusLabels: Record<string, string> = {
  planned: "Planned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function JourneysPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJourney, setEditingJourney] = useState<TransportJourneyWithRelations | null>(null);
  const [deleteJourney, setDeleteJourney] = useState<TransportJourneyWithRelations | null>(null);
  const [calculatedTime, setCalculatedTime] = useState<string | null>(null);

  const form = useForm<JourneyFormData>({
    resolver: zodResolver(journeyFormSchema),
    defaultValues: {
      date: format(new Date(), "yyyy-MM-dd"),
      scheduledDeparture: "",
      customer: "",
      originPostcode: "",
      destinationPostcode: "",
      miles: 0,
      estimatedTimeMinutes: undefined,
      vehicleId: "",
      driverId: "",
      companyId: "",
      loadDescription: "",
      notes: "",
      status: "planned",
    },
  });

  const { data: journeys = [], isLoading } = useQuery<TransportJourneyWithRelations[]>({
    queryKey: ["/api/transport/journeys"],
  });

  const { data: vehicles = [] } = useQuery<TransportVehicle[]>({
    queryKey: ["/api/transport/vehicles"],
  });

  const { data: drivers = [] } = useQuery<TransportDriver[]>({
    queryKey: ["/api/transport/drivers"],
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const calculateTimeMutation = useMutation({
    mutationFn: async ({ miles, vehicleId }: { miles: number; vehicleId?: string }) => {
      const response = await apiRequest("POST", "/api/transport/journeys/calculate-time", { miles, vehicleId });
      return response.json();
    },
    onSuccess: (data) => {
      setCalculatedTime(data.formattedTime);
      form.setValue("estimatedTimeMinutes", data.estimatedMinutes);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: JourneyFormData) => {
      const payload = {
        ...data,
        date: new Date(data.date).toISOString(),
        scheduledDeparture: data.scheduledDeparture ? new Date(`${data.date}T${data.scheduledDeparture}`).toISOString() : null,
        vehicleId: data.vehicleId && data.vehicleId !== "none" ? data.vehicleId : null,
        driverId: data.driverId && data.driverId !== "none" ? data.driverId : null,
        companyId: data.companyId && data.companyId !== "none" ? data.companyId : null,
      };
      return await apiRequest("POST", "/api/transport/journeys", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/journeys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transport/stats"] });
      setDialogOpen(false);
      form.reset();
      setCalculatedTime(null);
      toast({ title: "Journey created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create journey", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<JourneyFormData> }) => {
      const payload = {
        ...data,
        date: data.date ? new Date(data.date).toISOString() : undefined,
        scheduledDeparture: data.scheduledDeparture && data.date ? new Date(`${data.date}T${data.scheduledDeparture}`).toISOString() : null,
        vehicleId: data.vehicleId && data.vehicleId !== "none" ? data.vehicleId : null,
        driverId: data.driverId && data.driverId !== "none" ? data.driverId : null,
        companyId: data.companyId && data.companyId !== "none" ? data.companyId : null,
      };
      return await apiRequest("PATCH", `/api/transport/journeys/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/journeys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transport/stats"] });
      setDialogOpen(false);
      setEditingJourney(null);
      form.reset();
      setCalculatedTime(null);
      toast({ title: "Journey updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update journey", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/transport/journeys/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/journeys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transport/stats"] });
      setDeleteJourney(null);
      toast({ title: "Journey deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete journey", variant: "destructive" });
    },
  });

  const handleSubmit = (data: JourneyFormData) => {
    if (editingJourney) {
      updateMutation.mutate({ id: editingJourney.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (journey: TransportJourneyWithRelations) => {
    setEditingJourney(journey);
    form.reset({
      date: format(new Date(journey.date), "yyyy-MM-dd"),
      scheduledDeparture: journey.scheduledDeparture ? format(new Date(journey.scheduledDeparture), "HH:mm") : "",
      customer: journey.customer,
      originPostcode: journey.originPostcode,
      destinationPostcode: journey.destinationPostcode,
      miles: journey.miles || 0,
      estimatedTimeMinutes: journey.estimatedTimeMinutes || undefined,
      vehicleId: journey.vehicleId || "",
      driverId: journey.driverId || "",
      companyId: journey.companyId || "",
      loadDescription: journey.loadDescription || "",
      notes: journey.notes || "",
      status: (journey.status || "planned") as any,
    });
    if (journey.estimatedTimeMinutes) {
      const hours = Math.floor(journey.estimatedTimeMinutes / 60);
      const mins = journey.estimatedTimeMinutes % 60;
      setCalculatedTime(hours > 0 ? `${hours}h ${mins}m` : `${mins}m`);
    }
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingJourney(null);
    setCalculatedTime(null);
    form.reset();
  };

  const handleCalculateTime = () => {
    const miles = form.getValues("miles");
    const vehicleId = form.getValues("vehicleId");
    if (miles > 0) {
      calculateTimeMutation.mutate({ miles, vehicleId: vehicleId || undefined });
    }
  };

  const formatTime = (minutes: number | null) => {
    if (!minutes) return "-";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const availableVehicles = vehicles.filter(v => v.status === "available" || v.id === editingJourney?.vehicleId);
  const availableDrivers = drivers.filter(d => d.status === "available" || d.id === editingJourney?.driverId);

  return (
    <div className="space-y-6" data-testid="transport-journeys-page">
      <PageHeader
        title="Journey Planner"
        description="Plan and manage delivery journeys"
        icon={<Route className="h-5 w-5 text-cyan-600" />}
        testId="journeys-page-header"
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            if (!open) handleDialogClose();
            else setDialogOpen(true);
          }}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-journey">
                <Plus className="h-4 w-4 mr-2" />
                New Journey
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingJourney ? "Edit Journey" : "Plan New Journey"}</DialogTitle>
                <DialogDescription>
                  {editingJourney ? "Update the journey details." : "Enter journey details. Distance is automatically calculated to estimate time."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="scheduledDeparture"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time (Optional)</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} data-testid="input-start-time" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="customer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Jewson" {...field} data-testid="input-customer" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="originPostcode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Origin Postcode</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. WV13 2JT" {...field} data-testid="input-origin" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="destinationPostcode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Destination Postcode</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. B1 1AA" {...field} data-testid="input-destination" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="miles"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Miles</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.1"
                              placeholder="0" 
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-miles" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="space-y-2">
                      <FormLabel>Estimated Time</FormLabel>
                      <div className="flex items-center gap-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={handleCalculateTime}
                          disabled={calculateTimeMutation.isPending}
                          data-testid="button-calculate-time"
                        >
                          <Calculator className="h-4 w-4 mr-2" />
                          Calculate
                        </Button>
                        {calculatedTime && (
                          <span className="text-sm font-medium text-cyan-600">
                            {calculatedTime}
                          </span>
                        )}
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-status">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="planned">Planned</SelectItem>
                              <SelectItem value="in_progress">In Progress</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="vehicleId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-vehicle">
                                <SelectValue placeholder="Select vehicle" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">No vehicle assigned</SelectItem>
                              {availableVehicles.map((vehicle) => (
                                <SelectItem key={vehicle.id} value={vehicle.id}>
                                  {vehicle.registration}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="driverId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Driver (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-driver">
                                <SelectValue placeholder="Select driver" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">No driver assigned</SelectItem>
                              {availableDrivers.map((driver) => (
                                <SelectItem key={driver.id} value={driver.id}>
                                  {driver.firstName} {driver.lastName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="companyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-company">
                              <SelectValue placeholder="Select customer" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">No customer linked</SelectItem>
                            {companies.map((company) => (
                              <SelectItem key={company.id} value={company.id}>
                                {company.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="loadDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Load Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Describe the load..." {...field} data-testid="input-load" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Any additional notes" {...field} data-testid="input-notes" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={handleDialogClose}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit-journey">
                      {editingJourney ? "Save Changes" : "Create Journey"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <PageSection>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading journeys...</div>
            ) : journeys.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Route className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No journeys planned yet. Create your first journey to get started.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Distance / Time</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Driver</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {journeys.map((journey) => (
                    <TableRow key={journey.id} data-testid={`row-journey-${journey.id}`}>
                      <TableCell className="font-medium">
                        <div>
                          <div>{format(new Date(journey.date), "dd/MM/yyyy")}</div>
                          {journey.scheduledDeparture && (
                            <div className="text-sm text-muted-foreground">{format(new Date(journey.scheduledDeparture), "HH:mm")}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="text-sm">{journey.originPostcode}</div>
                            <div className="text-sm text-muted-foreground">to {journey.destinationPostcode}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="text-sm">{journey.miles} miles</div>
                            <div className="text-sm text-muted-foreground">{formatTime(journey.estimatedTimeMinutes)}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {journey.vehicle ? (
                          <div className="flex items-center gap-1">
                            <Truck className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">{journey.vehicle.registration}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {journey.driver ? (
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">{journey.driver.firstName} {journey.driver.lastName}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusStyles[journey.status || "planned"]}>
                          {statusLabels[journey.status || "planned"]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(journey)}
                            data-testid={`button-edit-${journey.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteJourney(journey)}
                            data-testid={`button-delete-${journey.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </PageSection>

      <Dialog open={!!deleteJourney} onOpenChange={(open) => !open && setDeleteJourney(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Journey
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this journey from {deleteJourney?.originPostcode} to {deleteJourney?.destinationPostcode}? 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteJourney(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteJourney && deleteMutation.mutate(deleteJourney.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Wrench, Plus, Pencil, Trash2, AlertTriangle, Calendar, Truck, CheckCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TransportVehicle, TransportMaintenanceWithRelations } from "@shared/schema";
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
import { format, isPast, isFuture, isToday, addDays } from "date-fns";

const maintenanceFormSchema = z.object({
  vehicleId: z.string().min(1, "Vehicle is required"),
  maintenanceType: z.enum(["service", "mot", "repair", "inspection", "other"]),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  scheduledDate: z.string().min(1, "Scheduled date is required"),
  completedDate: z.string().optional(),
  nextDueDate: z.string().optional(),
  estimatedCostPence: z.number().optional(),
  actualCostPence: z.number().optional(),
  provider: z.string().optional(),
  invoiceReference: z.string().optional(),
  status: z.enum(["scheduled", "in_progress", "completed", "cancelled", "overdue"]).default("scheduled"),
  notes: z.string().optional(),
});

type MaintenanceFormData = z.infer<typeof maintenanceFormSchema>;

const statusStyles: Record<string, string> = {
  scheduled: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  in_progress: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  completed: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-gray-500/10 text-gray-600 border-gray-500/20",
  overdue: "bg-red-500/10 text-red-600 border-red-500/20",
};

const typeStyles: Record<string, string> = {
  service: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  mot: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
  repair: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  inspection: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  other: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const typeLabels: Record<string, string> = {
  service: "Service",
  mot: "MOT",
  repair: "Repair",
  inspection: "Inspection",
  other: "Other",
};

const statusLabels: Record<string, string> = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
  overdue: "Overdue",
};

export default function MaintenancePage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<TransportMaintenanceWithRelations | null>(null);
  const [deleteMaintenance, setDeleteMaintenance] = useState<TransportMaintenanceWithRelations | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  const form = useForm<MaintenanceFormData>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues: {
      vehicleId: "",
      maintenanceType: "service",
      title: "",
      description: "",
      scheduledDate: format(new Date(), "yyyy-MM-dd"),
      completedDate: "",
      nextDueDate: "",
      estimatedCostPence: undefined,
      actualCostPence: undefined,
      provider: "",
      invoiceReference: "",
      status: "scheduled",
      notes: "",
    },
  });

  const { data: maintenance = [], isLoading } = useQuery<TransportMaintenanceWithRelations[]>({
    queryKey: ["/api/transport/maintenance"],
  });

  const { data: vehicles = [] } = useQuery<TransportVehicle[]>({
    queryKey: ["/api/transport/vehicles"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: MaintenanceFormData) => {
      const payload = {
        ...data,
        scheduledDate: new Date(data.scheduledDate).toISOString(),
        completedDate: data.completedDate ? new Date(data.completedDate).toISOString() : null,
        nextDueDate: data.nextDueDate ? new Date(data.nextDueDate).toISOString() : null,
        estimatedCostPence: data.estimatedCostPence || null,
        actualCostPence: data.actualCostPence || null,
      };
      return await apiRequest("POST", "/api/transport/maintenance", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transport/stats"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Maintenance record created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create maintenance record", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<MaintenanceFormData> }) => {
      const payload = {
        ...data,
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate).toISOString() : undefined,
        completedDate: data.completedDate ? new Date(data.completedDate).toISOString() : null,
        nextDueDate: data.nextDueDate ? new Date(data.nextDueDate).toISOString() : null,
        estimatedCostPence: data.estimatedCostPence || null,
        actualCostPence: data.actualCostPence || null,
      };
      return await apiRequest("PATCH", `/api/transport/maintenance/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transport/stats"] });
      setDialogOpen(false);
      setEditingMaintenance(null);
      form.reset();
      toast({ title: "Maintenance record updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update maintenance record", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/transport/maintenance/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transport/stats"] });
      setDeleteMaintenance(null);
      toast({ title: "Maintenance record deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete maintenance record", variant: "destructive" });
    },
  });

  const handleSubmit = (data: MaintenanceFormData) => {
    if (editingMaintenance) {
      updateMutation.mutate({ id: editingMaintenance.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (record: TransportMaintenanceWithRelations) => {
    setEditingMaintenance(record);
    form.reset({
      vehicleId: record.vehicleId,
      maintenanceType: record.maintenanceType as any,
      title: record.title,
      description: record.description || "",
      scheduledDate: format(new Date(record.scheduledDate), "yyyy-MM-dd"),
      completedDate: record.completedDate ? format(new Date(record.completedDate), "yyyy-MM-dd") : "",
      nextDueDate: record.nextDueDate ? format(new Date(record.nextDueDate), "yyyy-MM-dd") : "",
      estimatedCostPence: record.estimatedCostPence || undefined,
      actualCostPence: record.actualCostPence || undefined,
      provider: record.provider || "",
      invoiceReference: record.invoiceReference || "",
      status: (record.status || "scheduled") as any,
      notes: record.notes || "",
    });
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingMaintenance(null);
    form.reset();
  };

  const formatCurrency = (pence: number | null | undefined) => {
    if (!pence) return "-";
    return `£${(pence / 100).toFixed(2)}`;
  };

  const filterMaintenance = () => {
    switch (activeTab) {
      case "upcoming":
        return maintenance.filter(m => 
          m.status !== "completed" && m.status !== "cancelled" &&
          isFuture(new Date(m.scheduledDate))
        );
      case "overdue":
        return maintenance.filter(m => 
          m.status !== "completed" && m.status !== "cancelled" &&
          isPast(new Date(m.scheduledDate)) && !isToday(new Date(m.scheduledDate))
        );
      case "completed":
        return maintenance.filter(m => m.status === "completed");
      default:
        return maintenance;
    }
  };

  const filteredMaintenance = filterMaintenance();

  const upcomingCount = maintenance.filter(m => 
    m.status !== "completed" && m.status !== "cancelled" &&
    isFuture(new Date(m.scheduledDate))
  ).length;

  const overdueCount = maintenance.filter(m => 
    m.status !== "completed" && m.status !== "cancelled" &&
    isPast(new Date(m.scheduledDate)) && !isToday(new Date(m.scheduledDate))
  ).length;

  return (
    <div className="space-y-6" data-testid="transport-maintenance-page">
      <PageHeader
        title="Vehicle Maintenance"
        description="Track service, MOTs, repairs and inspections"
        icon={<Wrench className="h-5 w-5 text-cyan-600" />}
        testId="maintenance-page-header"
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            if (!open) handleDialogClose();
            else setDialogOpen(true);
          }}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-maintenance">
                <Plus className="h-4 w-4 mr-2" />
                Add Record
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingMaintenance ? "Edit Maintenance Record" : "Add Maintenance Record"}</DialogTitle>
                <DialogDescription>
                  {editingMaintenance ? "Update the maintenance details." : "Schedule a new service, MOT, or repair."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="vehicleId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-vehicle">
                                <SelectValue placeholder="Select vehicle" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {vehicles.map((vehicle) => (
                                <SelectItem key={vehicle.id} value={vehicle.id}>
                                  {vehicle.registration} - {vehicle.vehicleType}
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
                      name="maintenanceType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-type">
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="service">Service</SelectItem>
                              <SelectItem value="mot">MOT</SelectItem>
                              <SelectItem value="repair">Repair</SelectItem>
                              <SelectItem value="inspection">Inspection</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Annual MOT Test" {...field} data-testid="input-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Details about the maintenance work..." {...field} data-testid="input-description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="scheduledDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Scheduled Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-scheduled-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="completedDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Completed Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-completed-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="nextDueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Next Due Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-next-due-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="estimatedCostPence"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estimated Cost (£)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01"
                              placeholder="0.00" 
                              {...field}
                              value={field.value ? (field.value / 100).toFixed(2) : ""}
                              onChange={(e) => field.onChange(Math.round(parseFloat(e.target.value) * 100) || undefined)}
                              data-testid="input-estimated-cost" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="actualCostPence"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Actual Cost (£)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01"
                              placeholder="0.00" 
                              {...field}
                              value={field.value ? (field.value / 100).toFixed(2) : ""}
                              onChange={(e) => field.onChange(Math.round(parseFloat(e.target.value) * 100) || undefined)}
                              data-testid="input-actual-cost" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="provider"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Provider / Garage (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Smith's Garage" {...field} data-testid="input-provider" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="invoiceReference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Invoice Reference (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. INV-12345" {...field} data-testid="input-invoice" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                          </SelectContent>
                        </Select>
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
                    <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit">
                      {editingMaintenance ? "Save Changes" : "Create Record"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <PageSection>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{upcomingCount}</div>
                  <div className="text-sm text-muted-foreground">Upcoming</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-500/10">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{overdueCount}</div>
                  <div className="text-sm text-muted-foreground">Overdue</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{maintenance.filter(m => m.status === "completed").length}</div>
                  <div className="text-sm text-muted-foreground">Completed</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-0">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
                <TabsTrigger value="upcoming" data-testid="tab-upcoming">Upcoming</TabsTrigger>
                <TabsTrigger value="overdue" data-testid="tab-overdue">Overdue</TabsTrigger>
                <TabsTrigger value="completed" data-testid="tab-completed">Completed</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="p-0 pt-4">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading maintenance records...</div>
            ) : filteredMaintenance.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Wrench className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No maintenance records found.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Scheduled</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMaintenance.map((record) => (
                    <TableRow key={record.id} data-testid={`row-maintenance-${record.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{record.vehicle?.registration}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={typeStyles[record.maintenanceType]}>
                          {typeLabels[record.maintenanceType]}
                        </Badge>
                      </TableCell>
                      <TableCell>{record.title}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {format(new Date(record.scheduledDate), "dd/MM/yyyy")}
                        </div>
                      </TableCell>
                      <TableCell>
                        {record.actualCostPence ? formatCurrency(record.actualCostPence) : formatCurrency(record.estimatedCostPence)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusStyles[record.status || "scheduled"]}>
                          {statusLabels[record.status || "scheduled"]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(record)}
                            data-testid={`button-edit-${record.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteMaintenance(record)}
                            data-testid={`button-delete-${record.id}`}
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

      <Dialog open={!!deleteMaintenance} onOpenChange={(open) => !open && setDeleteMaintenance(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Maintenance Record
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deleteMaintenance?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteMaintenance(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteMaintenance && deleteMutation.mutate(deleteMaintenance.id)}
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

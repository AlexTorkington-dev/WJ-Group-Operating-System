import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PageHeader, PageSection } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Truck, Plus, Pencil, Trash2, AlertTriangle, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TransportVehicle } from "@shared/schema";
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

const vehicleFormSchema = z.object({
  registration: z.string().min(1, "Registration is required"),
  vehicleType: z.enum(["articulated", "flatbed_trailer", "curtain_sider", "18t_truck", "flatbed_van"]),
  make: z.string().optional(),
  model: z.string().optional(),
  year: z.number().optional(),
  capacity: z.string().optional(),
  status: z.enum(["available", "in_use", "maintenance", "off_road"]).default("available"),
  motDueDate: z.string().optional(),
  serviceDueDate: z.string().optional(),
  notes: z.string().optional(),
});

type VehicleFormData = z.infer<typeof vehicleFormSchema>;

const vehicleTypeLabels: Record<string, string> = {
  articulated: "Articulated",
  flatbed_trailer: "Flatbed Trailer",
  curtain_sider: "Curtain Sider",
  "18t_truck": "18T Truck",
  flatbed_van: "Flatbed Van",
};

const statusStyles: Record<string, string> = {
  available: "bg-green-500/10 text-green-600 border-green-500/20",
  in_use: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  maintenance: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  off_road: "bg-red-500/10 text-red-600 border-red-500/20",
};

export default function VehiclesPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<TransportVehicle | null>(null);
  const [deleteVehicle, setDeleteVehicle] = useState<TransportVehicle | null>(null);

  const form = useForm<VehicleFormData>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      registration: "",
      vehicleType: "flatbed_trailer",
      make: "",
      model: "",
      capacity: "",
      status: "available",
      motDueDate: "",
      serviceDueDate: "",
      notes: "",
    },
  });

  const { data: vehicles = [], isLoading } = useQuery<TransportVehicle[]>({
    queryKey: ["/api/transport/vehicles"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: VehicleFormData) => {
      const payload = {
        ...data,
        year: data.year || undefined,
        motDueDate: data.motDueDate ? new Date(data.motDueDate).toISOString() : undefined,
        serviceDueDate: data.serviceDueDate ? new Date(data.serviceDueDate).toISOString() : undefined,
      };
      return await apiRequest("POST", "/api/transport/vehicles", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/vehicles"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Vehicle created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create vehicle", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<VehicleFormData> }) => {
      const payload = {
        ...data,
        year: data.year || undefined,
        motDueDate: data.motDueDate ? new Date(data.motDueDate).toISOString() : undefined,
        serviceDueDate: data.serviceDueDate ? new Date(data.serviceDueDate).toISOString() : undefined,
      };
      return await apiRequest("PATCH", `/api/transport/vehicles/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/vehicles"] });
      setDialogOpen(false);
      setEditingVehicle(null);
      form.reset();
      toast({ title: "Vehicle updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update vehicle", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/transport/vehicles/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/vehicles"] });
      setDeleteVehicle(null);
      toast({ title: "Vehicle deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete vehicle", variant: "destructive" });
    },
  });

  const handleSubmit = (data: VehicleFormData) => {
    if (editingVehicle) {
      updateMutation.mutate({ id: editingVehicle.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (vehicle: TransportVehicle) => {
    setEditingVehicle(vehicle);
    form.reset({
      registration: vehicle.registration,
      vehicleType: vehicle.vehicleType as any,
      make: vehicle.make || "",
      model: vehicle.model || "",
      year: vehicle.year || undefined,
      capacity: vehicle.capacity || "",
      status: (vehicle.status || "available") as any,
      motDueDate: vehicle.motDueDate ? format(new Date(vehicle.motDueDate), "yyyy-MM-dd") : "",
      serviceDueDate: vehicle.serviceDueDate ? format(new Date(vehicle.serviceDueDate), "yyyy-MM-dd") : "",
      notes: vehicle.notes || "",
    });
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingVehicle(null);
    form.reset();
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return null;
    return format(new Date(date), "dd/MM/yyyy");
  };

  const isDateExpiring = (date: Date | string | null) => {
    if (!date) return false;
    const d = new Date(date);
    const now = new Date();
    const daysUntil = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntil <= 30;
  };

  return (
    <div className="space-y-6" data-testid="transport-vehicles-page">
      <PageHeader
        title="Vehicle Fleet"
        description="Manage your transport fleet"
        icon={<Truck className="h-5 w-5 text-cyan-600" />}
        testId="vehicles-page-header"
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            if (!open) handleDialogClose();
            else setDialogOpen(true);
          }}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-vehicle">
                <Plus className="h-4 w-4 mr-2" />
                Add Vehicle
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}</DialogTitle>
                <DialogDescription>
                  {editingVehicle ? "Update the vehicle details." : "Add a new vehicle to your fleet."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="registration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Registration</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. EO15 RXT" {...field} data-testid="input-registration" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="vehicleType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-vehicle-type">
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="articulated">Articulated</SelectItem>
                              <SelectItem value="flatbed_trailer">Flatbed Trailer</SelectItem>
                              <SelectItem value="curtain_sider">Curtain Sider</SelectItem>
                              <SelectItem value="18t_truck">18T Truck</SelectItem>
                              <SelectItem value="flatbed_van">Flatbed Van</SelectItem>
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
                      name="make"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Make (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Volvo" {...field} data-testid="input-make" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="model"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Model (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. FH16" {...field} data-testid="input-model" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="capacity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Capacity (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. 26 tonne" {...field} data-testid="input-capacity" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                              <SelectItem value="available">Available</SelectItem>
                              <SelectItem value="in_use">In Use</SelectItem>
                              <SelectItem value="maintenance">Maintenance</SelectItem>
                              <SelectItem value="off_road">Off Road</SelectItem>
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
                      name="motDueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>MOT Due Date (Optional)</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-mot-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="serviceDueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Due Date (Optional)</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-service-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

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
                    <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit-vehicle">
                      {editingVehicle ? "Save Changes" : "Add Vehicle"}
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
              <div className="p-8 text-center text-muted-foreground">Loading vehicles...</div>
            ) : vehicles.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No vehicles in your fleet yet. Add your first vehicle to get started.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Registration</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Make/Model</TableHead>
                    <TableHead>MOT Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vehicles.map((vehicle) => (
                    <TableRow key={vehicle.id} data-testid={`row-vehicle-${vehicle.id}`}>
                      <TableCell className="font-medium">
                        {vehicle.registration}
                      </TableCell>
                      <TableCell>{vehicleTypeLabels[vehicle.vehicleType] || vehicle.vehicleType}</TableCell>
                      <TableCell>
                        {vehicle.make || vehicle.model ? (
                          `${vehicle.make || ""} ${vehicle.model || ""}`.trim()
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {vehicle.motDueDate ? (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span className={isDateExpiring(vehicle.motDueDate) ? "text-destructive font-medium" : ""}>
                              {formatDate(vehicle.motDueDate)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize ${statusStyles[vehicle.status || "available"]}`}>
                          {(vehicle.status || "available").replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(vehicle)}
                            data-testid={`button-edit-${vehicle.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteVehicle(vehicle)}
                            data-testid={`button-delete-${vehicle.id}`}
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

      <Dialog open={!!deleteVehicle} onOpenChange={(open) => !open && setDeleteVehicle(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Vehicle
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete vehicle "{deleteVehicle?.registration}"? 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteVehicle(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteVehicle && deleteMutation.mutate(deleteVehicle.id)}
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

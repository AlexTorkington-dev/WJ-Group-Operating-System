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
import { Users, Plus, Pencil, Trash2, AlertTriangle, Phone, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TransportDriver } from "@shared/schema";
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

const driverFormSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  licenseNumber: z.string().optional(),
  licenseType: z.string().optional(),
  licenseExpiry: z.string().optional(),
  cpcExpiry: z.string().optional(),
  tachoCardNumber: z.string().optional(),
  tachoCardExpiry: z.string().optional(),
  status: z.enum(["available", "on_journey", "off_duty", "holiday", "sick"]).default("available"),
  notes: z.string().optional(),
});

type DriverFormData = z.infer<typeof driverFormSchema>;

const statusStyles: Record<string, string> = {
  available: "bg-green-500/10 text-green-600 border-green-500/20",
  on_journey: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  off_duty: "bg-gray-500/10 text-gray-600 border-gray-500/20",
  holiday: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  sick: "bg-red-500/10 text-red-600 border-red-500/20",
};

const statusLabels: Record<string, string> = {
  available: "Available",
  on_journey: "On Journey",
  off_duty: "Off Duty",
  holiday: "Holiday",
  sick: "Sick",
};

export default function DriversPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<TransportDriver | null>(null);
  const [deleteDriver, setDeleteDriver] = useState<TransportDriver | null>(null);

  const form = useForm<DriverFormData>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      licenseNumber: "",
      licenseType: "",
      licenseExpiry: "",
      cpcExpiry: "",
      tachoCardNumber: "",
      tachoCardExpiry: "",
      status: "available",
      notes: "",
    },
  });

  const { data: drivers = [], isLoading } = useQuery<TransportDriver[]>({
    queryKey: ["/api/transport/drivers"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: DriverFormData) => {
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone || null,
        email: data.email || null,
        licenseNumber: data.licenseNumber || null,
        licenseType: data.licenseType || null,
        licenseExpiry: data.licenseExpiry ? new Date(data.licenseExpiry).toISOString() : null,
        cpcExpiry: data.cpcExpiry ? new Date(data.cpcExpiry).toISOString() : null,
        tachoCardNumber: data.tachoCardNumber || null,
        tachoCardExpiry: data.tachoCardExpiry ? new Date(data.tachoCardExpiry).toISOString() : null,
        status: data.status,
        notes: data.notes || null,
      };
      return await apiRequest("POST", "/api/transport/drivers", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/drivers"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Driver added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add driver", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<DriverFormData> }) => {
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone || null,
        email: data.email || null,
        licenseNumber: data.licenseNumber || null,
        licenseType: data.licenseType || null,
        licenseExpiry: data.licenseExpiry ? new Date(data.licenseExpiry).toISOString() : null,
        cpcExpiry: data.cpcExpiry ? new Date(data.cpcExpiry).toISOString() : null,
        tachoCardNumber: data.tachoCardNumber || null,
        tachoCardExpiry: data.tachoCardExpiry ? new Date(data.tachoCardExpiry).toISOString() : null,
        status: data.status,
        notes: data.notes || null,
      };
      return await apiRequest("PATCH", `/api/transport/drivers/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/drivers"] });
      setDialogOpen(false);
      setEditingDriver(null);
      form.reset();
      toast({ title: "Driver updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update driver", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/transport/drivers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transport/drivers"] });
      setDeleteDriver(null);
      toast({ title: "Driver deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete driver", variant: "destructive" });
    },
  });

  const handleSubmit = (data: DriverFormData) => {
    if (editingDriver) {
      updateMutation.mutate({ id: editingDriver.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (driver: TransportDriver) => {
    setEditingDriver(driver);
    form.reset({
      firstName: driver.firstName,
      lastName: driver.lastName,
      phone: driver.phone || "",
      email: driver.email || "",
      licenseNumber: driver.licenseNumber || "",
      licenseType: driver.licenseType || "",
      licenseExpiry: driver.licenseExpiry ? format(new Date(driver.licenseExpiry), "yyyy-MM-dd") : "",
      cpcExpiry: driver.cpcExpiry ? format(new Date(driver.cpcExpiry), "yyyy-MM-dd") : "",
      tachoCardNumber: driver.tachoCardNumber || "",
      tachoCardExpiry: driver.tachoCardExpiry ? format(new Date(driver.tachoCardExpiry), "yyyy-MM-dd") : "",
      status: (driver.status || "available") as any,
      notes: driver.notes || "",
    });
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingDriver(null);
    form.reset();
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return null;
    return format(new Date(date), "dd/MM/yyyy");
  };

  return (
    <div className="space-y-6" data-testid="transport-drivers-page">
      <PageHeader
        title="Drivers"
        description="Manage your transport drivers"
        icon={<Users className="h-5 w-5 text-cyan-600" />}
        testId="drivers-page-header"
        actions={
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            if (!open) handleDialogClose();
            else setDialogOpen(true);
          }}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-driver">
                <Plus className="h-4 w-4 mr-2" />
                Add Driver
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingDriver ? "Edit Driver" : "Add New Driver"}</DialogTitle>
                <DialogDescription>
                  {editingDriver ? "Update the driver details." : "Add a new driver to your team."}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John" {...field} data-testid="input-first-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Smith" {...field} data-testid="input-last-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="07xxx xxxxxx" {...field} data-testid="input-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="john@example.com" {...field} data-testid="input-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="licenseNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>License Number</FormLabel>
                          <FormControl>
                            <Input placeholder="XXXXX-XXXXX" {...field} data-testid="input-license" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="licenseType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>License Type</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. C+E, C, B" {...field} data-testid="input-license-type" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="licenseExpiry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>License Expiry</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-license-expiry" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="cpcExpiry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CPC Expiry</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-cpc-expiry" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="tachoCardNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tacho Card Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Card number" {...field} data-testid="input-tacho-number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="tachoCardExpiry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tacho Card Expiry</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-tacho-expiry" />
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
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="on_journey">On Journey</SelectItem>
                            <SelectItem value="off_duty">Off Duty</SelectItem>
                            <SelectItem value="holiday">Holiday</SelectItem>
                            <SelectItem value="sick">Sick</SelectItem>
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
                    <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit-driver">
                      {editingDriver ? "Save Changes" : "Add Driver"}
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
              <div className="p-8 text-center text-muted-foreground">Loading drivers...</div>
            ) : drivers.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No drivers added yet. Add your first driver to get started.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>License</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drivers.map((driver) => (
                    <TableRow key={driver.id} data-testid={`row-driver-${driver.id}`}>
                      <TableCell className="font-medium">
                        {driver.firstName} {driver.lastName}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {driver.phone && (
                            <div className="flex items-center gap-1 text-sm">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              {driver.phone}
                            </div>
                          )}
                          {driver.email && (
                            <div className="flex items-center gap-1 text-sm">
                              <Mail className="h-3 w-3 text-muted-foreground" />
                              {driver.email}
                            </div>
                          )}
                          {!driver.phone && !driver.email && (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {driver.licenseNumber ? (
                          <div>
                            <div className="text-sm">{driver.licenseNumber}</div>
                            {driver.licenseType && (
                              <div className="text-xs text-muted-foreground">
                                Type: {driver.licenseType}
                              </div>
                            )}
                            {driver.licenseExpiry && (
                              <div className="text-xs text-muted-foreground">
                                Expires: {formatDate(driver.licenseExpiry)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusStyles[driver.status || "available"]}>
                          {statusLabels[driver.status || "available"]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(driver)}
                            data-testid={`button-edit-${driver.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteDriver(driver)}
                            data-testid={`button-delete-${driver.id}`}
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

      <Dialog open={!!deleteDriver} onOpenChange={(open) => !open && setDeleteDriver(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Driver
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete driver "{deleteDriver?.firstName} {deleteDriver?.lastName}"? 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDriver(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteDriver && deleteMutation.mutate(deleteDriver.id)}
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

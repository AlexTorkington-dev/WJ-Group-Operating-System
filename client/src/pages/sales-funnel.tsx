import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, DollarSign, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Order, Company, Contact, Deal, InsertOrder } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertOrderSchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";

const ORDER_STAGES = [
  { value: "open_opportunity", label: "Open Opportunity" },
  { value: "landed", label: "Landed" },
  { value: "on_site", label: "On Site" },
  { value: "completed", label: "Completed" },
];

export default function SalesFunnel() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSite, setSelectedSite] = useState<string>("all");
  const { toast } = useToast();

  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: deals } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const form = useForm<InsertOrder>({
    resolver: zodResolver(insertOrderSchema),
    defaultValues: {
      orderNumber: "",
      companyId: "",
      contactId: "",
      dealId: "",
      site: "",
      value: 0,
      stage: "open_opportunity",
      arrivalDate: null,
      onsiteStage: "",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertOrder) => {
      return await apiRequest("POST", "/api/orders", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Order created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sites = Array.from(new Set(orders?.map((o) => o.site).filter(Boolean))) as string[];
  
  const filteredOrders = selectedSite === "all" 
    ? orders 
    : orders?.filter((o) => o.site === selectedSite);

  const getStageOrders = (stage: string) => {
    return filteredOrders?.filter((order) => order.stage === stage) || [];
  };

  const getCompanyName = (companyId: string | null) => {
    if (!companyId) return null;
    return companies?.find((c) => c.id === companyId)?.name;
  };

  const onSubmit = (data: InsertOrder) => {
    const submitData = {
      ...data,
      companyId: data.companyId || null,
      contactId: data.contactId || null,
      dealId: data.dealId || null,
      onsiteStage: data.onsiteStage || null,
    };
    createMutation.mutate(submitData);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="heading-sales-funnel">Sales Funnel</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track orders by site from opportunity to completion
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-order">
          <Plus className="mr-2 h-4 w-4" />
          Add Order
        </Button>
      </div>

      <Tabs value={selectedSite} onValueChange={setSelectedSite}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all-sites">All Sites</TabsTrigger>
          {sites.map((site) => (
            <TabsTrigger key={site} value={site} data-testid={`tab-${site}`}>
              {site}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedSite} className="mt-6">
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-5 w-24" />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {ORDER_STAGES.map((stage) => {
                const stageOrders = getStageOrders(stage.value);
                const stageValue = stageOrders.reduce((sum, order) => sum + order.value, 0);

                return (
                  <Card key={stage.value}>
                    <CardHeader className="space-y-1">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{stage.label}</CardTitle>
                        <Badge variant="secondary">{stageOrders.length}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        £{stageValue.toLocaleString()}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {stageOrders.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-4">
                          No orders in this stage
                        </p>
                      ) : (
                        stageOrders.map((order) => (
                          <Card key={order.id} className="hover-elevate" data-testid={`order-card-${order.id}`}>
                            <CardContent className="p-4">
                              <div className="flex items-start gap-2 mb-2">
                                <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate" data-testid={`order-number-${order.id}`}>
                                    {order.orderNumber}
                                  </p>
                                  {order.companyId && (
                                    <p className="text-xs text-muted-foreground truncate">
                                      {getCompanyName(order.companyId)}
                                    </p>
                                  )}
                                </div>
                              </div>
                              
                              <div className="space-y-1 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="text-muted-foreground">Value</span>
                                  <span className="font-medium">£{order.value.toLocaleString()}</span>
                                </div>
                                {order.arrivalDate && (
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Calendar className="h-3 w-3" />
                                    <span>{format(new Date(order.arrivalDate), "MMM d, yyyy")}</span>
                                  </div>
                                )}
                                {order.onsiteStage && order.stage === "on_site" && (
                                  <Badge variant="outline" className="text-xs">
                                    {order.onsiteStage}
                                  </Badge>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create Order</DialogTitle>
            <DialogDescription>
              Add a new order to the sales funnel
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="orderNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="ORD-2024-001" {...field} data-testid="input-order-number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="site"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Site *</FormLabel>
                      <FormControl>
                        <Input placeholder="Site A" {...field} data-testid="input-site" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Value ($) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="25000" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-value"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="stage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stage *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-stage">
                          <SelectValue placeholder="Select stage" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ORDER_STAGES.map((stage) => (
                          <SelectItem key={stage.value} value={stage.value}>
                            {stage.label}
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
                name="dealId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>From Deal (Pipeline)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-deal">
                          <SelectValue placeholder="Link to pipeline deal" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {deals?.map((deal) => (
                          <SelectItem key={deal.id} value={deal.id}>
                            {deal.title}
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
                name="companyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-company">
                          <SelectValue placeholder="Select a company" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {companies?.map((company) => (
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
                name="arrivalDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Arrival Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date"
                        {...field}
                        value={field.value ? new Date(field.value).toISOString().slice(0, 10) : ""}
                        onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
                        data-testid="input-arrival-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="onsiteStage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>On-Site Stage</FormLabel>
                    <FormControl>
                      <Input placeholder="Processing, Assembly, etc." {...field} value={field.value || ""} data-testid="input-onsite-stage" />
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
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional information..."
                        className="resize-none"
                        {...field}
                        value={field.value || ""}
                        data-testid="input-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create Order"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

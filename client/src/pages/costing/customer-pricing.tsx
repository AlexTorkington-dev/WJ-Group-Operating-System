import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader, PageSection } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Plus,
  Search,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  ArrowUpRight
} from "lucide-react";
import { Link, useSearch } from "wouter";
import type { CostingCustomerPricingWithRelations, CostingProduct, Company } from "@shared/schema";

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "0.0%";
  return `${value.toFixed(1)}%`;
}

function getStatusColor(status: string): string {
  switch (status) {
    case "hard_alert":
      return "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20";
    case "soft_alert":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20";
    default:
      return "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20";
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case "hard_alert":
      return <AlertCircle className="w-4 h-4" />;
    case "soft_alert":
      return <AlertTriangle className="w-4 h-4" />;
    default:
      return <CheckCircle className="w-4 h-4" />;
  }
}

const createPricingSchema = z.object({
  companyId: z.string().min(1, "Company is required"),
  productId: z.string().min(1, "Product is required"),
  quotedPricePence: z.number().min(1, "Quoted price must be greater than 0"),
  targetMarginPercent: z.number().min(0).max(100).default(35),
  notes: z.string().optional(),
});

type CreatePricingForm = z.infer<typeof createPricingSchema>;

export default function CustomerPricingPage() {
  const { toast } = useToast();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialCompanyId = params.get("companyId") || "";
  const initialStatus = params.get("status") || "";
  
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus === "alert" ? "alert" : "all");
  const [companyFilter, setCompanyFilter] = useState(initialCompanyId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: pricing, isLoading } = useQuery<CostingCustomerPricingWithRelations[]>({
    queryKey: ["/api/costing/customer-pricing", companyFilter],
    queryFn: async () => {
      const url = companyFilter 
        ? `/api/costing/customer-pricing?companyId=${companyFilter}` 
        : "/api/costing/customer-pricing";
      const response = await fetch(url, { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch pricing");
      return response.json();
    },
  });

  const { data: products } = useQuery<CostingProduct[]>({
    queryKey: ["/api/costing/products"],
  });

  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const form = useForm<CreatePricingForm>({
    resolver: zodResolver(createPricingSchema),
    defaultValues: {
      companyId: "",
      productId: "",
      quotedPricePence: 0,
      targetMarginPercent: 35,
      notes: "",
    },
  });

  const selectedProductId = form.watch("productId");
  const selectedProduct = products?.find(p => p.id === selectedProductId);

  const createMutation = useMutation({
    mutationFn: async (data: CreatePricingForm) => {
      const product = products?.find(p => p.id === data.productId);
      const quotedCostPence = product?.currentCostPence ?? 0;
      const quotedMarginPercent = data.quotedPricePence > 0
        ? ((data.quotedPricePence - quotedCostPence) / data.quotedPricePence) * 100
        : 0;

      const response = await fetch("/api/costing/customer-pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          quotedCostPence,
          quotedMarginPercent,
        }),
      });
      if (!response.ok) throw new Error("Failed to create pricing");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Pricing created", description: "Customer pricing has been saved" });
      setIsCreateOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/costing/customer-pricing"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create pricing", variant: "destructive" });
    },
  });

  const recalculateMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/costing/customer-pricing/${id}/recalculate`, { 
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to recalculate");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Margin recalculated" });
      queryClient.invalidateQueries({ queryKey: ["/api/costing/customer-pricing"] });
    },
  });

  const filteredPricing = pricing?.filter(p => {
    const matchesSearch = !searchTerm || 
      p.company?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.product?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "alert" && p.status !== "ok") ||
      p.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) ?? [];

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Customer Pricing"
        description="Manage customer-specific pricing and monitor margin drift"
      />

      <PageSection>
        <div className="flex flex-wrap gap-4 mb-6 items-end">
          <div className="flex-1 min-w-[200px]">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="search"
                placeholder="Search company or product..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
          </div>
          
          <div className="min-w-[150px]">
            <Label>Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger data-testid="select-status-filter">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="alert">Alerts Only</SelectItem>
                <SelectItem value="ok">OK</SelectItem>
                <SelectItem value="soft_alert">Soft Alert</SelectItem>
                <SelectItem value="hard_alert">Hard Alert</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-[200px]">
            <Label>Company</Label>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger data-testid="select-company-filter">
                <SelectValue placeholder="All companies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Companies</SelectItem>
                {companies?.map(company => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-pricing">
                <Plus className="w-4 h-4 mr-2" />
                Add Pricing
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add Customer Pricing</DialogTitle>
                <DialogDescription>
                  Create a new customer-specific price for a product
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="companyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="input-company">
                              <SelectValue placeholder="Select company" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {companies?.map(company => (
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
                    name="productId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="input-product">
                              <SelectValue placeholder="Select product" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {products?.map(product => (
                              <SelectItem key={product.id} value={product.id}>
                                {product.name} ({product.sku})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                        {selectedProduct && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Current cost: {formatCurrency(selectedProduct.currentCostPence)}
                          </p>
                        )}
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quotedPricePence"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quoted Price (£)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            data-testid="input-price"
                            {...field}
                            onChange={(e) => field.onChange(Math.round(parseFloat(e.target.value || "0") * 100))}
                            value={field.value ? (field.value / 100).toFixed(2) : ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="targetMarginPercent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Margin (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="35"
                            data-testid="input-target-margin"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value || "35"))}
                          />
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
                          <Input
                            placeholder="Optional notes..."
                            data-testid="input-notes"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-pricing">
                      {createMutation.isPending ? "Creating..." : "Create Pricing"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : filteredPricing.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <p>No customer pricing found</p>
              <p className="text-sm mt-2">Add pricing using the button above</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredPricing.map((item) => (
              <Card key={item.id} className="hover-elevate" data-testid={`pricing-${item.id}`}>
                <CardContent className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-[200px]">
                      <div className="font-medium">{item.company?.name || "Unknown Company"}</div>
                      <div className="text-sm text-muted-foreground">
                        {item.product?.name || "Unknown Product"} ({item.product?.sku})
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Quoted</div>
                        <div className="font-medium">{formatCurrency(item.quotedPricePence)}</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Current Cost</div>
                        <div className="font-medium">{formatCurrency(item.currentCostPence)}</div>
                      </div>

                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Margin</div>
                        <div className={`font-medium ${(item.currentMarginPercent ?? 0) >= 35 ? 'text-green-600' : (item.currentMarginPercent ?? 0) >= 30 ? 'text-amber-600' : 'text-red-600'}`}>
                          {formatPercent(item.currentMarginPercent)}
                        </div>
                      </div>

                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Drift</div>
                        <div className={`font-medium flex items-center gap-1 ${(item.marginDriftPercent ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {(item.marginDriftPercent ?? 0) >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {formatPercent(Math.abs(item.marginDriftPercent ?? 0))}
                        </div>
                      </div>

                      <Badge className={getStatusColor(item.status)}>
                        {getStatusIcon(item.status)}
                        <span className="ml-1">
                          {item.status === "ok" ? "OK" : item.status === "soft_alert" ? "Soft" : "Hard"}
                        </span>
                      </Badge>

                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => recalculateMutation.mutate(item.id)}
                          disabled={recalculateMutation.isPending}
                          data-testid={`button-recalc-${item.id}`}
                        >
                          <RefreshCw className={`w-4 h-4 ${recalculateMutation.isPending ? 'animate-spin' : ''}`} />
                        </Button>
                        <Link href={`/companies/${item.companyId}`}>
                          <Button size="icon" variant="ghost" data-testid={`link-company-${item.id}`}>
                            <ArrowUpRight className="w-4 h-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>

                  {item.recommendedPricePence && item.status !== "ok" && (
                    <div className="mt-3 pt-3 border-t text-sm">
                      <span className="text-muted-foreground">Recommended price to restore target margin: </span>
                      <span className="font-medium text-green-600">
                        {formatCurrency(item.recommendedPricePence)}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </PageSection>
    </div>
  );
}

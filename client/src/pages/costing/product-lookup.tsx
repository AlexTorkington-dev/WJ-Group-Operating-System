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
  Package,
  History,
  TrendingUp,
  TrendingDown,
  Layers,
  Edit2
} from "lucide-react";
import { format } from "date-fns";
import type { CostingProduct, CostingCostHistoryWithRelations } from "@shared/schema";

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "0.0%";
  return `${value.toFixed(1)}%`;
}

const createProductSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  category: z.string().default("other"),
  unitOfMeasure: z.string().default("each"),
  currentCostPence: z.number().min(0).default(0),
  targetMarginPercent: z.number().min(0).max(100).default(35),
  supplier: z.string().optional(),
});

type CreateProductForm = z.infer<typeof createProductSchema>;

const CATEGORIES = ["timber", "metal", "composite", "hardware", "labour", "transport", "other"];
const UNITS = ["each", "m2", "m3", "linear_m", "kg", "tonne", "pack", "set", "hour", "day"];

export default function ProductLookupPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const { data: products, isLoading } = useQuery<CostingProduct[]>({
    queryKey: ["/api/costing/products"],
  });

  const { data: costHistory, isLoading: historyLoading } = useQuery<CostingCostHistoryWithRelations[]>({
    queryKey: ["/api/costing/products", selectedProductId, "cost-history"],
    enabled: !!selectedProductId,
    queryFn: async () => {
      const response = await fetch(`/api/costing/products/${selectedProductId}/cost-history`, { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch cost history");
      return response.json();
    },
  });

  const form = useForm<CreateProductForm>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      sku: "",
      name: "",
      description: "",
      category: "other",
      unitOfMeasure: "each",
      currentCostPence: 0,
      targetMarginPercent: 35,
      supplier: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CreateProductForm) => {
      const response = await fetch("/api/costing/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create product");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Product created", description: "New product has been added" });
      setIsCreateOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/costing/products"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create product", variant: "destructive" });
    },
  });

  const filteredProducts = products?.filter(p => {
    const matchesSearch = !searchTerm || 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  }) ?? [];

  const selectedProduct = selectedProductId ? products?.find(p => p.id === selectedProductId) : null;

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Product Lookup"
        description="Search products and view cost history"
      />

      <PageSection>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex flex-wrap gap-4 mb-6 items-end">
              <div className="flex-1 min-w-[200px]">
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by name or SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search"
                  />
                </div>
              </div>
              
              <div className="min-w-[150px]">
                <Label>Category</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger data-testid="select-category-filter">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-product">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Product
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add Product</DialogTitle>
                    <DialogDescription>
                      Create a new product in the catalog
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="sku"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>SKU</FormLabel>
                              <FormControl>
                                <Input placeholder="SKU001" data-testid="input-sku" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Category</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="input-category">
                                    <SelectValue placeholder="Select" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {CATEGORIES.map(cat => (
                                    <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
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
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Product name" data-testid="input-name" {...field} />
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
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Input placeholder="Optional description" data-testid="input-description" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="unitOfMeasure"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Unit</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="input-unit">
                                    <SelectValue placeholder="Select" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {UNITS.map(unit => (
                                    <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="currentCostPence"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cost (£)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  data-testid="input-cost"
                                  {...field}
                                  onChange={(e) => field.onChange(Math.round(parseFloat(e.target.value || "0") * 100))}
                                  value={field.value ? (field.value / 100).toFixed(2) : ""}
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
                          name="supplier"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Supplier</FormLabel>
                              <FormControl>
                                <Input placeholder="Optional" data-testid="input-supplier" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-product">
                          {createMutation.isPending ? "Creating..." : "Create Product"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[...Array(10)].map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No products found</p>
                  <p className="text-sm mt-2">Add products using the button above or upload via CSV</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {filteredProducts.map((product) => (
                  <Card 
                    key={product.id} 
                    className={`hover-elevate cursor-pointer ${selectedProductId === product.id ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => setSelectedProductId(product.id)}
                    data-testid={`product-${product.id}`}
                  >
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="p-2 rounded-lg bg-muted">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-medium">{product.name}</div>
                            <div className="text-sm text-muted-foreground">{product.sku}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6">
                          <Badge variant="outline" className="capitalize">
                            {product.category}
                          </Badge>
                          
                          <div className="text-right">
                            <div className="font-medium">{formatCurrency(product.currentCostPence)}</div>
                            <div className="text-xs text-muted-foreground">per {product.unitOfMeasure}</div>
                          </div>

                          <div className="text-right">
                            <div className="text-sm text-muted-foreground">Target</div>
                            <div className="font-medium">{formatPercent(product.targetMarginPercent)}</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            {selectedProduct ? (
              <Card className="sticky top-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    {selectedProduct.name}
                  </CardTitle>
                  <CardDescription>{selectedProduct.sku}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Current Cost</div>
                      <div className="text-lg font-semibold">{formatCurrency(selectedProduct.currentCostPence)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Target Margin</div>
                      <div className="text-lg font-semibold">{formatPercent(selectedProduct.targetMarginPercent)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Category</div>
                      <div className="font-medium capitalize">{selectedProduct.category}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Unit</div>
                      <div className="font-medium">{selectedProduct.unitOfMeasure}</div>
                    </div>
                  </div>

                  {selectedProduct.supplier && (
                    <div>
                      <div className="text-sm text-muted-foreground">Supplier</div>
                      <div className="font-medium">{selectedProduct.supplier}</div>
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <div className="flex items-center gap-2 mb-3">
                      <History className="w-4 h-4" />
                      <span className="font-medium">Cost History</span>
                    </div>
                    
                    {historyLoading ? (
                      <div className="space-y-2">
                        {[...Array(3)].map((_, i) => (
                          <Skeleton key={i} className="h-12" />
                        ))}
                      </div>
                    ) : !costHistory || costHistory.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No cost history available</p>
                    ) : (
                      <div className="space-y-2 max-h-[300px] overflow-y-auto">
                        {costHistory.map((history, index) => (
                          <div 
                            key={history.id}
                            className="p-2 rounded-lg border text-sm"
                            data-testid={`history-${history.id}`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-medium">{formatCurrency(history.totalCostPence)}</span>
                              <span className="text-muted-foreground">
                                {history.dateEffective ? format(new Date(history.dateEffective), "dd MMM yyyy") : "N/A"}
                              </span>
                            </div>
                            {history.changePercent !== null && history.changePercent !== undefined && index < costHistory.length - 1 && (
                              <div className={`flex items-center gap-1 text-xs ${history.changePercent >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {history.changePercent >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                {formatPercent(Math.abs(history.changePercent))} change
                              </div>
                            )}
                            {history.changeReason && (
                              <div className="text-xs text-muted-foreground mt-1">{history.changeReason}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select a product to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </PageSection>
    </div>
  );
}

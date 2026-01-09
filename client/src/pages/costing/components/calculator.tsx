import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Blocks, Calculator, Plus, Minus, Save, FileUp, Trash2, ChevronDown, ChevronUp, Upload, Loader2, CheckCircle2, AlertCircle, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { 
  ComponentTimberProduct, 
  ComponentNailPlate, 
  ComponentMachine, 
  ComponentTimberLength,
  Company,
  Contact
} from "@shared/schema";

const PRESS_HOURLY_RATE_PENCE = 1500;
const MACHINE_COST_PER_MINUTE_PENCE = 30;

const timberItemSchema = z.object({
  itemType: z.string(),
  itemNumber: z.number().default(1),
  timberProductId: z.string().optional(),
  lengthMm: z.number().min(0).default(0),
  quantity: z.number().min(1).default(1),
});

const nailPlateSchema = z.object({
  plateNumber: z.number(),
  nailPlateId: z.string().optional(),
  quantity: z.number().min(0).default(0),
});

const machineOpSchema = z.object({
  machineId: z.string(),
  machineName: z.string(),
  isInUse: z.boolean().default(false),
  partsCount: z.number().min(0).default(0),
  timePerOperationSeconds: z.number().default(0),
});

const costingFormSchema = z.object({
  name: z.string().min(1, "Costing name is required"),
  projectReference: z.string().optional(),
  companyId: z.string().optional(),
  contactId: z.string().optional(),
  batchQuantity: z.number().min(1).default(100),
  pressOutputPerHour: z.number().min(1).default(15),
  pressMenCount: z.number().min(1).default(1),
  targetGrossMargin: z.number().min(0).max(100).default(30),
  deliveryCostPence: z.number().min(0).default(0),
  timberItems: z.array(timberItemSchema),
  nailPlates: z.array(nailPlateSchema),
  machineOps: z.array(machineOpSchema),
});

type CostingFormData = z.infer<typeof costingFormSchema>;

interface ExtractedTimberComponent {
  itemType: 'top_spar' | 'bottom_spar' | 'brace' | 'noggin';
  itemNumber: number;
  lengthMm: number;
  quantity: number;
  dimensionWidth: number | null;
  dimensionHeight: number | null;
  dimensionText: string;
  matchedProductId: string | null;
  confidence: number;
  selected?: boolean;
}

interface ExtractionResult {
  success: boolean;
  method: 'dxf' | 'image_vision' | 'unsupported' | 'error';
  components: ExtractedTimberComponent[];
  rawData?: any;
  error?: string;
}

function formatCurrency(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

function formatCurrencyPerUnit(pence: number): string {
  return `£${(pence / 100).toFixed(4)}`;
}

function getNextTimberLength(lengthMm: number, timberLengths: ComponentTimberLength[]): number {
  if (!lengthMm || lengthMm === 0) return 0;
  const sortedLengths = [...timberLengths].sort((a, b) => a.lengthMm - b.lengthMm);
  for (const tl of sortedLengths) {
    if (tl.lengthMm >= lengthMm) {
      return tl.lengthMm;
    }
  }
  return sortedLengths.length > 0 ? sortedLengths[sortedLengths.length - 1].lengthMm : lengthMm;
}

export default function ComponentsCalculator() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const [nogginsExpanded, setNogginsExpanded] = useState(true);
  const [nogginCount, setNogginCount] = useState(3);
  
  const [extractionDialogOpen, setExtractionDialogOpen] = useState(false);
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null);
  const [selectedComponents, setSelectedComponents] = useState<Set<number>>(new Set());
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Data queries wait for authentication to avoid 401 errors on initial load
  const { data: timberProducts = [], isLoading: loadingTimber } = useQuery<ComponentTimberProduct[]>({
    queryKey: ["/api/components/timber-products"],
    enabled: isAuthenticated,
  });

  const { data: nailPlates = [], isLoading: loadingPlates } = useQuery<ComponentNailPlate[]>({
    queryKey: ["/api/components/nail-plates"],
    enabled: isAuthenticated,
  });

  const { data: machines = [], isLoading: loadingMachines } = useQuery<ComponentMachine[]>({
    queryKey: ["/api/components/machines"],
    enabled: isAuthenticated,
  });

  const { data: timberLengths = [], isLoading: loadingLengths } = useQuery<ComponentTimberLength[]>({
    queryKey: ["/api/components/timber-lengths"],
    enabled: isAuthenticated,
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
    enabled: isAuthenticated,
  });

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
    enabled: isAuthenticated,
  });

  const defaultTimberItems = [
    { itemType: "top_spar", itemNumber: 1, timberProductId: "", lengthMm: 0, quantity: 1 },
    { itemType: "bottom_spar", itemNumber: 1, timberProductId: "", lengthMm: 0, quantity: 1 },
    { itemType: "brace", itemNumber: 1, timberProductId: "", lengthMm: 0, quantity: 1 },
    { itemType: "brace", itemNumber: 2, timberProductId: "", lengthMm: 0, quantity: 1 },
    { itemType: "noggin", itemNumber: 1, timberProductId: "", lengthMm: 0, quantity: 1 },
    { itemType: "noggin", itemNumber: 2, timberProductId: "", lengthMm: 0, quantity: 1 },
    { itemType: "noggin", itemNumber: 3, timberProductId: "", lengthMm: 0, quantity: 1 },
  ];

  const defaultNailPlates = Array.from({ length: 9 }, (_, i) => ({
    plateNumber: i + 1,
    nailPlateId: "",
    quantity: 0,
  }));

  const form = useForm<CostingFormData>({
    resolver: zodResolver(costingFormSchema),
    defaultValues: {
      name: "",
      projectReference: "",
      companyId: "",
      contactId: "",
      batchQuantity: 100,
      pressOutputPerHour: 15,
      pressMenCount: 1,
      targetGrossMargin: 30,
      deliveryCostPence: 0,
      timberItems: defaultTimberItems,
      nailPlates: defaultNailPlates,
      machineOps: [],
    },
  });

  const { fields: timberItemFields, replace: replaceTimberItems } = useFieldArray({
    control: form.control,
    name: "timberItems",
  });

  const { fields: nailPlateFields } = useFieldArray({
    control: form.control,
    name: "nailPlates",
  });

  const { fields: machineOpFields, replace: replaceMachineOps } = useFieldArray({
    control: form.control,
    name: "machineOps",
  });

  useEffect(() => {
    if (machines.length > 0 && machineOpFields.length === 0) {
      const sortedMachines = [...machines].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      const defaultMachineOps = sortedMachines.map((m) => ({
        machineId: m.id,
        machineName: m.name,
        isInUse: false,
        partsCount: 0,
        timePerOperationSeconds: m.operationTimeSeconds,
      }));
      replaceMachineOps(defaultMachineOps);
    }
  }, [machines, machineOpFields.length, replaceMachineOps]);

  const watchedValues = form.watch();
  
  const calculations = useMemo(() => {
    const batchQty = watchedValues.batchQuantity || 100;
    
    let totalTimberCostPence = 0;
    const timberCalcs = (watchedValues.timberItems || []).map((item) => {
      const product = timberProducts.find((p) => p.id === item.timberProductId);
      const costedLengthMm = getNextTimberLength(item.lengthMm, timberLengths);
      const costedLengthM = costedLengthMm / 1000;
      const pricePerMetre = product ? product.costPricePence : 0;
      const unitCost = Math.round(pricePerMetre * costedLengthM);
      const lineCost = unitCost * (item.quantity || 1) * batchQty;
      totalTimberCostPence += lineCost;
      return {
        ...item,
        costedLengthMm,
        unitCostPence: unitCost,
        lineCostPence: lineCost,
        product,
      };
    });

    let totalNailPlateCostPence = 0;
    const plateCalcs = (watchedValues.nailPlates || []).map((plate) => {
      const plateProduct = nailPlates.find((p) => p.id === plate.nailPlateId);
      const pricePerPlate = plateProduct ? plateProduct.costPricePence / 100 : 0;
      const unitCost = Math.round(pricePerPlate * 2);
      const lineCost = unitCost * (plate.quantity || 0) * batchQty;
      totalNailPlateCostPence += lineCost;
      return {
        ...plate,
        unitCostPence: unitCost,
        lineCostPence: lineCost,
        plateProduct,
      };
    });

    let totalMachineTimeSeconds = 0;
    const machineCalcs = (watchedValues.machineOps || []).map((op) => {
      const machine = machines.find((m) => m.id === op.machineId);
      const timePerOp = machine?.operationTimeSeconds || op.timePerOperationSeconds || 0;
      const totalTime = op.isInUse ? timePerOp * (op.partsCount || 0) : 0;
      const costPence = Math.round((totalTime / 60) * MACHINE_COST_PER_MINUTE_PENCE);
      if (op.isInUse) {
        totalMachineTimeSeconds += totalTime;
      }
      return {
        ...op,
        timePerOperationSeconds: timePerOp,
        totalTimeSeconds: totalTime,
        costPence,
        machine,
      };
    });

    const totalMachineShopCostPence = Math.round((totalMachineTimeSeconds / 60) * MACHINE_COST_PER_MINUTE_PENCE);

    const pressingHours = batchQty / (watchedValues.pressOutputPerHour || 15);
    const pressingCostPence = Math.round(pressingHours * (watchedValues.pressMenCount || 1) * PRESS_HOURLY_RATE_PENCE);

    const materialCostPence = totalTimberCostPence + totalNailPlateCostPence;
    const totalManufacturedCostPence = materialCostPence + totalMachineShopCostPence + pressingCostPence + (watchedValues.deliveryCostPence || 0);

    const costPerUnitPence = batchQty > 0 ? totalManufacturedCostPence / batchQty : 0;
    const marginDecimal = (watchedValues.targetGrossMargin || 30) / 100;
    const sellPricePerUnitPence = marginDecimal < 1 ? costPerUnitPence / (1 - marginDecimal) : costPerUnitPence * 2;

    return {
      timberCalcs,
      plateCalcs,
      machineCalcs,
      totalTimberCostPence,
      totalNailPlateCostPence,
      totalMachineTimeSeconds,
      totalMachineShopCostPence,
      pressingCostPence,
      materialCostPence,
      totalManufacturedCostPence,
      costPerUnitPence,
      sellPricePerUnitPence,
      batchQty,
    };
  }, [watchedValues, timberProducts, nailPlates, machines, timberLengths]);

  const saveMutation = useMutation({
    mutationFn: async (data: CostingFormData) => {
      const payload = {
        name: data.name,
        projectReference: data.projectReference || null,
        companyId: data.companyId || null,
        contactId: data.contactId || null,
        batchQuantity: data.batchQuantity,
        pressOutputPerHour: data.pressOutputPerHour,
        pressMenCount: data.pressMenCount,
        targetGrossMargin: data.targetGrossMargin / 100,
        deliveryCostPence: data.deliveryCostPence,
        materialCostPence: calculations.materialCostPence,
        machineShopCostPence: calculations.totalMachineShopCostPence,
        pressingCostPence: calculations.pressingCostPence,
        totalManufacturedCostPence: calculations.totalManufacturedCostPence,
        sellPricePence: Math.round(calculations.sellPricePerUnitPence * data.batchQuantity),
        totalMachineTimeSeconds: calculations.totalMachineTimeSeconds,
        status: "draft",
        timberItems: calculations.timberCalcs.map((tc, idx) => ({
          itemType: tc.itemType,
          itemNumber: tc.itemNumber,
          timberProductId: tc.timberProductId || null,
          lengthMm: tc.lengthMm,
          costedLengthMm: tc.costedLengthMm,
          quantity: tc.quantity,
          unitCostPence: tc.unitCostPence,
          totalCostPence: tc.lineCostPence,
          timberDimension: tc.product ? `${tc.product.actualWidth} x ${tc.product.actualHeight}` : null,
          sortOrder: idx,
        })),
        nailPlates: calculations.plateCalcs.filter(pc => pc.quantity > 0).map((pc, idx) => ({
          plateNumber: pc.plateNumber,
          nailPlateId: pc.nailPlateId || null,
          quantity: pc.quantity,
          plateSize: pc.plateProduct?.plateSize || null,
          unitCostPence: pc.unitCostPence,
          totalCostPence: pc.lineCostPence,
          sortOrder: idx,
        })),
        machineOps: calculations.machineCalcs.filter(mc => mc.isInUse).map((mc, idx) => ({
          machineId: mc.machineId,
          machineName: mc.machineName,
          isInUse: mc.isInUse,
          partsCount: mc.partsCount,
          timePerOperationSeconds: mc.timePerOperationSeconds,
          totalTimeSeconds: mc.totalTimeSeconds,
          costPence: mc.costPence,
          sortOrder: idx,
        })),
      };
      
      const response = await apiRequest("POST", "/api/components/costings", payload);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Costing saved", description: "Your truss costing has been saved successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/components/costings"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: CostingFormData) => {
    saveMutation.mutate(data);
  };

  const addNoggin = () => {
    if (nogginCount < 7) {
      const newNogginCount = nogginCount + 1;
      setNogginCount(newNogginCount);
      const currentItems = form.getValues("timberItems");
      const nogginItems = currentItems.filter((i) => i.itemType === "noggin");
      if (nogginItems.length < newNogginCount) {
        replaceTimberItems([
          ...currentItems,
          { itemType: "noggin", itemNumber: newNogginCount, timberProductId: "", lengthMm: 0, quantity: 1 },
        ]);
      }
    }
  };

  const removeNoggin = () => {
    if (nogginCount > 1) {
      const newNogginCount = nogginCount - 1;
      setNogginCount(newNogginCount);
      const currentItems = form.getValues("timberItems");
      const nonNogginItems = currentItems.filter((i) => i.itemType !== "noggin");
      const nogginItems = currentItems.filter((i) => i.itemType === "noggin").slice(0, newNogginCount);
      replaceTimberItems([...nonNogginItems, ...nogginItems]);
    }
  };

  const handleDrawingUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.toLowerCase().split('.').pop();
    const validExtensions = ['dxf', 'dwg', 'png', 'jpg', 'jpeg', 'webp'];
    if (!validExtensions.includes(ext || '')) {
      toast({
        title: "Invalid file type",
        description: "Please upload a DXF file or an image (PNG, JPEG) of your drawing.",
        variant: "destructive",
      });
      return;
    }

    setIsExtracting(true);
    setExtractionResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/components/drawings/extract', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to extract timber from drawing');
      }

      const result: ExtractionResult = await response.json();
      
      if (result.success && result.components.length > 0) {
        setExtractionResult(result);
        setSelectedComponents(new Set(result.components.map((_, i) => i)));
        setExtractionDialogOpen(true);
      } else if (result.error) {
        toast({
          title: "Extraction failed",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "No components found",
          description: "No timber components could be extracted from this drawing. You may need to enter them manually.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to extract timber from drawing",
        variant: "destructive",
      });
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const toggleComponentSelection = (index: number) => {
    const newSelection = new Set(selectedComponents);
    if (newSelection.has(index)) {
      newSelection.delete(index);
    } else {
      newSelection.add(index);
    }
    setSelectedComponents(newSelection);
  };

  const applyExtractedComponents = () => {
    if (!extractionResult) return;

    const selectedComps = extractionResult.components.filter((_, i) => selectedComponents.has(i));
    
    const itemCounts = { top_spar: 0, bottom_spar: 0, brace: 0, noggin: 0 };
    const newTimberItems = selectedComps.map((comp) => {
      itemCounts[comp.itemType]++;
      return {
        itemType: comp.itemType,
        itemNumber: itemCounts[comp.itemType],
        timberProductId: comp.matchedProductId || "",
        lengthMm: comp.lengthMm,
        quantity: comp.quantity,
      };
    });

    if (newTimberItems.length > 0) {
      replaceTimberItems(newTimberItems);
      
      const newNogginCount = itemCounts.noggin || 1;
      setNogginCount(Math.max(1, Math.min(7, newNogginCount)));
      
      toast({
        title: "Components applied",
        description: `${newTimberItems.length} timber component(s) have been added to the calculator.`,
      });
    }

    setExtractionDialogOpen(false);
    setExtractionResult(null);
    setSelectedComponents(new Set());
  };

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 0.8) {
      return <Badge variant="default" className="bg-green-600">High</Badge>;
    } else if (confidence >= 0.5) {
      return <Badge variant="secondary">Medium</Badge>;
    } else {
      return <Badge variant="outline">Low</Badge>;
    }
  };

  const getItemTypeLabel = (itemType: string) => {
    switch (itemType) {
      case 'top_spar': return 'Top Spar';
      case 'bottom_spar': return 'Bottom Spar';
      case 'brace': return 'Brace';
      case 'noggin': return 'Noggin';
      default: return itemType;
    }
  };

  const isLoading = loadingTimber || loadingPlates || loadingMachines || loadingLengths;

  const sparItems = timberItemFields.filter((f) => f.itemType === "top_spar" || f.itemType === "bottom_spar");
  const braceItems = timberItemFields.filter((f) => f.itemType === "brace");
  const nogginItems = timberItemFields.filter((f) => f.itemType === "noggin");

  const getItemIndex = (itemType: string, itemNumber: number) => {
    return timberItemFields.findIndex((f) => f.itemType === itemType && f.itemNumber === itemNumber);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div 
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: "hsl(221 83% 53% / 0.2)" }}
        >
          <Blocks className="h-5 w-5" style={{ color: "hsl(221 83% 53%)" }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">
            Truss Costing Calculator
          </h1>
          <p className="text-muted-foreground">
            Calculate costs and pricing for WJ Components truss manufacturing
          </p>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <p className="text-muted-foreground">Loading calculator data...</p>
          </CardContent>
        </Card>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Costing Details
                </CardTitle>
                <CardDescription>Enter the basic information for this costing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Costing Name *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Fink Truss 6m" 
                            data-testid="input-costing-name"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="projectReference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Reference</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., WJ-2024-001" 
                            data-testid="input-project-reference"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="companyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company (Optional)</FormLabel>
                        <Select 
                          onValueChange={(value) => field.onChange(value === "__none__" ? undefined : value)} 
                          value={field.value || "__none__"}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-company">
                              <SelectValue placeholder="Select company" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="__none__">None</SelectItem>
                            {companies.map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contactId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact (Optional)</FormLabel>
                        <Select 
                          onValueChange={(value) => field.onChange(value === "__none__" ? undefined : value)} 
                          value={field.value || "__none__"}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-contact">
                              <SelectValue placeholder="Select contact" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="__none__">None</SelectItem>
                            {contacts.map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="batchQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Batch Quantity</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min={1}
                            data-testid="input-batch-quantity"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 100)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Upload className="h-5 w-5" />
                      Extract from Drawing
                    </CardTitle>
                    <CardDescription>
                      Upload a truss drawing to automatically extract timber components
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".dxf,.dwg,.png,.jpg,.jpeg,.webp,image/*"
                      onChange={handleDrawingUpload}
                      className="hidden"
                      data-testid="input-drawing-file"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isExtracting}
                      data-testid="button-upload-drawing"
                    >
                      {isExtracting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Extracting...
                        </>
                      ) : (
                        <>
                          <FileUp className="h-4 w-4 mr-2" />
                          Upload Drawing
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground space-y-2">
                  <p>Supported formats: <span className="font-medium">DXF</span> (direct parsing), <span className="font-medium">PNG/JPEG images</span> (AI-powered extraction)</p>
                  <p className="text-xs">DWG files need to be exported as DXF from your CAD software. For PDFs, export as an image first.</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Timber Required</CardTitle>
                <CardDescription>Enter timber dimensions and lengths for spars, braces, and noggins</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-3">Spars</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[120px]">Item</TableHead>
                        <TableHead>Timber Dimension</TableHead>
                        <TableHead className="w-[120px]">Length (mm)</TableHead>
                        <TableHead className="w-[120px]">Costed Length</TableHead>
                        <TableHead className="w-[100px] text-right">Unit Cost</TableHead>
                        <TableHead className="w-[120px] text-right">Line Cost</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sparItems.map((item) => {
                        const idx = getItemIndex(item.itemType, item.itemNumber);
                        const calc = calculations.timberCalcs[idx];
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              {item.itemType === "top_spar" ? "Top Spar" : "Bottom Spar"}
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`timberItems.${idx}.timberProductId`}
                                render={({ field }) => (
                                  <Select onValueChange={field.onChange} value={field.value || ""}>
                                    <SelectTrigger data-testid={`select-timber-${item.itemType}`}>
                                      <SelectValue placeholder="Select timber" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {timberProducts.map((tp) => (
                                        <SelectItem key={tp.id} value={tp.id}>
                                          {tp.actualWidth}x{tp.actualHeight}mm - {tp.description}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`timberItems.${idx}.lengthMm`}
                                render={({ field }) => (
                                  <Input
                                    type="number"
                                    min={0}
                                    className="w-full"
                                    data-testid={`input-length-${item.itemType}`}
                                    {...field}
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  />
                                )}
                              />
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {calc?.costedLengthMm || 0} mm
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(calc?.unitCostPence || 0)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(calc?.lineCostPence || 0)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Braces</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[120px]">Item</TableHead>
                        <TableHead>Timber Dimension</TableHead>
                        <TableHead className="w-[120px]">Length (mm)</TableHead>
                        <TableHead className="w-[120px]">Costed Length</TableHead>
                        <TableHead className="w-[100px] text-right">Unit Cost</TableHead>
                        <TableHead className="w-[120px] text-right">Line Cost</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {braceItems.map((item) => {
                        const idx = getItemIndex(item.itemType, item.itemNumber);
                        const calc = calculations.timberCalcs[idx];
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">Brace {item.itemNumber}</TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`timberItems.${idx}.timberProductId`}
                                render={({ field }) => (
                                  <Select onValueChange={field.onChange} value={field.value || ""}>
                                    <SelectTrigger data-testid={`select-timber-brace-${item.itemNumber}`}>
                                      <SelectValue placeholder="Select timber" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {timberProducts.map((tp) => (
                                        <SelectItem key={tp.id} value={tp.id}>
                                          {tp.actualWidth}x{tp.actualHeight}mm - {tp.description}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </TableCell>
                            <TableCell>
                              <FormField
                                control={form.control}
                                name={`timberItems.${idx}.lengthMm`}
                                render={({ field }) => (
                                  <Input
                                    type="number"
                                    min={0}
                                    className="w-full"
                                    data-testid={`input-length-brace-${item.itemNumber}`}
                                    {...field}
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  />
                                )}
                              />
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {calc?.costedLengthMm || 0} mm
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(calc?.unitCostPence || 0)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(calc?.lineCostPence || 0)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                <Collapsible open={nogginsExpanded} onOpenChange={setNogginsExpanded}>
                  <div className="flex items-center justify-between mb-3">
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="sm" className="gap-2" data-testid="button-toggle-noggins">
                        {nogginsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        <span className="font-medium">Noggins ({nogginCount})</span>
                      </Button>
                    </CollapsibleTrigger>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={removeNoggin}
                        disabled={nogginCount <= 1}
                        data-testid="button-remove-noggin"
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={addNoggin}
                        disabled={nogginCount >= 7}
                        data-testid="button-add-noggin"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CollapsibleContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[120px]">Item</TableHead>
                          <TableHead>Timber Dimension</TableHead>
                          <TableHead className="w-[120px]">Length (mm)</TableHead>
                          <TableHead className="w-[120px]">Costed Length</TableHead>
                          <TableHead className="w-[100px] text-right">Unit Cost</TableHead>
                          <TableHead className="w-[120px] text-right">Line Cost</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {nogginItems.slice(0, nogginCount).map((item) => {
                          const idx = getItemIndex(item.itemType, item.itemNumber);
                          const calc = calculations.timberCalcs[idx];
                          return (
                            <TableRow key={item.id}>
                              <TableCell className="font-medium">Noggin {item.itemNumber}</TableCell>
                              <TableCell>
                                <FormField
                                  control={form.control}
                                  name={`timberItems.${idx}.timberProductId`}
                                  render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value || ""}>
                                      <SelectTrigger data-testid={`select-timber-noggin-${item.itemNumber}`}>
                                        <SelectValue placeholder="Select timber" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {timberProducts.map((tp) => (
                                          <SelectItem key={tp.id} value={tp.id}>
                                            {tp.actualWidth}x{tp.actualHeight}mm - {tp.description}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <FormField
                                  control={form.control}
                                  name={`timberItems.${idx}.lengthMm`}
                                  render={({ field }) => (
                                    <Input
                                      type="number"
                                      min={0}
                                      className="w-full"
                                      data-testid={`input-length-noggin-${item.itemNumber}`}
                                      {...field}
                                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                    />
                                  )}
                                />
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {calc?.costedLengthMm || 0} mm
                              </TableCell>
                              <TableCell className="text-right">
                                {formatCurrency(calc?.unitCostPence || 0)}
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                {formatCurrency(calc?.lineCostPence || 0)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </CollapsibleContent>
                </Collapsible>

                <div className="flex justify-end border-t pt-4">
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total Timber Cost</p>
                    <p className="text-xl font-bold" data-testid="text-total-timber-cost">
                      {formatCurrency(calculations.totalTimberCostPence)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Nail Plates</CardTitle>
                <CardDescription>Select nail plate sizes and quantities for each position (double-sided)</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">Position</TableHead>
                      <TableHead>Plate Size</TableHead>
                      <TableHead className="w-[100px]">Quantity</TableHead>
                      <TableHead className="w-[120px] text-right">Unit Cost (×2)</TableHead>
                      <TableHead className="w-[120px] text-right">Line Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {nailPlateFields.map((plate, index) => {
                      const calc = calculations.plateCalcs[index];
                      return (
                        <TableRow key={plate.id}>
                          <TableCell className="font-medium">Plate {plate.plateNumber}</TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`nailPlates.${index}.nailPlateId`}
                              render={({ field }) => (
                                <Select 
                                  onValueChange={(value) => field.onChange(value === "__none__" ? undefined : value)} 
                                  value={field.value || "__none__"}
                                >
                                  <SelectTrigger data-testid={`select-plate-${plate.plateNumber}`}>
                                    <SelectValue placeholder="Select plate size" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="__none__">None</SelectItem>
                                    {nailPlates.map((np) => (
                                      <SelectItem key={np.id} value={np.id}>
                                        {np.plateSize} - {np.description}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`nailPlates.${index}.quantity`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  className="w-full"
                                  data-testid={`input-plate-qty-${plate.plateNumber}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(calc?.unitCostPence || 0)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calc?.lineCostPence || 0)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={4} className="text-right font-medium">
                        Total Nail Plate Cost
                      </TableCell>
                      <TableCell className="text-right font-bold" data-testid="text-total-plate-cost">
                        {formatCurrency(calculations.totalNailPlateCostPence)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Machine Processing</CardTitle>
                <CardDescription>Select which machines are used and enter parts count per operation</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">In Use</TableHead>
                      <TableHead>Machine</TableHead>
                      <TableHead className="w-[120px]">Parts Count</TableHead>
                      <TableHead className="w-[120px] text-right">Time/Op (sec)</TableHead>
                      <TableHead className="w-[120px] text-right">Total Time</TableHead>
                      <TableHead className="w-[120px] text-right">Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {machineOpFields.map((op, index) => {
                      const calc = calculations.machineCalcs[index];
                      return (
                        <TableRow key={op.id}>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`machineOps.${index}.isInUse`}
                              render={({ field }) => (
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                  data-testid={`switch-machine-${op.machineName.replace(/\s+/g, "-").toLowerCase()}`}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{op.machineName}</TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`machineOps.${index}.partsCount`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  className="w-full"
                                  disabled={!form.watch(`machineOps.${index}.isInUse`)}
                                  data-testid={`input-parts-${op.machineName.replace(/\s+/g, "-").toLowerCase()}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {calc?.timePerOperationSeconds || 0}s
                          </TableCell>
                          <TableCell className="text-right">
                            {calc?.isInUse ? `${Math.round((calc?.totalTimeSeconds || 0) / 60 * 10) / 10} min` : "-"}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {calc?.isInUse ? formatCurrency(calc?.costPence || 0) : "-"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={4} className="text-right font-medium">
                        Total Machine Shop Cost
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {Math.round(calculations.totalMachineTimeSeconds / 60 * 10) / 10} min
                      </TableCell>
                      <TableCell className="text-right font-bold" data-testid="text-total-machine-cost">
                        {formatCurrency(calculations.totalMachineShopCostPence)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Press Labour</CardTitle>
                <CardDescription>Configure pressing operation parameters</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <FormField
                    control={form.control}
                    name="batchQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Batch Quantity</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            data-testid="input-batch-qty-press"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 100)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="pressOutputPerHour"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Press Output/Hour</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            data-testid="input-press-output"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 15)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="pressMenCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Press Men</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            data-testid="input-press-men"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex flex-col justify-end">
                    <Label className="text-muted-foreground mb-2">Pressing Cost</Label>
                    <p className="text-xl font-bold" data-testid="text-pressing-cost">
                      {formatCurrency(calculations.pressingCostPence)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Cost Summary</CardTitle>
                <CardDescription>Total costs and pricing calculation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h4 className="font-medium text-muted-foreground">Cost Breakdown (Batch of {calculations.batchQty})</h4>
                    <Table>
                      <TableBody>
                        <TableRow>
                          <TableCell>Material Cost (Timber + Plates)</TableCell>
                          <TableCell className="text-right font-medium" data-testid="text-material-cost">
                            {formatCurrency(calculations.materialCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Machine Shop Cost</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calculations.totalMachineShopCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Pressing Cost</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calculations.pressingCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              Delivery Cost
                              <FormField
                                control={form.control}
                                name="deliveryCostPence"
                                render={({ field }) => (
                                  <Input
                                    type="number"
                                    min={0}
                                    className="w-24 h-8"
                                    placeholder="£0.00"
                                    data-testid="input-delivery-cost"
                                    value={field.value / 100}
                                    onChange={(e) => field.onChange(Math.round((parseFloat(e.target.value) || 0) * 100))}
                                  />
                                )}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(watchedValues.deliveryCostPence || 0)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell className="font-bold">Total Manufactured Cost</TableCell>
                          <TableCell className="text-right font-bold text-lg" data-testid="text-total-manufactured-cost">
                            {formatCurrency(calculations.totalManufacturedCostPence)}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium text-muted-foreground">Pricing</h4>
                    <div className="space-y-4 p-4 rounded-lg bg-muted/50">
                      <div className="flex justify-between items-center">
                        <span>Cost Per Unit</span>
                        <span className="font-medium" data-testid="text-cost-per-unit">
                          {formatCurrencyPerUnit(calculations.costPerUnitPence)}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between gap-4">
                        <Label htmlFor="margin">Target Gross Margin</Label>
                        <div className="flex items-center gap-2">
                          <FormField
                            control={form.control}
                            name="targetGrossMargin"
                            render={({ field }) => (
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                className="w-20 h-8"
                                data-testid="input-target-margin"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 30)}
                              />
                            )}
                          />
                          <span>%</span>
                        </div>
                      </div>

                      <div className="border-t pt-4 mt-4">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">Sell Price Per Unit</span>
                          <span className="text-2xl font-bold text-primary" data-testid="text-sell-price-per-unit">
                            {formatCurrencyPerUnit(calculations.sellPricePerUnitPence)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-sm text-muted-foreground">Sell Price (Batch of {calculations.batchQty})</span>
                          <span className="font-medium" data-testid="text-sell-price-batch">
                            {formatCurrency(Math.round(calculations.sellPricePerUnitPence * calculations.batchQty))}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-4 sticky bottom-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/costing/components")}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saveMutation.isPending}
                data-testid="button-save-costing"
              >
                <Save className="h-4 w-4 mr-2" />
                {saveMutation.isPending ? "Saving..." : "Save Costing"}
              </Button>
            </div>
          </form>
        </Form>
      )}

      <Dialog open={extractionDialogOpen} onOpenChange={setExtractionDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Timber Components Extracted
            </DialogTitle>
            <DialogDescription>
              {extractionResult?.method === 'image_vision' 
                ? 'AI has analyzed the drawing image and identified the following timber components. Review and select the ones you want to add.'
                : 'The following timber components were extracted from the DXF drawing. Review and select the ones you want to add.'}
            </DialogDescription>
          </DialogHeader>

          {extractionResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {selectedComponents.size} of {extractionResult.components.length} components selected
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedComponents(new Set(extractionResult.components.map((_, i) => i)))}
                    data-testid="button-select-all"
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedComponents(new Set())}
                    data-testid="button-deselect-all"
                  >
                    Deselect All
                  </Button>
                </div>
              </div>

              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">Select</TableHead>
                      <TableHead>Component</TableHead>
                      <TableHead>Dimension</TableHead>
                      <TableHead className="text-right">Length (mm)</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Matched Product</TableHead>
                      <TableHead className="text-center">Confidence</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {extractionResult.components.map((comp, idx) => {
                      const matchedProduct = comp.matchedProductId 
                        ? timberProducts.find(p => p.id === comp.matchedProductId)
                        : null;
                      return (
                        <TableRow 
                          key={idx}
                          className={selectedComponents.has(idx) ? "bg-muted/50" : ""}
                          data-testid={`row-extracted-${idx}`}
                        >
                          <TableCell>
                            <Checkbox
                              checked={selectedComponents.has(idx)}
                              onCheckedChange={() => toggleComponentSelection(idx)}
                              data-testid={`checkbox-component-${idx}`}
                            />
                          </TableCell>
                          <TableCell className="font-medium">
                            {getItemTypeLabel(comp.itemType)}
                            {comp.itemNumber > 1 && ` #${comp.itemNumber}`}
                          </TableCell>
                          <TableCell>
                            {comp.dimensionText || '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            {comp.lengthMm}
                          </TableCell>
                          <TableCell className="text-right">
                            {comp.quantity}
                          </TableCell>
                          <TableCell>
                            {matchedProduct ? (
                              <span className="text-sm">
                                {matchedProduct.actualWidth}x{matchedProduct.actualHeight} - {matchedProduct.description}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-sm">No match found</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {getConfidenceBadge(comp.confidence)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {extractionResult.method === 'image_vision' && (
                <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-md text-sm">
                  <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-800 dark:text-blue-200">AI-Extracted Data</p>
                    <p className="text-blue-700 dark:text-blue-300">
                      These components were identified using AI image analysis. Please verify the dimensions and lengths are correct before applying.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setExtractionDialogOpen(false);
                setExtractionResult(null);
                setSelectedComponents(new Set());
              }}
              data-testid="button-cancel-extraction"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={applyExtractedComponents}
              disabled={selectedComponents.size === 0}
              style={{ backgroundColor: "#F28C00" }}
              className="hover:opacity-90"
              data-testid="button-apply-components"
            >
              Apply {selectedComponents.size} Component{selectedComponents.size !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

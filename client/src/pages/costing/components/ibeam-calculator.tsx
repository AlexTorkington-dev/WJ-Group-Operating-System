import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Blocks, Calculator, Plus, Minus, Save, FileUp, Upload, Loader2, CheckCircle2, AlertCircle, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { 
  ComponentIBeamRail, 
  ComponentOsbBoard, 
  ComponentResinProduct,
  ComponentIBeamLabourRate,
  Company,
  Contact
} from "@shared/schema";

const railItemSchema = z.object({
  railType: z.enum(["top", "bottom"]),
  railProductId: z.string().optional(),
  lengthMm: z.number().min(0).default(0),
  quantity: z.number().min(1).default(1),
});

const osbItemSchema = z.object({
  osbBoardId: z.string().optional(),
  itemLabel: z.string().default("OSB 1"),
  sheetLengthMm: z.number().min(0).default(2440),
  sheetWidthMm: z.number().min(0).default(1220),
  cutLengthMm: z.number().min(0).default(0),
  cutWidthMm: z.number().min(0).default(0),
  quantity: z.number().min(1).default(1),
});

const resinItemSchema = z.object({
  resinProductId: z.string().optional(),
  quantity: z.number().min(0).default(1),
});

const labourItemSchema = z.object({
  labourType: z.string(),
  labourRateId: z.string().optional(),
  description: z.string().optional(),
  minutes: z.number().min(0).default(0),
  ratePerHourPence: z.number().min(0).default(1500),
});

const ibeamCostingFormSchema = z.object({
  name: z.string().min(1, "Costing name is required"),
  projectReference: z.string().optional(),
  companyId: z.string().optional(),
  contactId: z.string().optional(),
  batchQuantity: z.number().min(1).default(100),
  targetGrossMargin: z.number().min(0).max(100).default(40),
  deliveryCostPence: z.number().min(0).default(0),
  isKit: z.boolean().default(false),
  kitQuantity: z.number().min(1).default(1),
  railItems: z.array(railItemSchema),
  osbItems: z.array(osbItemSchema),
  resinItems: z.array(resinItemSchema),
  labourItems: z.array(labourItemSchema),
});

type IBeamCostingFormData = z.infer<typeof ibeamCostingFormSchema>;

interface ExtractedIBeamComponent {
  componentType: 'rail' | 'osb';
  railType?: 'top' | 'bottom';
  lengthMm: number;
  widthMm?: number;
  quantity: number;
  matchedProductId: string | null;
  confidence: number;
  selected?: boolean;
}

interface ExtractionResult {
  success: boolean;
  method: 'dxf' | 'image_vision' | 'unsupported' | 'error';
  components: ExtractedIBeamComponent[];
  rawData?: any;
  error?: string;
}

function formatCurrency(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

function formatCurrencyPerUnit(pence: number): string {
  return `£${(pence / 100).toFixed(4)}`;
}

const LABOUR_TYPES = [
  { type: 'setup', label: 'Set Up' },
  { type: 'stapling', label: 'Stapling' },
  { type: 'stacking', label: 'Stacking' },
  { type: 'sorting', label: 'Sorting' },
  { type: 'cuts', label: 'Cuts' },
  { type: 'osb_cnc', label: 'OSB CNC' },
];

export default function IBeamCalculator() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [osbCount, setOsbCount] = useState(1);
  
  const [extractionDialogOpen, setExtractionDialogOpen] = useState(false);
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null);
  const [selectedComponents, setSelectedComponents] = useState<Set<number>>(new Set());
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: rails = [], isLoading: loadingRails } = useQuery<ComponentIBeamRail[]>({
    queryKey: ["/api/components/ibeam/rails"],
  });

  const { data: osbBoards = [], isLoading: loadingOsb } = useQuery<ComponentOsbBoard[]>({
    queryKey: ["/api/components/ibeam/osb-boards"],
  });

  const { data: resinProducts = [], isLoading: loadingResin } = useQuery<ComponentResinProduct[]>({
    queryKey: ["/api/components/ibeam/resin-products"],
  });

  const { data: labourRates = [], isLoading: loadingLabour } = useQuery<ComponentIBeamLabourRate[]>({
    queryKey: ["/api/components/ibeam/labour-rates"],
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const defaultRailItems = [
    { railType: "top" as const, railProductId: "", lengthMm: 0, quantity: 1 },
    { railType: "bottom" as const, railProductId: "", lengthMm: 0, quantity: 1 },
  ];

  const defaultOsbItems = [
    { osbBoardId: "", itemLabel: "OSB 1", sheetLengthMm: 2440, sheetWidthMm: 1220, cutLengthMm: 0, cutWidthMm: 0, quantity: 1 },
  ];

  const defaultResinItems = [
    { resinProductId: "", quantity: 1 },
  ];

  const form = useForm<IBeamCostingFormData>({
    resolver: zodResolver(ibeamCostingFormSchema),
    defaultValues: {
      name: "",
      projectReference: "",
      companyId: "",
      contactId: "",
      batchQuantity: 100,
      targetGrossMargin: 40,
      deliveryCostPence: 0,
      isKit: false,
      kitQuantity: 1,
      railItems: defaultRailItems,
      osbItems: defaultOsbItems,
      resinItems: defaultResinItems,
      labourItems: [],
    },
  });

  const { fields: railItemFields } = useFieldArray({
    control: form.control,
    name: "railItems",
  });

  const { fields: osbItemFields, append: appendOsb, remove: removeOsb } = useFieldArray({
    control: form.control,
    name: "osbItems",
  });

  const { fields: resinItemFields } = useFieldArray({
    control: form.control,
    name: "resinItems",
  });

  const { fields: labourItemFields, replace: replaceLabourItems } = useFieldArray({
    control: form.control,
    name: "labourItems",
  });

  useEffect(() => {
    if (labourRates.length > 0 && labourItemFields.length === 0) {
      const defaultLabourItems = LABOUR_TYPES.map((lt) => {
        const matchingRate = labourRates.find(r => r.operationType === lt.type);
        return {
          labourType: lt.type,
          labourRateId: matchingRate?.id || "",
          description: lt.label,
          minutes: 0,
          ratePerHourPence: matchingRate?.ratePerHourPence || 1500,
        };
      });
      replaceLabourItems(defaultLabourItems);
    }
  }, [labourRates, labourItemFields.length, replaceLabourItems]);

  const watchedValues = form.watch();

  const calculations = useMemo(() => {
    const batchQty = watchedValues.batchQuantity || 100;
    const kitMultiplier = watchedValues.isKit ? (watchedValues.kitQuantity || 1) : 1;

    let totalRailCostPence = 0;
    const railCalcs = (watchedValues.railItems || []).map((item) => {
      const rail = rails.find((r) => r.id === item.railProductId);
      if (!rail || !item.lengthMm) {
        return { ...item, volumeM3: 0, unitCostPence: 0, lineCostPence: 0, rail };
      }
      const lengthM = item.lengthMm / 1000;
      const widthM = rail.widthMm / 1000;
      const heightM = rail.heightMm / 1000;
      const volumeM3 = lengthM * widthM * heightM;
      const costPerM3 = rail.costPricePerM3Pence || 0;
      const unitCost = Math.round(volumeM3 * costPerM3);
      const lineCost = unitCost * (item.quantity || 1) * batchQty * kitMultiplier;
      totalRailCostPence += lineCost;
      return {
        ...item,
        volumeM3,
        unitCostPence: unitCost,
        lineCostPence: lineCost,
        rail,
      };
    });

    let totalOsbCostPence = 0;
    const osbCalcs = (watchedValues.osbItems || []).map((item) => {
      const board = osbBoards.find((b) => b.id === item.osbBoardId);
      if (!board || !item.cutLengthMm || !item.cutWidthMm) {
        return { 
          ...item, 
          lengthCutsPerBoard: 0, 
          widthCutsPerBoard: 0, 
          cutsPerSheet: 0,
          sheetsRequired: 0, 
          wastePct: 0, 
          unitCostPence: 0, 
          lineCostPence: 0, 
          board 
        };
      }
      const sheetL = item.sheetLengthMm || board.sheetLengthMm;
      const sheetW = item.sheetWidthMm || board.sheetWidthMm;
      const lengthCutsPerBoard = Math.floor(sheetL / item.cutLengthMm);
      const widthCutsPerBoard = Math.floor(sheetW / item.cutWidthMm);
      const cutsPerSheet = lengthCutsPerBoard * widthCutsPerBoard;
      const totalCutsNeeded = (item.quantity || 1) * batchQty * kitMultiplier;
      const sheetsRequired = cutsPerSheet > 0 ? Math.ceil(totalCutsNeeded / cutsPerSheet) : 0;
      const usedArea = (item.cutLengthMm * item.cutWidthMm * (cutsPerSheet > 0 ? cutsPerSheet : 0));
      const sheetArea = sheetL * sheetW;
      const wastePct = sheetArea > 0 ? Math.round(((sheetArea - usedArea) / sheetArea) * 100) : 0;
      const lineCost = sheetsRequired * (board.costPricePence || 0);
      totalOsbCostPence += lineCost;
      return {
        ...item,
        lengthCutsPerBoard,
        widthCutsPerBoard,
        cutsPerSheet,
        sheetsRequired,
        wastePct,
        unitCostPence: board.costPricePence || 0,
        lineCostPence: lineCost,
        board,
      };
    });

    let totalResinCostPence = 0;
    const resinCalcs = (watchedValues.resinItems || []).map((item) => {
      const resin = resinProducts.find((r) => r.id === item.resinProductId);
      if (!resin) {
        return { ...item, unitCostPence: 0, lineCostPence: 0, resin };
      }
      const unitCost = resin.costPricePerUnitPence || 19;
      const lineCost = unitCost * (item.quantity || 1) * batchQty * kitMultiplier;
      totalResinCostPence += lineCost;
      return {
        ...item,
        unitCostPence: unitCost,
        lineCostPence: lineCost,
        resin,
      };
    });

    let totalLabourCostPence = 0;
    const labourCalcs = (watchedValues.labourItems || []).map((item) => {
      const rate = item.ratePerHourPence || 1500;
      const costPence = Math.round((item.minutes / 60) * rate * batchQty * kitMultiplier);
      totalLabourCostPence += costPence;
      return {
        ...item,
        costPence,
      };
    });

    const totalMaterialCostPence = totalRailCostPence + totalOsbCostPence + totalResinCostPence;
    const totalCostPence = totalMaterialCostPence + totalLabourCostPence + (watchedValues.deliveryCostPence || 0);
    
    const effectiveBatchQty = batchQty * kitMultiplier;
    const costPerUnitPence = effectiveBatchQty > 0 ? totalCostPence / effectiveBatchQty : 0;
    const marginDecimal = (watchedValues.targetGrossMargin || 40) / 100;
    const sellPricePerUnitPence = marginDecimal < 1 ? costPerUnitPence / (1 - marginDecimal) : costPerUnitPence * 2;

    return {
      railCalcs,
      osbCalcs,
      resinCalcs,
      labourCalcs,
      totalRailCostPence,
      totalOsbCostPence,
      totalResinCostPence,
      totalLabourCostPence,
      totalMaterialCostPence,
      totalCostPence,
      costPerUnitPence,
      sellPricePerUnitPence,
      batchQty,
      effectiveBatchQty,
    };
  }, [watchedValues, rails, osbBoards, resinProducts]);

  const saveMutation = useMutation({
    mutationFn: async (data: IBeamCostingFormData) => {
      const payload = {
        name: data.name,
        projectReference: data.projectReference || null,
        companyId: data.companyId || null,
        contactId: data.contactId || null,
        batchQuantity: data.batchQuantity,
        isWallKit: data.isKit,
        numberOfBeams: data.isKit ? data.kitQuantity : 1,
        targetGrossMargin: data.targetGrossMargin.toString(),
        totalMaterialCostPence: calculations.totalMaterialCostPence,
        totalLabourCostPence: calculations.totalLabourCostPence,
        totalCostPence: calculations.totalCostPence,
        sellingPricePence: Math.round(calculations.sellPricePerUnitPence * calculations.effectiveBatchQty),
        status: "draft",
        railItems: calculations.railCalcs.map((rc, idx) => ({
          railType: rc.railType,
          railProductId: rc.railProductId || null,
          lengthMm: rc.lengthMm,
          widthMm: rc.rail?.widthMm || null,
          heightMm: rc.rail?.heightMm || null,
          quantity: rc.quantity,
          volumeM3: rc.volumeM3?.toString() || null,
          costPence: rc.lineCostPence,
          sortOrder: idx,
        })),
        osbItems: calculations.osbCalcs.filter(oc => oc.osbBoardId && oc.cutLengthMm > 0).map((oc, idx) => ({
          osbBoardId: oc.osbBoardId || null,
          itemLabel: oc.itemLabel,
          lengthMm: oc.cutLengthMm,
          widthMm: oc.cutWidthMm,
          depthMm: oc.board?.thicknessMm || null,
          quantity: oc.quantity,
          lengthCutsPerBoard: oc.lengthCutsPerBoard,
          widthCutsPerBoard: oc.widthCutsPerBoard,
          totalPiecesNeeded: (oc.quantity || 1) * calculations.batchQty,
          netBoardsRequired: oc.sheetsRequired?.toString() || null,
          costPence: oc.lineCostPence,
          sortOrder: idx,
        })),
        labourItems: calculations.labourCalcs.filter(lc => lc.minutes > 0).map((lc, idx) => ({
          labourType: lc.labourType,
          description: lc.description,
          hoursRequired: (lc.minutes / 60).toString(),
          ratePerHourPence: lc.ratePerHourPence,
          costPence: lc.costPence,
          sortOrder: idx,
        })),
        resinItems: calculations.resinCalcs.filter(rc => rc.resinProductId && rc.quantity > 0).map((rc) => ({
          resinProductId: rc.resinProductId || null,
          quantity: rc.quantity,
          costPerUnitPence: rc.unitCostPence,
          totalCostPence: rc.lineCostPence,
        })),
      };
      
      const response = await apiRequest("POST", "/api/components/ibeam/costings", payload);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Costing saved", description: "Your I-beam costing has been saved successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/components/ibeam/costings"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: IBeamCostingFormData) => {
    saveMutation.mutate(data);
  };

  const addOsbItem = () => {
    if (osbCount < 5) {
      const newOsbCount = osbCount + 1;
      setOsbCount(newOsbCount);
      appendOsb({
        osbBoardId: "",
        itemLabel: `OSB ${newOsbCount}`,
        sheetLengthMm: 2440,
        sheetWidthMm: 1220,
        cutLengthMm: 0,
        cutWidthMm: 0,
        quantity: 1,
      });
    }
  };

  const removeOsbItem = () => {
    if (osbCount > 1) {
      removeOsb(osbCount - 1);
      setOsbCount(osbCount - 1);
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

      const response = await fetch('/api/components/ibeam/drawings/extract', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to extract components from drawing');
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
          description: "No I-beam components could be extracted from this drawing. You may need to enter them manually.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to extract components from drawing",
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
    
    toast({
      title: "Components applied",
      description: `${selectedComponents.size} component(s) have been added to the calculator.`,
    });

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

  const isLoading = loadingRails || loadingOsb || loadingResin || loadingLabour;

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
            I-Beam Costing Calculator
          </h1>
          <p className="text-muted-foreground">
            Calculate costs and pricing for WJ Components I-beam manufacturing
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
                <CardDescription>Enter the basic information for this I-beam costing</CardDescription>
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
                            placeholder="e.g., Standard I-Beam 3.6m" 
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
                            placeholder="e.g., WJ-IB-2024-001" 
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
                      Upload an I-beam drawing to automatically extract components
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
                <CardTitle>Rails</CardTitle>
                <CardDescription>Select rail products and enter dimensions for top and bottom rails</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[120px]">Rail Type</TableHead>
                      <TableHead>Rail Product</TableHead>
                      <TableHead className="w-[120px]">Length (mm)</TableHead>
                      <TableHead className="w-[100px]">Quantity</TableHead>
                      <TableHead className="w-[120px] text-right">Volume (m³)</TableHead>
                      <TableHead className="w-[120px] text-right">Line Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {railItemFields.map((item, index) => {
                      const calc = calculations.railCalcs[index];
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            {item.railType === "top" ? "Top Rail" : "Bottom Rail"}
                          </TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`railItems.${index}.railProductId`}
                              render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value || ""}>
                                  <SelectTrigger data-testid={`select-rail-${item.railType}`}>
                                    <SelectValue placeholder="Select rail" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {rails.map((r) => (
                                      <SelectItem key={r.id} value={r.id}>
                                        {r.widthMm}x{r.heightMm}mm - {r.description}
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
                              name={`railItems.${index}.lengthMm`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  className="w-full"
                                  data-testid={`input-rail-length-${item.railType}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`railItems.${index}.quantity`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={1}
                                  className="w-full"
                                  data-testid={`input-rail-qty-${item.railType}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {calc?.volumeM3?.toFixed(6) || "0.000000"}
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
                      <TableCell colSpan={5} className="text-right font-medium">Total Rail Cost</TableCell>
                      <TableCell className="text-right font-bold" data-testid="text-total-rail-cost">
                        {formatCurrency(calculations.totalRailCostPence)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5" />
                      OSB Boards
                    </CardTitle>
                    <CardDescription>Configure OSB board cutting and nesting calculations</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={removeOsbItem}
                      disabled={osbCount <= 1}
                      data-testid="button-remove-osb"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={addOsbItem}
                      disabled={osbCount >= 5}
                      data-testid="button-add-osb"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>OSB Board</TableHead>
                      <TableHead className="w-[100px]">Cut L (mm)</TableHead>
                      <TableHead className="w-[100px]">Cut W (mm)</TableHead>
                      <TableHead className="w-[80px]">Qty</TableHead>
                      <TableHead className="w-[80px] text-right">L-No.</TableHead>
                      <TableHead className="w-[80px] text-right">W-No.</TableHead>
                      <TableHead className="w-[80px] text-right">Sheets</TableHead>
                      <TableHead className="w-[80px] text-right">Waste %</TableHead>
                      <TableHead className="w-[100px] text-right">Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {osbItemFields.slice(0, osbCount).map((item, index) => {
                      const calc = calculations.osbCalcs[index];
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`osbItems.${index}.osbBoardId`}
                              render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value || ""}>
                                  <SelectTrigger data-testid={`select-osb-${index}`}>
                                    <SelectValue placeholder="Select OSB" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {osbBoards.map((b) => (
                                      <SelectItem key={b.id} value={b.id}>
                                        {b.thicknessMm}mm - {b.description}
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
                              name={`osbItems.${index}.cutLengthMm`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  className="w-full"
                                  data-testid={`input-osb-cut-length-${index}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`osbItems.${index}.cutWidthMm`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  className="w-full"
                                  data-testid={`input-osb-cut-width-${index}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`osbItems.${index}.quantity`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={1}
                                  className="w-full"
                                  data-testid={`input-osb-qty-${index}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {calc?.lengthCutsPerBoard || 0}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {calc?.widthCutsPerBoard || 0}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {calc?.sheetsRequired || 0}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {calc?.wastePct || 0}%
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
                      <TableCell colSpan={8} className="text-right font-medium">Total OSB Cost</TableCell>
                      <TableCell className="text-right font-bold" data-testid="text-total-osb-cost">
                        {formatCurrency(calculations.totalOsbCostPence)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resin</CardTitle>
                <CardDescription>Resin application cost per I-beam</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Resin Product</TableHead>
                      <TableHead className="w-[120px]">Applications</TableHead>
                      <TableHead className="w-[120px] text-right">Unit Cost</TableHead>
                      <TableHead className="w-[120px] text-right">Line Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resinItemFields.map((item, index) => {
                      const calc = calculations.resinCalcs[index];
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`resinItems.${index}.resinProductId`}
                              render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value || ""}>
                                  <SelectTrigger data-testid="select-resin">
                                    <SelectValue placeholder="Select resin" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {resinProducts.map((r) => (
                                      <SelectItem key={r.id} value={r.id}>
                                        {r.description}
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
                              name={`resinItems.${index}.quantity`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  className="w-full"
                                  data-testid="input-resin-qty"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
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
                      <TableCell colSpan={3} className="text-right font-medium">Total Resin Cost</TableCell>
                      <TableCell className="text-right font-bold" data-testid="text-total-resin-cost">
                        {formatCurrency(calculations.totalResinCostPence)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Labour</CardTitle>
                <CardDescription>Enter time in minutes for each labour operation</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Operation</TableHead>
                      <TableHead className="w-[120px]">Minutes</TableHead>
                      <TableHead className="w-[120px] text-right">Rate/Hour</TableHead>
                      <TableHead className="w-[120px] text-right">Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {labourItemFields.map((item, index) => {
                      const calc = calculations.labourCalcs[index];
                      const labourType = LABOUR_TYPES.find(lt => lt.type === item.labourType);
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            {labourType?.label || item.labourType}
                          </TableCell>
                          <TableCell>
                            <FormField
                              control={form.control}
                              name={`labourItems.${index}.minutes`}
                              render={({ field }) => (
                                <Input
                                  type="number"
                                  min={0}
                                  step={0.5}
                                  className="w-full"
                                  data-testid={`input-labour-minutes-${item.labourType}`}
                                  {...field}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                />
                              )}
                            />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {formatCurrency(item.ratePerHourPence || 1500)}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calc?.costPence || 0)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={3} className="text-right font-medium">Total Labour Cost</TableCell>
                      <TableCell className="text-right font-bold" data-testid="text-total-labour-cost">
                        {formatCurrency(calculations.totalLabourCostPence)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Wall Kit Option</CardTitle>
                <CardDescription>Enable this option if costing a complete wall kit</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <FormField
                    control={form.control}
                    name="isKit"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-3 space-y-0">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-is-kit"
                          />
                        </FormControl>
                        <FormLabel className="font-medium">Wall Kit</FormLabel>
                      </FormItem>
                    )}
                  />
                  {watchedValues.isKit && (
                    <FormField
                      control={form.control}
                      name="kitQuantity"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-3 space-y-0">
                          <FormLabel>Kit Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              className="w-24"
                              data-testid="input-kit-quantity"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  )}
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
                    <h4 className="font-medium text-muted-foreground">
                      Cost Breakdown (Batch of {calculations.effectiveBatchQty})
                    </h4>
                    <Table>
                      <TableBody>
                        <TableRow>
                          <TableCell>Rail Cost</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calculations.totalRailCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>OSB Cost</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calculations.totalOsbCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Resin Cost</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calculations.totalResinCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Total Material Cost</TableCell>
                          <TableCell className="text-right font-medium" data-testid="text-material-cost">
                            {formatCurrency(calculations.totalMaterialCostPence)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Labour Cost</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(calculations.totalLabourCostPence)}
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
                          <TableCell className="font-bold">Total Cost</TableCell>
                          <TableCell className="text-right font-bold text-lg" data-testid="text-total-cost">
                            {formatCurrency(calculations.totalCostPence)}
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
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 40)}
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
                          <span className="text-sm text-muted-foreground">
                            Sell Price (Batch of {calculations.effectiveBatchQty})
                          </span>
                          <span className="font-medium" data-testid="text-sell-price-batch">
                            {formatCurrency(Math.round(calculations.sellPricePerUnitPence * calculations.effectiveBatchQty))}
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
                style={{ backgroundColor: "#F28C00" }}
                className="hover:opacity-90"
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
              I-Beam Components Extracted
            </DialogTitle>
            <DialogDescription>
              {extractionResult?.method === 'image_vision' 
                ? 'AI has analyzed the drawing image and identified the following I-beam components. Review and select the ones you want to add.'
                : 'The following I-beam components were extracted from the DXF drawing. Review and select the ones you want to add.'}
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
                      <TableHead className="text-right">Length (mm)</TableHead>
                      <TableHead className="text-right">Width (mm)</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Matched Product</TableHead>
                      <TableHead className="text-center">Confidence</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {extractionResult.components.map((comp, idx) => {
                      const matchedProduct = comp.matchedProductId 
                        ? rails.find(r => r.id === comp.matchedProductId)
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
                            {comp.componentType === 'rail' 
                              ? `${comp.railType === 'top' ? 'Top' : 'Bottom'} Rail` 
                              : 'OSB Board'}
                          </TableCell>
                          <TableCell className="text-right">
                            {comp.lengthMm}
                          </TableCell>
                          <TableCell className="text-right">
                            {comp.widthMm || '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            {comp.quantity}
                          </TableCell>
                          <TableCell>
                            {matchedProduct ? (
                              <span className="text-sm">
                                {matchedProduct.widthMm}x{matchedProduct.heightMm} - {matchedProduct.description}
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

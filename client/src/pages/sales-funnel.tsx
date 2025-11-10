import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Link as LinkIcon, Save, X, Edit, Check, ChevronsUpDown } from "lucide-react";
import { format, addMonths, startOfMonth } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Company {
  id: string;
  name: string;
}

interface SalesFunnelEntry {
  id: string;
  division: string;
  customer: string;
  companyId: string | null;
  product: string | null;
  quantity: number | null;
  stage: string;
  value: number;
  marginPercent: number | null;
  marginPounds: number | null;
  dueOnSite: string | null;
  notes: string | null;
  monthYear: string;
  uptake: number | null;
  pricePerCube: number | null;
  wjNumber: string | null;
  customerRef: string | null;
  kiln: string | null;
  pricePerLinearMeter: number | null;
  treated: string | null;
  treatmentPricePerM3: number | null;
  jobNumber: string | null;
  customerOrderNumber: string | null;
  dealId: string | null;
  createdAt: string;
  updatedAt: string;
  deal?: Deal | null;
  company?: Company | null;
}

interface FireSalesFunnelEntry {
  id: string;
  customer: string;
  companyId: string | null;
  species: string;
  quantity: number;
  uptake: number | null;
  pricePerCube: number;
  stage: string;
  value: number;
  marginPercent: number | null;
  marginPounds: number | null;
  dueOnSite: string | null;
  wjNumber: string | null;
  customerRef: string | null;
  notes: string | null;
  monthYear: string;
  dealId: string | null;
  createdAt: string;
  updatedAt: string;
  deal?: Deal | null;
  company?: Company | null;
}

interface Deal {
  id: string;
  title: string;
  value: number;
  stage: string;
}

const deckwrightFormSchema = z.object({
  customer: z.string().min(1, "Customer is required"),
  companyId: z.string().nullable(),
  product: z.string().nullable(),
  quantity: z.coerce.number().nullable(),
  pricePerLinearMeter: z.coerce.number().nullable(),
  stage: z.string().min(1, "Stage is required"),
  value: z.coerce.number().default(0),
  marginPercent: z.coerce.number().nullable(),
  marginPounds: z.coerce.number().nullable(),
  dueOnSite: z.string().nullable(),
  treated: z.string().nullable(),
  customerOrderNumber: z.string().nullable(),
  notes: z.string().nullable(),
  division: z.string(),
  monthYear: z.string(),
});

type DeckwrightFormValues = z.infer<typeof deckwrightFormSchema>;

const SPECIES_OPTIONS = [
  "Eucalyptus Ply",
  "BF Eucalyptus core Ply",
  "Birch Ply",
  "Pine Ply",
  "Larch",
  "Cedar",
  "Spruce",
  "Pine",
  "Ash",
  "Accoya",
  "Oak",
  "Thermo Pine",
  "Thermo Ash",
  "Thermo Ayous",
  "Thermo Spruce",
  "Thermo Tulipwood",
  "Douglas Fir",
  "Thermo Radiata Pine",
] as const;

const FIRE_SALES_STAGES = [
  "outstanding",
  "on-site",
  "treated",
  "kilning",
  "ready to collect",
  "invoiced",
] as const;

const fireSalesFormSchema = z.object({
  customer: z.string().min(1, "Customer is required"),
  companyId: z.string().nullable(),
  species: z.string().min(1, "Species is required"),
  quantity: z.coerce.number().min(0, "Quantity must be positive").default(0),
  uptake: z.coerce.number().nullable(),
  pricePerCube: z.coerce.number().min(0, "Price must be positive").default(0),
  stage: z.string().min(1, "Stage is required"),
  value: z.coerce.number().default(0),
  marginPercent: z.coerce.number().nullable(),
  marginPounds: z.coerce.number().nullable(),
  dueOnSite: z.string().nullable(),
  wjNumber: z.string().nullable(),
  customerRef: z.string().nullable(),
  notes: z.string().nullable(),
  monthYear: z.string(),
});

type FireSalesFormValues = z.infer<typeof fireSalesFormSchema>;

export default function SalesFunnel() {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<SalesFunnelEntry>>({});
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkingEntryId, setLinkingEntryId] = useState<string | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addDivision, setAddDivision] = useState<"DeckWright" | "FR Treatment" | "Fire Sales">("DeckWright");
  const [addMonth, setAddMonth] = useState<string>("");
  const [companySearchOpen, setCompanySearchOpen] = useState(false);
  const [fireEditingId, setFireEditingId] = useState<string | null>(null);
  const [fireEditFormData, setFireEditFormData] = useState<Partial<FireSalesFunnelEntry>>({});

  const { data: entries = [], isLoading, error: entriesError } = useQuery<SalesFunnelEntry[]>({
    queryKey: ["/api/sales-funnel-entries"],
    retry: false,
  });

  const { data: fireEntries = [], isLoading: isLoadingFire, error: fireEntriesError } = useQuery<FireSalesFunnelEntry[]>({
    queryKey: ["/api/fire-sales-funnel-entries"],
    retry: false,
  });

  const { data: deals = [], error: dealsError } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
    staleTime: 0,
    refetchOnMount: true,
    retry: false,
  });

  const { data: companies = [], error: companiesError } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
    retry: false,
  });

  useEffect(() => {
    const errors = [entriesError, fireEntriesError, dealsError, companiesError].filter(Boolean);
    if (errors.length > 0) {
      const hasUnauthorized = errors.some(err => 
        err && (err.message.includes('401') || err.message.includes('Unauthorized'))
      );
      if (hasUnauthorized) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
      }
    }
  }, [entriesError, fireEntriesError, dealsError, companiesError, toast]);

  const currentMonth = format(startOfMonth(new Date()), "yyyy-MM");
  const nextMonth = format(addMonths(startOfMonth(new Date()), 1), "yyyy-MM");
  const followingMonth = format(addMonths(startOfMonth(new Date()), 2), "yyyy-MM");

  const form = useForm<DeckwrightFormValues>({
    resolver: zodResolver(deckwrightFormSchema),
    defaultValues: {
      customer: "",
      companyId: null,
      product: null,
      quantity: null,
      pricePerLinearMeter: null,
      stage: "outstanding",
      value: 0,
      marginPercent: null,
      marginPounds: null,
      dueOnSite: null,
      treated: null,
      customerOrderNumber: null,
      notes: null,
      division: "DeckWright",
      monthYear: "",
    },
  });

  const fireForm = useForm<FireSalesFormValues>({
    resolver: zodResolver(fireSalesFormSchema),
    defaultValues: {
      customer: "",
      companyId: null,
      species: "",
      quantity: 0,
      uptake: null,
      pricePerCube: 0,
      stage: "outstanding",
      value: 0,
      marginPercent: null,
      marginPounds: null,
      dueOnSite: null,
      wjNumber: null,
      customerRef: null,
      notes: null,
      monthYear: "",
    },
  });

  // Auto-calculate value and marginPounds when related fields change
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "quantity" || name === "pricePerLinearMeter") {
        const qty = value.quantity || 0;
        const price = value.pricePerLinearMeter || 0;
        const calculatedValue = qty * price;
        form.setValue("value", calculatedValue);
        
        // Always recalculate margin (even if 0)
        const marginPct = value.marginPercent || 0;
        const calculatedMargin = Math.round(calculatedValue * marginPct / 100);
        form.setValue("marginPounds", calculatedMargin);
      } else if (name === "marginPercent" || name === "value") {
        const val = value.value || 0;
        const marginPct = value.marginPercent || 0;
        const calculatedMargin = Math.round(val * marginPct / 100);
        form.setValue("marginPounds", calculatedMargin);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  // Auto-calculate value and marginPounds for Fire Sales form
  useEffect(() => {
    const subscription = fireForm.watch((value, { name }) => {
      if (name === "quantity" || name === "pricePerCube") {
        const qty = value.quantity || 0;
        const price = value.pricePerCube || 0;
        const calculatedValue = qty * price;
        fireForm.setValue("value", calculatedValue);
        
        const marginPct = value.marginPercent || 0;
        const calculatedMargin = Math.round(calculatedValue * marginPct / 100);
        fireForm.setValue("marginPounds", calculatedMargin);
      } else if (name === "marginPercent" || name === "value") {
        const val = value.value || 0;
        const marginPct = value.marginPercent || 0;
        const calculatedMargin = Math.round(val * marginPct / 100);
        fireForm.setValue("marginPounds", calculatedMargin);
      }
    });
    return () => subscription.unsubscribe();
  }, [fireForm]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/sales-funnel-entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sales-funnel-entries"] });
      toast({ title: "Entry deleted successfully" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<SalesFunnelEntry> }) => {
      const res = await apiRequest("PUT", `/api/sales-funnel-entries/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sales-funnel-entries"] });
      setEditingId(null);
      setEditFormData({});
      toast({ title: "Entry updated successfully" });
    },
  });

  const linkMutation = useMutation({
    mutationFn: async ({ entryId, dealId }: { entryId: string; dealId: string }) => {
      const res = await apiRequest("POST", `/api/sales-funnel-entries/${entryId}/link-to-deal`, { dealId });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sales-funnel-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      setShowLinkDialog(false);
      setLinkingEntryId(null);
      setSelectedDealId(null);
      toast({ title: "Entry linked to deal and moved to Closed Won" });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: DeckwrightFormValues) => {
      const res = await apiRequest("POST", "/api/sales-funnel-entries", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sales-funnel-entries"] });
      setShowAddDialog(false);
      form.reset();
      toast({ title: "Entry created successfully" });
    },
  });

  const fireDeleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/fire-sales-funnel-entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales-funnel-entries"] });
      toast({ title: "Fire sales entry deleted successfully" });
    },
  });

  const fireUpdateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<FireSalesFunnelEntry> }) => {
      const res = await apiRequest("PUT", `/api/fire-sales-funnel-entries/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales-funnel-entries"] });
      setFireEditingId(null);
      setFireEditFormData({});
      toast({ title: "Fire sales entry updated successfully" });
    },
  });

  const fireCreateMutation = useMutation({
    mutationFn: async (data: FireSalesFormValues) => {
      const res = await apiRequest("POST", "/api/fire-sales-funnel-entries", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales-funnel-entries"] });
      setShowAddDialog(false);
      toast({ title: "Fire sales entry created successfully" });
    },
  });

  const groupedEntries = useMemo(() => {
    const deckwright = {
      current: entries.filter(e => e.division === "DeckWright" && e.monthYear === currentMonth),
      next: entries.filter(e => e.division === "DeckWright" && e.monthYear === nextMonth),
      following: entries.filter(e => e.division === "DeckWright" && e.monthYear === followingMonth),
    };
    
    const frTreatment = {
      current: entries.filter(e => e.division === "FR Treatment" && e.monthYear === currentMonth),
      next: entries.filter(e => e.division === "FR Treatment" && e.monthYear === nextMonth),
      following: entries.filter(e => e.division === "FR Treatment" && e.monthYear === followingMonth),
    };

    return { deckwright, frTreatment };
  }, [entries, currentMonth, nextMonth, followingMonth]);

  const groupedFireEntries = useMemo(() => ({
    current: fireEntries.filter(e => e.monthYear === currentMonth),
    next: fireEntries.filter(e => e.monthYear === nextMonth),
    following: fireEntries.filter(e => e.monthYear === followingMonth),
  }), [fireEntries, currentMonth, nextMonth, followingMonth]);

  const handleEdit = (entry: SalesFunnelEntry) => {
    setEditingId(entry.id);
    setEditFormData(entry);
  };

  const handleSave = () => {
    if (editingId && editFormData) {
      updateMutation.mutate({ id: editingId, data: editFormData });
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditFormData({});
  };

  const handleLinkToDeal = (entryId: string) => {
    const entry = entries.find(e => e.id === entryId);
    setLinkingEntryId(entryId);
    setSelectedDealId(entry?.dealId || null);
    setShowLinkDialog(true);
  };

  const handleConfirmLink = () => {
    if (linkingEntryId && selectedDealId) {
      linkMutation.mutate({ entryId: linkingEntryId, dealId: selectedDealId });
    }
  };

  const handleAddEntry = (monthYear: string, division: "DeckWright" | "FR Treatment") => {
    setAddDivision(division);
    setAddMonth(monthYear);
    setShowAddDialog(true);
    form.reset({
      monthYear,
      division,
      stage: "outstanding",
      value: 0,
      customer: "",
      companyId: null,
      product: null,
      quantity: null,
      pricePerLinearMeter: null,
      marginPercent: null,
      marginPounds: null,
      dueOnSite: null,
      treated: null,
      customerOrderNumber: null,
      notes: null,
    });
  };

  const handleAddFireEntry = (monthYear: string) => {
    setAddDivision("Fire Sales");
    setAddMonth(monthYear);
    setShowAddDialog(true);
    fireForm.reset({
      monthYear,
      customer: "",
      companyId: null,
      species: "",
      quantity: 0,
      uptake: null,
      pricePerCube: 0,
      stage: "outstanding",
      value: 0,
      marginPercent: null,
      marginPounds: null,
      dueOnSite: null,
      wjNumber: null,
      customerRef: null,
      notes: null,
    });
  };

  const onSubmit = (data: DeckwrightFormValues) => {
    createMutation.mutate(data);
  };

  const onFireSubmit = (data: FireSalesFormValues) => {
    fireCreateMutation.mutate(data);
  };

  const formatCurrency = (value: number | null) => {
    if (value === null) return "";
    return `£${(value / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatPercent = (value: number | null) => {
    if (value === null) return "";
    return `${value.toFixed(2)}%`;
  };

  const renderDeckwrightTable = (entries: SalesFunnelEntry[], monthLabel: string, monthYear: string) => {
    const totalValue = entries.reduce((sum, e) => sum + e.value, 0);
    
    return (
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold" data-testid={`heading-deckwright-${monthLabel.toLowerCase().replace(' ', '-')}`}>
              {monthLabel} - {format(new Date(monthYear + "-01"), "MMMM yyyy")}
            </h3>
            <p className="text-sm text-muted-foreground">Total: {formatCurrency(totalValue)}</p>
          </div>
          <Button size="sm" onClick={() => handleAddEntry(monthYear, "DeckWright")} data-testid={`button-add-deckwright-${monthLabel.toLowerCase().replace(' ', '-')}`}>
            <Plus className="h-4 w-4 mr-2" />
            Add Entry
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="px-2">Customer</TableHead>
                <TableHead className="px-2">Product</TableHead>
                <TableHead className="text-right px-2">Qty</TableHead>
                <TableHead className="text-right px-2">£/LM</TableHead>
                <TableHead className="px-2">Stage</TableHead>
                <TableHead className="text-right px-2">Value</TableHead>
                <TableHead className="text-right px-2">Margin %</TableHead>
                <TableHead className="text-right px-2">Margin £</TableHead>
                <TableHead className="px-2">Due</TableHead>
                <TableHead className="px-2">Treated</TableHead>
                <TableHead className="px-2">Order #</TableHead>
                <TableHead className="px-2">Notes</TableHead>
                <TableHead className="text-right px-2">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={13} className="text-center text-muted-foreground py-8">
                    No entries for this month
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id}>
                    {editingId === entry.id ? (
                      <>
                        <TableCell className="px-2 py-1"><Input className="w-24 h-7 text-xs" value={editFormData.customer || ""} onChange={(e) => setEditFormData({ ...editFormData, customer: e.target.value })} data-testid={`input-edit-customer-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={editFormData.product || ""} onChange={(e) => setEditFormData({ ...editFormData, product: e.target.value })} data-testid={`input-edit-product-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-14 h-7 text-xs" type="number" value={editFormData.quantity || ""} onChange={(e) => setEditFormData({ ...editFormData, quantity: parseInt(e.target.value) || 0 })} data-testid={`input-edit-quantity-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(editFormData.pricePerLinearMeter || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, pricePerLinearMeter: Math.round(parseFloat(e.target.value) * 100) })} data-testid={`input-edit-price-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={editFormData.stage || ""} onChange={(e) => setEditFormData({ ...editFormData, stage: e.target.value })} data-testid={`input-edit-stage-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(editFormData.value || 0) / 100} onChange={(e) => {
                          const newValue = Math.round(parseFloat(e.target.value) * 100);
                          const marginPounds = Math.round(newValue * (editFormData.marginPercent || 0) / 100);
                          setEditFormData({ ...editFormData, value: newValue, marginPounds });
                        }} data-testid={`input-edit-value-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" type="number" step="0.01" value={editFormData.marginPercent || 0} onChange={(e) => {
                          const newMarginPercent = parseFloat(e.target.value) || 0;
                          const marginPounds = Math.round((editFormData.value || 0) * newMarginPercent / 100);
                          setEditFormData({ ...editFormData, marginPercent: newMarginPercent, marginPounds });
                        }} data-testid={`input-edit-margin-percent-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(editFormData.marginPounds || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, marginPounds: Math.round(parseFloat(e.target.value) * 100) })} data-testid={`input-edit-margin-pounds-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-28 h-7 text-xs" type="date" value={editFormData.dueOnSite?.split('T')[0] || ""} onChange={(e) => setEditFormData({ ...editFormData, dueOnSite: e.target.value ? new Date(e.target.value).toISOString() : null })} data-testid={`input-edit-due-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" value={editFormData.treated || ""} onChange={(e) => setEditFormData({ ...editFormData, treated: e.target.value })} data-testid={`input-edit-treated-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={editFormData.customerOrderNumber || ""} onChange={(e) => setEditFormData({ ...editFormData, customerOrderNumber: e.target.value })} data-testid={`input-edit-order-number-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-24 h-7 text-xs" value={editFormData.notes || ""} onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })} data-testid={`input-edit-notes-${entry.id}`} /></TableCell>
                        <TableCell className="px-2 py-1">
                          <div className="flex gap-0.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleSave} data-testid={`button-save-${entry.id}`}><Save className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleCancel} data-testid={`button-cancel-${entry.id}`}><X className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="font-medium px-2 py-1">{entry.company?.name || entry.customer}</TableCell>
                        <TableCell className="px-2 py-1">{entry.product}</TableCell>
                        <TableCell className="text-right px-2 py-1">{entry.quantity}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.pricePerLinearMeter)}</TableCell>
                        <TableCell className="px-2 py-1"><Badge variant="outline" className="text-xs px-1 py-0">{entry.stage}</Badge></TableCell>
                        <TableCell className="text-right font-medium px-2 py-1">{formatCurrency(entry.value)}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatPercent(entry.marginPercent)}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.marginPounds)}</TableCell>
                        <TableCell className="px-2 py-1">{entry.dueOnSite ? format(new Date(entry.dueOnSite), "dd/MM/yy") : ""}</TableCell>
                        <TableCell className="px-2 py-1">{entry.treated}</TableCell>
                        <TableCell className="px-2 py-1">{entry.customerOrderNumber}</TableCell>
                        <TableCell className="max-w-[120px] truncate px-2 py-1">{entry.notes}</TableCell>
                        <TableCell className="px-2 py-1">
                          <div className="flex gap-0.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleEdit(entry)} data-testid={`button-edit-${entry.id}`}><Edit className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleLinkToDeal(entry.id)} data-testid={`button-link-${entry.id}`}><LinkIcon className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteMutation.mutate(entry.id)} data-testid={`button-delete-${entry.id}`}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  const renderFRTreatmentTable = (entries: SalesFunnelEntry[], monthLabel: string, monthYear: string) => {
    const totalValue = entries.reduce((sum, e) => sum + e.value, 0);
    
    return (
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold" data-testid={`heading-fr-${monthLabel.toLowerCase().replace(' ', '-')}`}>
              {monthLabel} - {format(new Date(monthYear + "-01"), "MMMM yyyy")}
            </h3>
            <p className="text-sm text-muted-foreground">Total: {formatCurrency(totalValue)}</p>
          </div>
          <Button size="sm" onClick={() => handleAddEntry(monthYear, "FR Treatment")} data-testid={`button-add-fr-${monthLabel.toLowerCase().replace(' ', '-')}`}>
            <Plus className="h-4 w-4 mr-2" />
            Add Entry
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="px-2">Customer</TableHead>
                <TableHead className="px-2">Product</TableHead>
                <TableHead className="text-right px-2">Qty</TableHead>
                <TableHead className="text-right px-2">Uptake</TableHead>
                <TableHead className="text-right px-2">£/Cube</TableHead>
                <TableHead className="px-2">Stage</TableHead>
                <TableHead className="text-right px-2">Value</TableHead>
                <TableHead className="text-right px-2">Margin %</TableHead>
                <TableHead className="text-right px-2">Margin £</TableHead>
                <TableHead className="px-2">Due</TableHead>
                <TableHead className="px-2">WJ #</TableHead>
                <TableHead className="px-2">Cust Ref</TableHead>
                <TableHead className="px-2">Notes</TableHead>
                <TableHead className="px-2">Kiln</TableHead>
                <TableHead className="text-right px-2">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={15} className="text-center text-muted-foreground py-8">
                    No entries for this month
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id}>
                    {editingId === entry.id ? (
                      <>
                        <TableCell className="px-2 py-1"><Input className="w-24 h-7 text-xs" value={editFormData.customer || ""} onChange={(e) => setEditFormData({ ...editFormData, customer: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={editFormData.product || ""} onChange={(e) => setEditFormData({ ...editFormData, product: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-14 h-7 text-xs" type="number" value={editFormData.quantity || ""} onChange={(e) => setEditFormData({ ...editFormData, quantity: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-14 h-7 text-xs" type="number" value={editFormData.uptake || ""} onChange={(e) => setEditFormData({ ...editFormData, uptake: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(editFormData.pricePerCube || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, pricePerCube: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={editFormData.stage || ""} onChange={(e) => setEditFormData({ ...editFormData, stage: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(editFormData.value || 0) / 100} onChange={(e) => {
                          const newValue = Math.round(parseFloat(e.target.value) * 100);
                          const marginPounds = Math.round(newValue * (editFormData.marginPercent || 0) / 100);
                          setEditFormData({ ...editFormData, value: newValue, marginPounds });
                        }} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" type="number" step="0.01" value={editFormData.marginPercent || 0} onChange={(e) => {
                          const newMarginPercent = parseFloat(e.target.value) || 0;
                          const marginPounds = Math.round((editFormData.value || 0) * newMarginPercent / 100);
                          setEditFormData({ ...editFormData, marginPercent: newMarginPercent, marginPounds });
                        }} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(editFormData.marginPounds || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, marginPounds: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-28 h-7 text-xs" type="date" value={editFormData.dueOnSite?.split('T')[0] || ""} onChange={(e) => setEditFormData({ ...editFormData, dueOnSite: e.target.value ? new Date(e.target.value).toISOString() : null })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" value={editFormData.wjNumber || ""} onChange={(e) => setEditFormData({ ...editFormData, wjNumber: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={editFormData.customerRef || ""} onChange={(e) => setEditFormData({ ...editFormData, customerRef: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-24 h-7 text-xs" value={editFormData.notes || ""} onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" value={editFormData.kiln || ""} onChange={(e) => setEditFormData({ ...editFormData, kiln: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1">
                          <div className="flex gap-0.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleSave} data-testid={`button-save-${entry.id}`}><Save className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleCancel} data-testid={`button-cancel-${entry.id}`}><X className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="font-medium px-2 py-1">{entry.customer}</TableCell>
                        <TableCell className="px-2 py-1">{entry.product}</TableCell>
                        <TableCell className="text-right px-2 py-1">{entry.quantity}</TableCell>
                        <TableCell className="text-right px-2 py-1">{entry.uptake}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.pricePerCube)}</TableCell>
                        <TableCell className="px-2 py-1">{entry.stage}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.value)}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatPercent(entry.marginPercent)}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.marginPounds)}</TableCell>
                        <TableCell className="px-2 py-1">{entry.dueOnSite ? format(new Date(entry.dueOnSite), "dd/MM/yy") : ""}</TableCell>
                        <TableCell className="px-2 py-1">{entry.wjNumber}</TableCell>
                        <TableCell className="px-2 py-1">{entry.customerRef}</TableCell>
                        <TableCell className="max-w-[120px] truncate px-2 py-1">{entry.notes}</TableCell>
                        <TableCell className="px-2 py-1">{entry.kiln}</TableCell>
                        <TableCell className="px-2 py-1">
                          <div className="flex gap-0.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleEdit(entry)} data-testid={`button-edit-${entry.id}`}><Edit className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleLinkToDeal(entry.id)} data-testid={`button-link-${entry.id}`}><LinkIcon className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteMutation.mutate(entry.id)} data-testid={`button-delete-${entry.id}`}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  const renderFireSalesTable = (entries: FireSalesFunnelEntry[], monthLabel: string, monthYear: string) => {
    const totalValue = entries.reduce((sum, e) => sum + e.value, 0);
    
    const handleFireEdit = (entry: FireSalesFunnelEntry) => {
      setFireEditingId(entry.id);
      setFireEditFormData(entry);
    };

    const handleFireSave = () => {
      if (fireEditingId && fireEditFormData) {
        fireUpdateMutation.mutate({ id: fireEditingId, data: fireEditFormData });
      }
    };

    const handleFireCancel = () => {
      setFireEditingId(null);
      setFireEditFormData({});
    };
    
    return (
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold" data-testid={`heading-fire-${monthLabel.toLowerCase().replace(' ', '-')}`}>
              {monthLabel} - {format(new Date(monthYear + "-01"), "MMMM yyyy")}
            </h3>
            <p className="text-sm text-muted-foreground">Total: {formatCurrency(totalValue)}</p>
          </div>
          <Button size="sm" onClick={() => handleAddFireEntry(monthYear)} data-testid={`button-add-fire-${monthLabel.toLowerCase().replace(' ', '-')}`}>
            <Plus className="h-4 w-4 mr-2" />
            Add Entry
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="px-2">Customer</TableHead>
                <TableHead className="px-2">Species</TableHead>
                <TableHead className="text-right px-2">Qty</TableHead>
                <TableHead className="text-right px-2">Uptake</TableHead>
                <TableHead className="text-right px-2">£/Cube</TableHead>
                <TableHead className="px-2">Stage</TableHead>
                <TableHead className="text-right px-2">Value</TableHead>
                <TableHead className="text-right px-2">Margin %</TableHead>
                <TableHead className="text-right px-2">Margin £</TableHead>
                <TableHead className="px-2">Due</TableHead>
                <TableHead className="px-2">WJ #</TableHead>
                <TableHead className="px-2">Cust Ref</TableHead>
                <TableHead className="px-2">Notes</TableHead>
                <TableHead className="text-right px-2">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={14} className="text-center text-muted-foreground py-8">
                    No entries for this month
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id}>
                    {fireEditingId === entry.id ? (
                      <>
                        <TableCell className="px-2 py-1"><Input className="w-24 h-7 text-xs" value={fireEditFormData.customer || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, customer: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={fireEditFormData.species || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, species: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-14 h-7 text-xs" type="number" value={fireEditFormData.quantity || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, quantity: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-14 h-7 text-xs" type="number" value={fireEditFormData.uptake || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, uptake: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(fireEditFormData.pricePerCube || 0) / 100} onChange={(e) => setFireEditFormData({ ...fireEditFormData, pricePerCube: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={fireEditFormData.stage || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, stage: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(fireEditFormData.value || 0) / 100} onChange={(e) => {
                          const newValue = Math.round(parseFloat(e.target.value) * 100);
                          const marginPounds = Math.round(newValue * (fireEditFormData.marginPercent || 0) / 100);
                          setFireEditFormData({ ...fireEditFormData, value: newValue, marginPounds });
                        }} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" type="number" step="0.01" value={fireEditFormData.marginPercent || 0} onChange={(e) => {
                          const newMarginPercent = parseFloat(e.target.value) || 0;
                          const marginPounds = Math.round((fireEditFormData.value || 0) * newMarginPercent / 100);
                          setFireEditFormData({ ...fireEditFormData, marginPercent: newMarginPercent, marginPounds });
                        }} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" type="number" step="0.01" value={(fireEditFormData.marginPounds || 0) / 100} onChange={(e) => setFireEditFormData({ ...fireEditFormData, marginPounds: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-28 h-7 text-xs" type="date" value={fireEditFormData.dueOnSite?.split('T')[0] || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, dueOnSite: e.target.value ? new Date(e.target.value).toISOString() : null })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-16 h-7 text-xs" value={fireEditFormData.wjNumber || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, wjNumber: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-20 h-7 text-xs" value={fireEditFormData.customerRef || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, customerRef: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1"><Input className="w-24 h-7 text-xs" value={fireEditFormData.notes || ""} onChange={(e) => setFireEditFormData({ ...fireEditFormData, notes: e.target.value })} /></TableCell>
                        <TableCell className="px-2 py-1">
                          <div className="flex gap-0.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleFireSave} data-testid={`button-save-${entry.id}`}><Save className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleFireCancel} data-testid={`button-cancel-${entry.id}`}><X className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="font-medium px-2 py-1">{entry.company?.name || entry.customer}</TableCell>
                        <TableCell className="px-2 py-1">{entry.species}</TableCell>
                        <TableCell className="text-right px-2 py-1">{entry.quantity}</TableCell>
                        <TableCell className="text-right px-2 py-1">{entry.uptake}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.pricePerCube)}</TableCell>
                        <TableCell className="px-2 py-1"><Badge variant="outline" className="text-xs px-1 py-0">{entry.stage}</Badge></TableCell>
                        <TableCell className="text-right font-medium px-2 py-1">{formatCurrency(entry.value)}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatPercent(entry.marginPercent)}</TableCell>
                        <TableCell className="text-right px-2 py-1">{formatCurrency(entry.marginPounds)}</TableCell>
                        <TableCell className="px-2 py-1">{entry.dueOnSite ? format(new Date(entry.dueOnSite), "dd/MM/yy") : ""}</TableCell>
                        <TableCell className="px-2 py-1">{entry.wjNumber}</TableCell>
                        <TableCell className="px-2 py-1">{entry.customerRef}</TableCell>
                        <TableCell className="max-w-[120px] truncate px-2 py-1">{entry.notes}</TableCell>
                        <TableCell className="px-2 py-1">
                          <div className="flex gap-0.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleFireEdit(entry)} data-testid={`button-edit-${entry.id}`}><Edit className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => fireDeleteMutation.mutate(entry.id)} data-testid={`button-delete-${entry.id}`}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  if (isLoading || isLoadingFire) {
    return <div className="p-6">Loading sales funnel...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2" data-testid="heading-sales-funnel">Sales Funnel</h1>
        <p className="text-muted-foreground">Manage confirmed sales for DeckWright, Fire Retardant, and Fire Sales divisions by month</p>
      </div>

      <Card data-testid="card-deckwright">
        <CardHeader>
          <CardTitle>DeckWright Service Sales</CardTitle>
          <CardDescription>Track DeckWright sales by month</CardDescription>
        </CardHeader>
        <CardContent>
          {renderDeckwrightTable(groupedEntries.deckwright.current, "Current Month", currentMonth)}
          {renderDeckwrightTable(groupedEntries.deckwright.next, "Next Month", nextMonth)}
          {renderDeckwrightTable(groupedEntries.deckwright.following, "Following Month", followingMonth)}
        </CardContent>
      </Card>

      <Card data-testid="card-fr-treatment">
        <CardHeader>
          <CardTitle>FR Treatment</CardTitle>
          <CardDescription>Track Fire Retardant Treatment sales by month</CardDescription>
        </CardHeader>
        <CardContent>
          {renderFRTreatmentTable(groupedEntries.frTreatment.current, "Current Month", currentMonth)}
          {renderFRTreatmentTable(groupedEntries.frTreatment.next, "Next Month", nextMonth)}
          {renderFRTreatmentTable(groupedEntries.frTreatment.following, "Following Month", followingMonth)}
        </CardContent>
      </Card>

      <Card data-testid="card-fire-sales">
        <CardHeader>
          <CardTitle>Fire Sales</CardTitle>
          <CardDescription>Track Fire Sales by month</CardDescription>
        </CardHeader>
        <CardContent>
          {renderFireSalesTable(groupedFireEntries.current, "Current Month", currentMonth)}
          {renderFireSalesTable(groupedFireEntries.next, "Next Month", nextMonth)}
          {renderFireSalesTable(groupedFireEntries.following, "Following Month", followingMonth)}
        </CardContent>
      </Card>

      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent data-testid="dialog-link-to-deal">
          <DialogHeader>
            <DialogTitle>Link to Deal</DialogTitle>
            <DialogDescription>
              Select an existing deal to link. The deal will automatically move to Closed Won.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={selectedDealId || ""} onValueChange={setSelectedDealId}>
              <SelectTrigger data-testid="select-deal">
                <SelectValue placeholder="Select a deal" />
              </SelectTrigger>
              <SelectContent>
                {deals.filter(d => d.stage !== "closed_won" && d.stage !== "closed_lost").map((deal) => (
                  <SelectItem key={deal.id} value={deal.id}>
                    {deal.title} - {formatCurrency(deal.value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLinkDialog(false)} data-testid="button-cancel-link">
              Cancel
            </Button>
            <Button onClick={handleConfirmLink} disabled={!selectedDealId} data-testid="button-confirm-link">
              Link and Move to Closed Won
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent key={addDivision} className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto" data-testid="dialog-add-entry">
          <DialogHeader>
            <DialogTitle>Add {addDivision} Entry</DialogTitle>
            <DialogDescription>
              Create a new entry for {addDivision} - {format(new Date(addMonth + "-01"), "MMMM yyyy")}
            </DialogDescription>
          </DialogHeader>
          {addDivision === "Fire Sales" ? (
            <Form {...fireForm}>
              <form onSubmit={fireForm.handleSubmit(onFireSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={fireForm.control}
                    name="companyId"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Customer *</FormLabel>
                        <Popover open={companySearchOpen} onOpenChange={setCompanySearchOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                                data-testid="button-company-search"
                              >
                                {field.value
                                  ? companies.find((c) => c.id === field.value)?.name
                                  : "Select customer from accounts"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[600px] p-0">
                            <Command>
                              <CommandInput placeholder="Search companies..." />
                              <CommandList>
                                <CommandEmpty>No company found.</CommandEmpty>
                                <CommandGroup>
                                  {companies.map((company) => (
                                    <CommandItem
                                      key={company.id}
                                      value={company.name}
                                      onSelect={() => {
                                        fireForm.setValue("companyId", company.id);
                                        fireForm.setValue("customer", company.name);
                                        setCompanySearchOpen(false);
                                      }}
                                      data-testid={`company-option-${company.id}`}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          company.id === field.value ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {company.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="species"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Species *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-species">
                              <SelectValue placeholder="Select species" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Eucalyptus Ply">Eucalyptus Ply</SelectItem>
                            <SelectItem value="BF Eucalyptus core Ply">BF Eucalyptus core Ply</SelectItem>
                            <SelectItem value="Birch Ply">Birch Ply</SelectItem>
                            <SelectItem value="Pine Ply">Pine Ply</SelectItem>
                            <SelectItem value="Larch">Larch</SelectItem>
                            <SelectItem value="Cedar">Cedar</SelectItem>
                            <SelectItem value="Spruce">Spruce</SelectItem>
                            <SelectItem value="Pine">Pine</SelectItem>
                            <SelectItem value="Ash">Ash</SelectItem>
                            <SelectItem value="Accoya">Accoya</SelectItem>
                            <SelectItem value="Oak">Oak</SelectItem>
                            <SelectItem value="Thermo Pine">Thermo Pine</SelectItem>
                            <SelectItem value="Thermo Ash">Thermo Ash</SelectItem>
                            <SelectItem value="Thermo Ayous">Thermo Ayous</SelectItem>
                            <SelectItem value="Thermo Spruce">Thermo Spruce</SelectItem>
                            <SelectItem value="Thermo Tulipwood">Thermo Tulipwood</SelectItem>
                            <SelectItem value="Douglas Fir">Douglas Fir</SelectItem>
                            <SelectItem value="Thermo Radiata Pine">Thermo Radiata Pine</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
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
                            <SelectItem value="outstanding">Outstanding</SelectItem>
                            <SelectItem value="on-site">On-Site</SelectItem>
                            <SelectItem value="treated">Treated</SelectItem>
                            <SelectItem value="kilning">Kilning</SelectItem>
                            <SelectItem value="ready to collect">Ready to Collect</SelectItem>
                            <SelectItem value="invoiced">Invoiced</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity *</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" autoComplete="off" {...field} value={field.value || ""} onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)} data-testid="input-quantity" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="uptake"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Uptake</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" autoComplete="off" {...field} value={field.value || ""} onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)} data-testid="input-uptake" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="pricePerCube"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price per Cube (£) *</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            autoComplete="off"
                            value={field.value ? field.value / 100 : ""} 
                            onChange={(e) => field.onChange(e.target.value ? Math.round(parseFloat(e.target.value) * 100) : 0)} 
                            data-testid="input-price-per-cube" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Value (£) - Auto-calculated</FormLabel>
                        <FormControl>
                          <Input type="text" disabled value={formatCurrency(field.value || 0)} data-testid="input-value" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="marginPercent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Margin %</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" autoComplete="off" {...field} value={field.value || ""} onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)} data-testid="input-margin-percent" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="marginPounds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Margin £ - Auto-calculated</FormLabel>
                        <FormControl>
                          <Input type="text" disabled value={formatCurrency(field.value || 0)} data-testid="input-margin-pounds" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="dueOnSite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due On Site</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} value={field.value ? field.value.split('T')[0] : ""} onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} data-testid="input-due-on-site" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="wjNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>WJ Number</FormLabel>
                        <FormControl>
                          <Input placeholder="WJ#" {...field} value={field.value || ""} data-testid="input-wj-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="customerRef"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer Ref</FormLabel>
                        <FormControl>
                          <Input placeholder="Reference" {...field} value={field.value || ""} data-testid="input-customer-ref" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={fireForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Additional information..." {...field} value={field.value || ""} data-testid="input-notes" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)} data-testid="button-cancel-add">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={fireCreateMutation.isPending} data-testid="button-confirm-add">
                    {fireCreateMutation.isPending ? "Creating..." : "Create Entry"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {addDivision === "DeckWright" ? (
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="companyId"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Customer *</FormLabel>
                        <Popover open={companySearchOpen} onOpenChange={setCompanySearchOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                                data-testid="button-company-search"
                              >
                                {field.value
                                  ? companies.find((c) => c.id === field.value)?.name
                                  : "Select customer from accounts"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[600px] p-0">
                            <Command>
                              <CommandInput placeholder="Search companies..." />
                              <CommandList>
                                <CommandEmpty>No company found.</CommandEmpty>
                                <CommandGroup>
                                  {companies.map((company) => (
                                    <CommandItem
                                      key={company.id}
                                      value={company.name}
                                      onSelect={() => {
                                        form.setValue("companyId", company.id);
                                        form.setValue("customer", company.name);
                                        setCompanySearchOpen(false);
                                      }}
                                      data-testid={`company-option-${company.id}`}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          company.id === field.value ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {company.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="product"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-product">
                              <SelectValue placeholder="Select product" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Boards">Boards</SelectItem>
                            <SelectItem value="Service">Service</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                            <SelectItem value="outstanding">Outstanding</SelectItem>
                            <SelectItem value="on-site">On-Site</SelectItem>
                            <SelectItem value="anti-slipped">Anti-Slipped</SelectItem>
                            <SelectItem value="at thl">At THL</SelectItem>
                            <SelectItem value="ready to collect">Ready to Collect</SelectItem>
                            <SelectItem value="invoiced">Invoiced</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" autoComplete="off" {...field} value={field.value || ""} onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)} data-testid="input-quantity" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="pricePerLinearMeter"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price per LM (£)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            autoComplete="off"
                            value={field.value ? field.value / 100 : ""} 
                            onChange={(e) => field.onChange(e.target.value ? Math.round(parseFloat(e.target.value) * 100) : null)} 
                            data-testid="input-price-per-lm" 
                          />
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
                        <FormLabel>Value (£) - Auto-calculated</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            value={(field.value / 100).toFixed(2)} 
                            readOnly 
                            className="bg-muted" 
                            data-testid="input-value" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="marginPercent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Margin %</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            autoComplete="off"
                            value={field.value ?? ""} 
                            onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)} 
                            data-testid="input-margin-percent" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="marginPounds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Margin £ - Auto-calculated</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            value={field.value ? (field.value / 100).toFixed(2) : "0.00"} 
                            readOnly 
                            className="bg-muted" 
                            data-testid="input-margin-pounds" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dueOnSite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due On Site</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            value={field.value?.split('T')[0] || ""} 
                            onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} 
                            data-testid="input-due-on-site" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="treated"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Treated</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-treated">
                              <SelectValue placeholder="Select treatment" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="No">No</SelectItem>
                            <SelectItem value="UC2">UC2</SelectItem>
                            <SelectItem value="UC3">UC3</SelectItem>
                            <SelectItem value="UC4">UC4</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customerOrderNumber"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Customer Order Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Order #" {...field} value={field.value || ""} data-testid="input-customer-order-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Additional information..." {...field} value={field.value || ""} data-testid="input-notes" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">FR Treatment form - coming soon</p>
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)} data-testid="button-cancel-add">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-confirm-add">
                  {createMutation.isPending ? "Creating..." : "Create Entry"}
                </Button>
              </DialogFooter>
            </form>
          </Form>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}

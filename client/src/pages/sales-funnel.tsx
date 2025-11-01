import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Link as LinkIcon, Save, X, Edit } from "lucide-react";
import { format, addMonths, startOfMonth } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SalesFunnelEntry {
  id: string;
  division: string;
  customer: string;
  product: string | null;
  quantity: number | null;
  stage: string;
  value: number;
  marginPercent: number | null;
  marginValue: number | null;
  dueOnSite: string | null;
  notes: string | null;
  monthYear: string;
  uptake: number | null;
  pricePerCube: number | null;
  wjNumber: string | null;
  customerRef: string | null;
  kiln: string | null;
  pricePerLinearMeter: number | null;
  greenTreatmentTHL: string | null;
  treatmentPricePerM3: number | null;
  jobNumber: string | null;
  customerOrderNumber: string | null;
  dealId: string | null;
  createdAt: string;
  updatedAt: string;
  deal?: Deal | null;
}

interface Deal {
  id: string;
  title: string;
  value: number;
  stage: string;
}

export default function SalesFunnel() {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<SalesFunnelEntry>>({});
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkingEntryId, setLinkingEntryId] = useState<string | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addDivision, setAddDivision] = useState<"DeckWright" | "FR Treatment">("DeckWright");
  const [addMonth, setAddMonth] = useState<string>("");

  const { data: entries = [], isLoading } = useQuery<SalesFunnelEntry[]>({
    queryKey: ["/api/sales-funnel-entries"],
  });

  const { data: deals = [] } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
    staleTime: 0,
    refetchOnMount: true,
  });

  const currentMonth = format(startOfMonth(new Date()), "yyyy-MM");
  const nextMonth = format(addMonths(startOfMonth(new Date()), 1), "yyyy-MM");
  const followingMonth = format(addMonths(startOfMonth(new Date()), 2), "yyyy-MM");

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
      console.log("linkMutation.mutationFn called with:", { entryId, dealId });
      const res = await apiRequest("POST", `/api/sales-funnel-entries/${entryId}/link-to-deal`, { dealId });
      const result = await res.json();
      console.log("API request completed, result:", result);
      return result;
    },
    onSuccess: (data) => {
      console.log("linkMutation.onSuccess called with data:", data);
      queryClient.invalidateQueries({ queryKey: ["/api/sales-funnel-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      setShowLinkDialog(false);
      setLinkingEntryId(null);
      setSelectedDealId(null);
      toast({ title: "Entry linked to deal and moved to Closed Won" });
    },
    onError: (error) => {
      console.error("linkMutation.onError called with error:", error);
      toast({ 
        title: "Failed to link entry to deal",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<SalesFunnelEntry>) => {
      console.log("createMutation.mutationFn called with data:", data);
      const res = await apiRequest("POST", "/api/sales-funnel-entries", data);
      const result = await res.json();
      console.log("createMutation API response:", result);
      return result;
    },
    onSuccess: (data) => {
      console.log("createMutation.onSuccess called with:", data);
      queryClient.invalidateQueries({ queryKey: ["/api/sales-funnel-entries"] });
      setShowAddDialog(false);
      setEditFormData({});
      toast({ title: "Entry created successfully" });
    },
    onError: (error) => {
      console.error("createMutation.onError called with error:", error);
      toast({ 
        title: "Failed to create entry",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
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
    console.log("handleConfirmLink called", { linkingEntryId, selectedDealId });
    if (linkingEntryId && selectedDealId) {
      console.log("Calling linkMutation.mutate");
      linkMutation.mutate({ entryId: linkingEntryId, dealId: selectedDealId });
    } else {
      console.log("Missing required data:", { linkingEntryId, selectedDealId });
    }
  };

  const handleAddEntry = (monthYear: string, division: "DeckWright" | "FR Treatment") => {
    setAddDivision(division);
    setAddMonth(monthYear);
    setShowAddDialog(true);
    setEditFormData({ monthYear, division, stage: "Outstanding", value: 0 });
  };

  const handleCreateEntry = () => {
    console.log("handleCreateEntry called with editFormData:", editFormData);
    if (editFormData.customer && editFormData.stage) {
      console.log("Validation passed, calling createMutation.mutate");
      createMutation.mutate(editFormData);
    } else {
      console.log("Validation failed - customer or stage missing");
    }
  };

  const formatCurrency = (value: number | null) => {
    if (value === null) return "";
    return `£${(value / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatPercent = (value: number | null) => {
    if (value === null) return "";
    return `${(value / 100).toFixed(2)}%`;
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>£ per lm</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Margin %</TableHead>
                <TableHead>Margin £</TableHead>
                <TableHead>Due on Site</TableHead>
                <TableHead>Green Tmt THL</TableHead>
                <TableHead>Job #</TableHead>
                <TableHead>Customer Order #</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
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
                    {editingId === entry.id ? (
                      <>
                        <TableCell><Input className="w-32" value={editFormData.customer || ""} onChange={(e) => setEditFormData({ ...editFormData, customer: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-24" value={editFormData.product || ""} onChange={(e) => setEditFormData({ ...editFormData, product: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" value={editFormData.quantity || ""} onChange={(e) => setEditFormData({ ...editFormData, quantity: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" step="0.01" value={(editFormData.pricePerLinearMeter || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, pricePerLinearMeter: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-24" value={editFormData.stage || ""} onChange={(e) => setEditFormData({ ...editFormData, stage: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-24" type="number" step="0.01" value={(editFormData.value || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, value: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" step="0.01" value={(editFormData.marginPercent || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, marginPercent: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-24" type="number" step="0.01" value={(editFormData.marginValue || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, marginValue: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-32" type="date" value={editFormData.dueOnSite?.split('T')[0] || ""} onChange={(e) => setEditFormData({ ...editFormData, dueOnSite: e.target.value ? new Date(e.target.value).toISOString() : null })} /></TableCell>
                        <TableCell><Input className="w-20" value={editFormData.greenTreatmentTHL || ""} onChange={(e) => setEditFormData({ ...editFormData, greenTreatmentTHL: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" value={editFormData.jobNumber || ""} onChange={(e) => setEditFormData({ ...editFormData, jobNumber: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-32" value={editFormData.customerOrderNumber || ""} onChange={(e) => setEditFormData({ ...editFormData, customerOrderNumber: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-32" value={editFormData.notes || ""} onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })} /></TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" onClick={handleSave} data-testid={`button-save-${entry.id}`}><Save className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" onClick={handleCancel} data-testid={`button-cancel-${entry.id}`}><X className="h-4 w-4" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="font-medium">{entry.customer}</TableCell>
                        <TableCell>{entry.product}</TableCell>
                        <TableCell className="text-right">{entry.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(entry.pricePerLinearMeter)}</TableCell>
                        <TableCell>{entry.stage}</TableCell>
                        <TableCell className="text-right">{formatCurrency(entry.value)}</TableCell>
                        <TableCell className="text-right">{formatPercent(entry.marginPercent)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(entry.marginValue)}</TableCell>
                        <TableCell>{entry.dueOnSite ? format(new Date(entry.dueOnSite), "dd/MM/yyyy") : ""}</TableCell>
                        <TableCell>{entry.greenTreatmentTHL}</TableCell>
                        <TableCell>{entry.jobNumber}</TableCell>
                        <TableCell>{entry.customerOrderNumber}</TableCell>
                        <TableCell className="max-w-xs truncate">{entry.notes}</TableCell>
                        <TableCell>
                          <div className="flex gap-2 items-center justify-end">
                            {entry.deal && (
                              <Badge variant="secondary" className="text-xs" data-testid={`badge-linked-${entry.id}`}>
                                Linked: {entry.deal.title}
                              </Badge>
                            )}
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" onClick={() => handleEdit(entry)} data-testid={`button-edit-${entry.id}`}><Edit className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => handleLinkToDeal(entry.id)} data-testid={`button-link-${entry.id}`}><LinkIcon className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(entry.id)} data-testid={`button-delete-${entry.id}`}><Trash2 className="h-4 w-4" /></Button>
                            </div>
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Uptake</TableHead>
                <TableHead>£ per Cube</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Margin %</TableHead>
                <TableHead>Margin Value</TableHead>
                <TableHead>Due on Site</TableHead>
                <TableHead>WJ No.</TableHead>
                <TableHead>Customer Ref</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Kiln</TableHead>
                <TableHead className="text-right">Actions</TableHead>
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
                        <TableCell><Input className="w-32" value={editFormData.customer || ""} onChange={(e) => setEditFormData({ ...editFormData, customer: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-24" value={editFormData.product || ""} onChange={(e) => setEditFormData({ ...editFormData, product: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" value={editFormData.quantity || ""} onChange={(e) => setEditFormData({ ...editFormData, quantity: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" value={editFormData.uptake || ""} onChange={(e) => setEditFormData({ ...editFormData, uptake: parseInt(e.target.value) || 0 })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" step="0.01" value={(editFormData.pricePerCube || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, pricePerCube: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-24" value={editFormData.stage || ""} onChange={(e) => setEditFormData({ ...editFormData, stage: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-24" type="number" step="0.01" value={(editFormData.value || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, value: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-20" type="number" step="0.01" value={(editFormData.marginPercent || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, marginPercent: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-24" type="number" step="0.01" value={(editFormData.marginValue || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, marginValue: Math.round(parseFloat(e.target.value) * 100) })} /></TableCell>
                        <TableCell><Input className="w-32" type="date" value={editFormData.dueOnSite?.split('T')[0] || ""} onChange={(e) => setEditFormData({ ...editFormData, dueOnSite: e.target.value ? new Date(e.target.value).toISOString() : null })} /></TableCell>
                        <TableCell><Input className="w-20" value={editFormData.wjNumber || ""} onChange={(e) => setEditFormData({ ...editFormData, wjNumber: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-32" value={editFormData.customerRef || ""} onChange={(e) => setEditFormData({ ...editFormData, customerRef: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-32" value={editFormData.notes || ""} onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" value={editFormData.kiln || ""} onChange={(e) => setEditFormData({ ...editFormData, kiln: e.target.value })} /></TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" onClick={handleSave} data-testid={`button-save-${entry.id}`}><Save className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" onClick={handleCancel} data-testid={`button-cancel-${entry.id}`}><X className="h-4 w-4" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="font-medium">{entry.customer}</TableCell>
                        <TableCell>{entry.product}</TableCell>
                        <TableCell className="text-right">{entry.quantity}</TableCell>
                        <TableCell className="text-right">{entry.uptake}</TableCell>
                        <TableCell className="text-right">{formatCurrency(entry.pricePerCube)}</TableCell>
                        <TableCell>{entry.stage}</TableCell>
                        <TableCell className="text-right">{formatCurrency(entry.value)}</TableCell>
                        <TableCell className="text-right">{formatPercent(entry.marginPercent)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(entry.marginValue)}</TableCell>
                        <TableCell>{entry.dueOnSite ? format(new Date(entry.dueOnSite), "dd/MM/yyyy") : ""}</TableCell>
                        <TableCell>{entry.wjNumber}</TableCell>
                        <TableCell>{entry.customerRef}</TableCell>
                        <TableCell className="max-w-xs truncate">{entry.notes}</TableCell>
                        <TableCell>{entry.kiln}</TableCell>
                        <TableCell>
                          <div className="flex gap-2 items-center justify-end">
                            {entry.deal && (
                              <Badge variant="secondary" className="text-xs" data-testid={`badge-linked-${entry.id}`}>
                                Linked: {entry.deal.title}
                              </Badge>
                            )}
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" onClick={() => handleEdit(entry)} data-testid={`button-edit-${entry.id}`}><Edit className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => handleLinkToDeal(entry.id)} data-testid={`button-link-${entry.id}`}><LinkIcon className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(entry.id)} data-testid={`button-delete-${entry.id}`}><Trash2 className="h-4 w-4" /></Button>
                            </div>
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

  if (isLoading) {
    return <div className="p-6">Loading sales funnel...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2" data-testid="heading-sales-funnel">Sales Funnel</h1>
        <p className="text-muted-foreground">Manage confirmed sales for DeckWright and Fire Retardant divisions by month</p>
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

      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent data-testid="dialog-link-to-deal">
          <DialogHeader>
            <DialogTitle>Link to Deal</DialogTitle>
            <DialogDescription>
              Select an existing deal to link. The deal will automatically move to Closed Won.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={selectedDealId || ""} onValueChange={(value) => {
              console.log("Select onValueChange called with:", value);
              setSelectedDealId(value);
            }}>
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
        <DialogContent className="sm:max-w-[500px]" data-testid="dialog-add-entry">
          <DialogHeader>
            <DialogTitle>Add Sales Funnel Entry</DialogTitle>
            <DialogDescription>
              Create a new entry for {addDivision} - {format(new Date(addMonth + "-01"), "MMMM yyyy")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">Customer *</label>
              <Input value={editFormData.customer || ""} onChange={(e) => setEditFormData({ ...editFormData, customer: e.target.value })} data-testid="input-customer" />
            </div>
            <div>
              <label className="text-sm font-medium">Product</label>
              <Input value={editFormData.product || ""} onChange={(e) => setEditFormData({ ...editFormData, product: e.target.value })} data-testid="input-product" />
            </div>
            <div>
              <label className="text-sm font-medium">Stage *</label>
              <Input value={editFormData.stage || ""} onChange={(e) => setEditFormData({ ...editFormData, stage: e.target.value })} placeholder="Outstanding, Invoiced, On-Site, etc." data-testid="input-stage" />
            </div>
            <div>
              <label className="text-sm font-medium">Value (£) *</label>
              <Input type="number" step="0.01" value={(editFormData.value || 0) / 100} onChange={(e) => setEditFormData({ ...editFormData, value: Math.round(parseFloat(e.target.value) * 100) })} data-testid="input-value" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)} data-testid="button-cancel-add">
              Cancel
            </Button>
            <Button onClick={handleCreateEntry} disabled={!editFormData.customer || !editFormData.stage} data-testid="button-confirm-add">
              Create Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

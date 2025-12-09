import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Download,
  Building2,
  User,
  Calendar,
  FileText,
  Loader2,
  Briefcase,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useParams, useSearch } from "wouter";
import { format } from "date-fns";
import { DivisionBadge } from "@/components/division-badge";
import type { Quote, QuoteLineItem, Company, Contact, Product, InsertQuoteLineItem, Deal } from "@shared/schema";
import { WJ_DIVISIONS } from "@shared/constants";

type QuoteWithRelations = Quote & {
  company: Company | null;
  contact: Contact | null;
  lineItems?: QuoteLineItem[];
};

export default function QuoteEditor() {
  const params = useParams<{ id: string }>();
  const isNew = !params.id || params.id === "new";
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();

  // Parse dealId from URL query params (e.g., /quotes/new?dealId=123)
  const urlDealId = useMemo(() => {
    const searchParams = new URLSearchParams(searchString);
    return searchParams.get('dealId') || '';
  }, [searchString]);

  const [division, setDivision] = useState<string>("WJ Components");
  const [companyId, setCompanyId] = useState<string>("");
  const [contactId, setContactId] = useState<string>("");
  const [dealId, setDealId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [introduction, setIntroduction] = useState("");
  const [terms, setTerms] = useState("");
  const [validDays, setValidDays] = useState(30);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [vatRate, setVatRate] = useState(20);
  const [lineItems, setLineItems] = useState<(QuoteLineItem | InsertQuoteLineItem)[]>([]);
  const [isAddLineDialogOpen, setIsAddLineDialogOpen] = useState(false);

  const { data: quote, isLoading: quoteLoading } = useQuery<QuoteWithRelations>({
    queryKey: ["/api/quotes", params.id],
    enabled: !isNew,
    queryFn: async () => {
      const response = await fetch(`/api/quotes/${params.id}`, { credentials: 'include' });
      if (!response.ok) throw new Error("Failed to fetch quote");
      return response.json();
    },
  });

  // Fetch the deal if creating a quote from a deal
  const { data: linkedDeal } = useQuery<Deal>({
    queryKey: ["/api/deals", urlDealId],
    enabled: isNew && !!urlDealId,
    queryFn: async () => {
      const response = await fetch(`/api/deals/${urlDealId}`, { credentials: 'include' });
      if (!response.ok) throw new Error("Failed to fetch deal");
      return response.json();
    },
  });

  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products", division],
    queryFn: async () => {
      const response = await fetch(`/api/products?division=${division}`, { credentials: 'include' });
      if (!response.ok) throw new Error("Failed to fetch products");
      return response.json();
    },
    enabled: !!division,
  });

  // When editing an existing quote, load its data
  useEffect(() => {
    if (quote && !isNew) {
      setDivision(quote.division);
      setCompanyId(quote.companyId || "");
      setContactId(quote.contactId || "");
      setDealId(quote.dealId || "");
      setTitle(quote.title || "");
      setIntroduction(quote.introduction || "");
      setTerms(quote.terms || "");
      setValidDays(30);
      setDiscountPercent(quote.discountPercent || 0);
      setVatRate(quote.vatRate || 20);
      setLineItems(quote.lineItems || []);
    }
  }, [quote, isNew]);

  // When creating from a deal, pre-fill the deal's company/contact/division
  useEffect(() => {
    if (linkedDeal && isNew) {
      setDealId(linkedDeal.id);
      if (linkedDeal.companyId) setCompanyId(linkedDeal.companyId);
      if (linkedDeal.contactId) setContactId(linkedDeal.contactId);
      if (linkedDeal.division) setDivision(linkedDeal.division);
      setTitle(`Quote for ${linkedDeal.title}`);
    }
  }, [linkedDeal, isNew]);

  const filteredContacts = contacts?.filter(c => 
    !companyId || c.companyId?.toString() === companyId
  ).sort((a, b) => {
    const nameA = `${a.firstName || ''} ${a.lastName || ''}`.toLowerCase();
    const nameB = `${b.firstName || ''} ${b.lastName || ''}`.toLowerCase();
    return nameA.localeCompare(nameB);
  }) || [];

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isNew) {
        return await apiRequest("POST", "/api/quotes", data);
      } else {
        return await apiRequest("PATCH", `/api/quotes/${params.id}`, data);
      }
    },
    onSuccess: async (response) => {
      const savedQuote = await response.json();
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      // If the quote is linked to a deal, invalidate deal queries to reflect stage change and show new quote
      if (dealId) {
        queryClient.invalidateQueries({ queryKey: ["/api/deals", dealId] });
        queryClient.invalidateQueries({ queryKey: ["/api/deals", dealId, "quotes"] });
        queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      }
      toast({
        title: "Success",
        description: isNew ? (dealId ? "Quote created and opportunity moved to Quoted stage" : "Quote created successfully") : "Quote saved successfully",
      });
      if (isNew) {
        setLocation(`/quotes/${savedQuote.id}/edit`);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addLineItemMutation = useMutation({
    mutationFn: async (data: InsertQuoteLineItem) => {
      return await apiRequest("POST", `/api/quotes/${params.id}/line-items`, data);
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", params.id] });
      setIsAddLineDialogOpen(false);
      toast({
        title: "Success",
        description: "Line item added",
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

  const deleteLineItemMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/quote-line-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", params.id] });
      toast({
        title: "Success",
        description: "Line item removed",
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

  const handleSave = () => {
    if (!title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a quote title",
        variant: "destructive",
      });
      return;
    }

    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + validDays);

    saveMutation.mutate({
      division,
      companyId: companyId || null,
      contactId: contactId || null,
      dealId: dealId || null,
      title,
      introduction,
      terms,
      validUntil: validUntil.toISOString(),
      discountPercent,
      vatRate,
      status: "draft",
    });
  };

  const formatCurrency = (pence: number) => {
    return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const calculateTotals = () => {
    const displayItems = isNew ? lineItems : (quote?.lineItems || []);
    const subtotal = displayItems.reduce((sum, item) => sum + (item.lineTotal || 0), 0);
    const discountAmount = discountPercent ? Math.round(subtotal * (discountPercent / 100)) : 0;
    const afterDiscount = subtotal - discountAmount;
    const vatAmount = Math.round(afterDiscount * (vatRate / 100));
    const total = afterDiscount + vatAmount;
    return { subtotal, discountAmount, vatAmount, total };
  };

  const totals = calculateTotals();

  if (!isNew && quoteLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/crm/quotes")} data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold" data-testid="heading-quote-editor">
              {isNew ? "New Quote" : `Quote ${quote?.quoteNumber}`}
            </h1>
            {!isNew && quote && (
              <div className="flex items-center gap-2 mt-1">
                <DivisionBadge division={quote.division} />
                <Badge variant={quote.status === "draft" ? "secondary" : "default"}>
                  {quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
                </Badge>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isNew && (
            <Button 
              variant="outline" 
              onClick={() => window.open(`/api/quotes/${params.id}/pdf`, '_blank')}
              data-testid="button-download-pdf"
            >
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          )}
          <Button onClick={handleSave} disabled={saveMutation.isPending} data-testid="button-save-quote">
            {saveMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Quote
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quote Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Division</Label>
                  <Select value={division} onValueChange={setDivision} disabled={!isNew}>
                    <SelectTrigger data-testid="select-division">
                      <SelectValue placeholder="Select division" />
                    </SelectTrigger>
                    <SelectContent>
                      {WJ_DIVISIONS.map((div) => (
                        <SelectItem key={div} value={div}>{div}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Quote Title *</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Deck Treatment Package"
                    data-testid="input-title"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Company</Label>
                  <Select 
                    value={companyId || "none"} 
                    onValueChange={(val: string) => { 
                      setCompanyId(val === "none" ? "" : val); 
                      setContactId(""); 
                    }}
                  >
                    <SelectTrigger data-testid="select-company">
                      <SelectValue placeholder="Select company" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {(companies || []).sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contact</Label>
                  <Select 
                    value={contactId || "none"} 
                    onValueChange={(val: string) => setContactId(val === "none" ? "" : val)} 
                    disabled={!companyId}
                  >
                    <SelectTrigger data-testid="select-contact">
                      <SelectValue placeholder={companyId ? "Select contact" : "Select company first"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {filteredContacts.map((c) => (
                        <SelectItem key={c.id} value={c.id.toString()}>
                          {`${c.firstName || ''} ${c.lastName || ''}`.trim() || c.email || 'Unknown'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Introduction (visible on quote)</Label>
                <Textarea
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  placeholder="Add an introduction to display on the quote..."
                  rows={3}
                  data-testid="textarea-introduction"
                />
              </div>

              <div className="space-y-2">
                <Label>Terms & Conditions</Label>
                <Textarea
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  placeholder="Add terms and conditions..."
                  rows={2}
                  data-testid="textarea-terms"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <CardTitle className="text-lg">Line Items</CardTitle>
              <Button
                size="sm"
                onClick={() => setIsAddLineDialogOpen(true)}
                disabled={isNew}
                data-testid="button-add-line-item"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </CardHeader>
            <CardContent>
              {isNew ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-3" />
                  <p>Save the quote first to add line items</p>
                </div>
              ) : (quote?.lineItems || []).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-3" />
                  <p>No line items yet</p>
                  <p className="text-sm">Click "Add Item" to start building your quote</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(quote?.lineItems || []).map((item) => (
                      <TableRow key={item.id} data-testid={`row-line-item-${item.id}`}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.description}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell>{item.unitOfMeasure || "each"}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(item.lineTotal)}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              if (confirm("Remove this line item?")) {
                                deleteLineItemMutation.mutate(item.id);
                              }
                            }}
                            data-testid={`button-delete-line-item-${item.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pricing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Valid for (days)</Label>
                <Input
                  type="number"
                  value={validDays}
                  onChange={(e) => setValidDays(parseInt(e.target.value) || 30)}
                  min={1}
                  max={365}
                  data-testid="input-valid-days"
                />
              </div>

              <div className="space-y-2">
                <Label>Discount (%)</Label>
                <Input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                  min={0}
                  max={100}
                  step={0.5}
                  data-testid="input-discount"
                />
              </div>

              <div className="space-y-2">
                <Label>VAT Rate (%)</Label>
                <Input
                  type="number"
                  value={vatRate}
                  onChange={(e) => setVatRate(parseFloat(e.target.value) || 20)}
                  min={0}
                  max={100}
                  step={0.5}
                  data-testid="input-vat-rate"
                />
              </div>

              <Separator />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(totals.subtotal)}</span>
                </div>
                {discountPercent > 0 && (
                  <div className="flex justify-between text-destructive">
                    <span>Discount ({discountPercent}%)</span>
                    <span>-{formatCurrency(totals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">VAT ({vatRate}%)</span>
                  <span>{formatCurrency(totals.vatAmount)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-base">
                  <span>Total</span>
                  <span>{formatCurrency(totals.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {!isNew && quote?.company && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Customer</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{quote.company.name}</span>
                </div>
                {quote.contact && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {quote.contact.firstName} {quote.contact.lastName}
                    </span>
                  </div>
                )}
                {quote.validUntil && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      Valid until {format(new Date(quote.validUntil as string | Date), "dd MMM yyyy")}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <AddLineItemDialog
        open={isAddLineDialogOpen}
        onOpenChange={setIsAddLineDialogOpen}
        products={products || []}
        quoteId={params.id || ""}
        onAdd={(item) => addLineItemMutation.mutate(item)}
        isPending={addLineItemMutation.isPending}
      />
    </div>
  );
}

function AddLineItemDialog({
  open,
  onOpenChange,
  products,
  quoteId,
  onAdd,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  quoteId: string;
  onAdd: (item: InsertQuoteLineItem) => void;
  isPending: boolean;
}) {
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [description, setDescription] = useState("");
  const [quantityStr, setQuantityStr] = useState("1");
  const [unitPriceStr, setUnitPriceStr] = useState("");
  const [unitOfMeasure, setUnitOfMeasure] = useState("each");
  const [isCustom, setIsCustom] = useState(false);

  const quantity = parseFloat(quantityStr) || 0;
  const unitPricePence = Math.round((parseFloat(unitPriceStr) || 0) * 100);

  useEffect(() => {
    if (selectedProduct && !isCustom) {
      const product = products.find(p => p.id === selectedProduct);
      if (product) {
        setDescription(product.name);
        setUnitPriceStr(((product.basePrice || 0) / 100).toFixed(2));
        setUnitOfMeasure(product.unitOfMeasure || "each");
      }
    }
  }, [selectedProduct, products, isCustom]);

  const handleAdd = () => {
    onAdd({
      quoteId,
      productId: isCustom ? null : selectedProduct || null,
      description,
      quantity,
      unitPrice: unitPricePence,
      unitOfMeasure,
      lineTotal: Math.round(quantity * unitPricePence),
      pricingSource: isCustom ? "manual" : "price_list",
      sortOrder: 0,
    });
    
    setSelectedProduct("");
    setDescription("");
    setQuantityStr("1");
    setUnitPriceStr("");
    setUnitOfMeasure("each");
    setIsCustom(false);
  };

  const formatCurrency = (pence: number) => {
    return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Line Item</DialogTitle>
          <DialogDescription>
            Select a product from the catalogue or add a custom item.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant={isCustom ? "outline" : "default"}
              size="sm"
              onClick={() => setIsCustom(false)}
              data-testid="button-product-item"
            >
              From Catalogue
            </Button>
            <Button
              variant={isCustom ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setIsCustom(true);
                setSelectedProduct("");
              }}
              data-testid="button-custom-item"
            >
              Custom Item
            </Button>
          </div>

          {!isCustom && (
            <div className="space-y-2">
              <Label>Product</Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger data-testid="select-product">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      <div className="flex items-center justify-between gap-4">
                        <span>{product.name}</span>
                        {product.basePrice && (
                          <span className="text-muted-foreground">{formatCurrency(product.basePrice)}</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Item description"
              data-testid="input-item-description"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={quantityStr}
                onChange={(e) => setQuantityStr(e.target.value)}
                placeholder="1"
                data-testid="input-quantity"
              />
            </div>
            <div className="space-y-2">
              <Label>Unit</Label>
              <Select value={unitOfMeasure} onValueChange={setUnitOfMeasure}>
                <SelectTrigger data-testid="select-unit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="each">each</SelectItem>
                  <SelectItem value="m²">m²</SelectItem>
                  <SelectItem value="m">m</SelectItem>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="litre">litre</SelectItem>
                  <SelectItem value="hour">hour</SelectItem>
                  <SelectItem value="day">day</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Unit Price (£)</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={unitPriceStr}
                onChange={(e) => setUnitPriceStr(e.target.value)}
                placeholder="0.00"
                data-testid="input-unit-price"
              />
            </div>
          </div>

          <div className="flex justify-between items-center pt-2 border-t">
            <span className="text-muted-foreground">Line Total</span>
            <span className="text-lg font-semibold">{formatCurrency(Math.round(quantity * unitPricePence))}</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-add-item">
            Cancel
          </Button>
          <Button
            onClick={handleAdd}
            disabled={isPending || !description}
            data-testid="button-confirm-add-item"
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Add Item
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

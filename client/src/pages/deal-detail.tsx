import { useState, useEffect, useRef } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDealSchema } from "@shared/schema";
import type { Deal, Company, Contact, User, InsertDeal, Activity, DealDocument, QuoteWithRelations, DealStageHistory } from "@shared/schema";
import { format } from "date-fns";
import { 
  ArrowLeft, 
  Building2, 
  User as UserIcon, 
  Calendar, 
  PoundSterling,
  FileText,
  Edit,
  Phone,
  Mail,
  MapPin,
  Upload,
  Trash2,
  Plus,
  Download,
  History,
  CircleCheck,
  Circle
} from "lucide-react";
import { WJ_DIVISIONS } from "@shared/constants";
import { DivisionBadge } from "@/components/division-badge";

const DEAL_STAGES = [
  { value: "leads", label: "Leads" },
  { value: "qualified", label: "Qualified" },
  { value: "quoted", label: "Quoted" },
  { value: "closed_won", label: "Closed Won" },
  { value: "closed_lost", label: "Closed Lost" },
];

const ACTIVITY_TYPES = [
  { value: "meeting", label: "Meeting" },
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "site_visit", label: "Site Visit" },
];

export default function DealDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch deal details
  const { data: deal, isLoading: dealLoading } = useQuery<Deal>({
    queryKey: ["/api/deals", id],
    queryFn: async () => {
      const response = await fetch(`/api/deals/${id}`);
      if (!response.ok) {
        throw new Error("Deal not found");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch companies for the edit form
  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  // Fetch contacts for the edit form
  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  // Fetch users for owner selection
  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  // Fetch activities for this deal
  const { data: activities } = useQuery<Activity[]>({
    queryKey: ["/api/activities", { dealId: id }],
    queryFn: async () => {
      const response = await fetch(`/api/activities?dealId=${id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch activities");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch documents for this deal
  const { data: documents } = useQuery<DealDocument[]>({
    queryKey: ["/api/deals", id, "documents"],
    queryFn: async () => {
      const response = await fetch(`/api/deals/${id}/documents`);
      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch quotes linked to this deal
  const { data: dealQuotes } = useQuery<QuoteWithRelations[]>({
    queryKey: ["/api/deals", id, "quotes"],
    queryFn: async () => {
      const response = await fetch(`/api/deals/${id}/quotes`);
      if (!response.ok) {
        throw new Error("Failed to fetch quotes");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Fetch stage history for this deal
  const { data: stageHistory } = useQuery<Array<DealStageHistory & { changedBy?: User | null }>>({
    queryKey: ["/api/deals", id, "stage-history"],
    queryFn: async () => {
      const response = await fetch(`/api/deals/${id}/stage-history`);
      if (!response.ok) {
        throw new Error("Failed to fetch stage history");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Get company and contact details
  const company = companies?.find((c) => c.id === deal?.companyId);
  const contact = contacts?.find((c) => c.id === deal?.contactId);
  const owner = users?.find((u) => u.id === deal?.ownerId);

  const form = useForm<InsertDeal>({
    resolver: zodResolver(insertDealSchema),
    defaultValues: {
      title: deal?.title || "",
      value: deal?.value || 0,
      stage: deal?.stage || "leads",
      division: deal?.division || null,
      companyId: deal?.companyId || null,
      contactId: deal?.contactId || null,
      ownerId: deal?.ownerId || user?.id || null,
      expectedCloseDate: deal?.expectedCloseDate || null,
      notes: deal?.notes || "",
    },
  });

  // Update form when deal data loads
  useEffect(() => {
    if (deal) {
      form.reset({
        title: deal.title,
        value: deal.value,
        stage: deal.stage,
        division: deal.division,
        companyId: deal.companyId,
        contactId: deal.contactId,
        ownerId: deal.ownerId,
        expectedCloseDate: deal.expectedCloseDate,
        notes: deal.notes || "",
      });
    }
  }, [deal, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: InsertDeal) => {
      return await apiRequest("PUT", `/api/deals/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/deals", id] });
      await queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      setIsEditDialogOpen(false);
      toast({
        title: "Success",
        description: "Deal updated successfully",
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

  const onSubmit = (data: InsertDeal) => {
    updateMutation.mutate(data);
  };

  // File upload functionality
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedDocumentType, setSelectedDocumentType] = useState("quotation");

  const DOCUMENT_TYPES = [
    { value: "quotation", label: "Quotation" },
    { value: "purchase-order", label: "Purchase Order" },
    { value: "inspection", label: "Inspection Report" },
    { value: "contract", label: "Contract" },
    { value: "other", label: "Other" },
  ];

  const deleteDocumentMutation = useMutation({
    mutationFn: async (docId: string) => {
      return await apiRequest("DELETE", `/api/deals/${id}/documents/${docId}`, {});
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/deals", id, "documents"] });
      toast({
        title: "Success",
        description: "Document deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete document",
        variant: "destructive",
      });
    },
  });

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleDeleteDocument = (docId: string) => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      deleteDocumentMutation.mutate(docId);
    }
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !deal) return;

    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "Error",
        description: "File size must be less than 10MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      // Create form data to send file to backend
      const formData = new FormData();
      formData.append("file", file);
      formData.append("documentType", selectedDocumentType);

      // Upload file via backend
      const response = await fetch(`/api/deals/${id}/documents/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }

      const newDocument = await response.json();
      
      // Update documents cache
      queryClient.setQueryData(["/api/deals", id, "documents"], (prev: DealDocument[] | undefined) => [
        ...(prev || []),
        newDocument,
      ]);
      
      toast({
        title: "Success",
        description: "Document uploaded successfully",
      });
    } catch (error: any) {
      console.error("Error uploading file:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to upload file",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };


  if (dealLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <p className="text-lg text-muted-foreground mb-4">Deal not found</p>
        <Button onClick={() => setLocation("/crm/deals")} data-testid="button-back-to-deals">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Deals
        </Button>
      </div>
    );
  }

  const stageInfo = DEAL_STAGES.find((s) => s.value === deal.stage);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/crm/deals")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-deal-title">{deal.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" data-testid="badge-stage">{stageInfo?.label}</Badge>
              {deal.division && <DivisionBadge division={deal.division} />}
            </div>
          </div>
        </div>
        <Button onClick={() => setIsEditDialogOpen(true)} data-testid="button-edit">
          <Edit className="mr-2 h-4 w-4" />
          Edit Deal
        </Button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Deal Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Deal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Value</p>
                  <div className="flex items-center gap-1">
                    <PoundSterling className="h-4 w-4 text-muted-foreground" />
                    <p className="text-lg font-semibold" data-testid="text-value">
                      £{deal.value.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Stage</p>
                  <p className="text-lg font-semibold">{stageInfo?.label}</p>
                </div>
              </div>

              {deal.expectedCloseDate && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Expected Close Date</p>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <p>{format(new Date(deal.expectedCloseDate), "PPP")}</p>
                  </div>
                </div>
              )}

              {deal.notes && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm whitespace-pre-wrap">{deal.notes}</p>
                </div>
              )}

              {owner && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Owner</p>
                  <div className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                    <p>{owner.firstName} {owner.lastName}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activities */}
          <Card>
            <CardHeader>
              <CardTitle>Related Activities</CardTitle>
            </CardHeader>
            <CardContent>
              {!activities || activities.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No activities logged for this deal
                </p>
              ) : (
                <div className="space-y-3">
                  {activities.map((activity) => {
                    const activityType = ACTIVITY_TYPES.find((t) => t.value === activity.type);
                    return (
                      <div
                        key={activity.id}
                        className="flex items-start gap-3 p-3 rounded-md border"
                        data-testid={`activity-${activity.id}`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className="text-xs">
                              {activityType?.label}
                            </Badge>
                            <p className="text-sm font-medium">{activity.title}</p>
                          </div>
                          {activity.description && (
                            <p className="text-sm text-muted-foreground">{activity.description}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(activity.activityDate), "PPp")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stage Journey */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Stage Journey
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!stageHistory || stageHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No stage history recorded
                </p>
              ) : (
                <div className="relative" data-testid="stage-journey-timeline">
                  {/* Timeline line */}
                  <div className="absolute left-3 top-3 bottom-3 w-0.5 bg-border" />
                  
                  <div className="space-y-4">
                    {stageHistory.map((history, index) => {
                      const stageInfo = DEAL_STAGES.find((s) => s.value === history.stage);
                      const isCurrentStage = deal?.stage === history.stage;
                      const isLast = index === stageHistory.length - 1;
                      
                      return (
                        <div
                          key={history.id}
                          className="relative flex gap-4 pl-8"
                          data-testid={`stage-history-${history.id}`}
                        >
                          {/* Timeline node */}
                          <div className="absolute left-0 top-0.5">
                            {isCurrentStage ? (
                              <CircleCheck className="h-6 w-6 text-primary" />
                            ) : (
                              <Circle className={`h-6 w-6 ${isLast ? "text-muted-foreground" : "text-muted-foreground/50"}`} />
                            )}
                          </div>
                          
                          <div className="flex-1 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge 
                                variant={isCurrentStage ? "default" : "secondary"}
                                className={isCurrentStage ? "" : "opacity-70"}
                              >
                                {stageInfo?.label || history.stage}
                              </Badge>
                              {isCurrentStage && (
                                <span className="text-xs text-primary font-medium">Current</span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {format(new Date(history.changedAt), "PPp")}
                              {history.changedBy && (
                                <span className="ml-1">
                                  by {history.changedBy.firstName} {history.changedBy.lastName}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Related Info */}
        <div className="space-y-6">
          {/* Company Card */}
          {company && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Company</CardTitle>
              </CardHeader>
              <CardContent>
                <Link href={`/companies/${company.id}`}>
                  <div className="hover-elevate active-elevate-2 p-3 rounded-md cursor-pointer" data-testid="link-company">
                    <div className="flex items-start gap-3">
                      <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{company.name}</p>
                        {company.industry && (
                          <p className="text-xs text-muted-foreground">{company.industry}</p>
                        )}
                        {company.website && (
                          <p className="text-xs text-muted-foreground truncate mt-1">
                            {company.website}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Contact Card */}
          {contact && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Contact</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                    <p className="font-medium">{contact.firstName} {contact.lastName}</p>
                  </div>
                  {contact.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <a href={`mailto:${contact.email}`} className="text-sm text-muted-foreground hover:underline">
                        {contact.email}
                      </a>
                    </div>
                  )}
                  {contact.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <a href={`tel:${contact.phone}`} className="text-sm text-muted-foreground hover:underline">
                        {contact.phone}
                      </a>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Documents Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelected}
                accept=".pdf,.doc,.docx,.xls,.xlsx"
                data-testid="input-file-upload"
              />
              
              {documents && documents.length > 0 ? (
                <div className="space-y-3">
                  {documents.map((doc) => {
                    const docType = DOCUMENT_TYPES.find((t) => t.value === doc.documentType);
                    return (
                      <div key={doc.id} className="flex items-start gap-3 p-3 rounded-md border">
                        <FileText className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className="text-xs flex-shrink-0">
                              {docType?.label || doc.documentType}
                            </Badge>
                          </div>
                          <p className="font-medium text-sm truncate" data-testid={`text-document-name-${doc.id}`}>
                            {doc.fileName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {doc.fileSize && `${(doc.fileSize / 1024).toFixed(0)} KB`}
                            {doc.uploadedAt && (
                              <span> • Uploaded {format(new Date(doc.uploadedAt), "PPp")}</span>
                            )}
                          </p>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => window.open(`/api/deals/${id}/documents/${doc.id}/download`, "_blank")}
                            data-testid={`button-download-document-${doc.id}`}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteDocument(doc.id)}
                            disabled={deleteDocumentMutation.isPending}
                            data-testid={`button-delete-document-${doc.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Select value={selectedDocumentType} onValueChange={setSelectedDocumentType}>
                      <SelectTrigger data-testid="select-document-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleUploadClick}
                      disabled={isUploading}
                      data-testid="button-upload-document"
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {isUploading ? "Uploading..." : "Upload"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No documents attached to this deal yet
                  </p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={selectedDocumentType} onValueChange={setSelectedDocumentType}>
                      <SelectTrigger data-testid="select-document-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleUploadClick}
                      disabled={isUploading}
                      data-testid="button-upload-document"
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {isUploading ? "Uploading..." : "Upload"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quotes Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Quotes</CardTitle>
              <Link href={`/quotes/new?dealId=${id}`}>
                <Button variant="outline" size="sm" data-testid="button-create-quote">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Quote
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {dealQuotes && dealQuotes.length > 0 ? (
                <div className="space-y-3">
                  {dealQuotes.map((quote) => (
                    <Link key={quote.id} href={`/quotes/${quote.id}/edit`}>
                      <div className="flex items-start gap-3 p-3 rounded-md border hover-elevate cursor-pointer" data-testid={`quote-${quote.id}`}>
                        <FileText className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge 
                              variant={quote.status === "accepted" ? "default" : quote.status === "sent" ? "secondary" : "outline"}
                              className="text-xs"
                            >
                              {quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
                            </Badge>
                            <p className="font-medium text-sm truncate">{quote.quoteNumber}</p>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">{quote.title}</p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <span>£{((quote.total || 0) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
                            {quote.createdAt && (
                              <span>• {format(new Date(quote.createdAt), "dd MMM yyyy")}</span>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            window.open(`/api/quotes/${quote.id}/pdf`, "_blank");
                          }}
                          data-testid={`button-download-quote-pdf-${quote.id}`}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No quotes created for this opportunity yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Deal</DialogTitle>
            <DialogDescription>
              Update deal information and details
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deal Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Q1 2024 Contract" {...field} data-testid="input-edit-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Value (£) *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="50000"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-edit-value"
                        />
                      </FormControl>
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
                          <SelectTrigger data-testid="select-edit-stage">
                            <SelectValue placeholder="Select stage" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DEAL_STAGES.map((stage) => (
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
              </div>

              <FormField
                control={form.control}
                name="division"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Division</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || undefined}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-division">
                          <SelectValue placeholder="Select division" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {WJ_DIVISIONS.map((div) => (
                          <SelectItem key={div} value={div}>
                            {div}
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
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || undefined}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-company">
                          <SelectValue placeholder="Select company" />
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
                name="contactId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || undefined}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-contact">
                          <SelectValue placeholder="Select contact" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {contacts?.map((contact) => (
                          <SelectItem key={contact.id} value={contact.id}>
                            {contact.firstName} {contact.lastName}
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
                name="ownerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Owner</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || undefined}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-owner">
                          <SelectValue placeholder="Select owner" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users?.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.firstName} {user.lastName}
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
                name="expectedCloseDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expected Close Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""}
                        onChange={(e) => {
                          const dateValue = e.target.value ? new Date(e.target.value) : null;
                          field.onChange(dateValue);
                        }}
                        data-testid="input-edit-close-date"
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
                      <Textarea
                        placeholder="Additional notes about this deal"
                        className="min-h-[100px]"
                        {...field}
                        value={field.value || ""}
                        data-testid="textarea-edit-notes"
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
                  onClick={() => setIsEditDialogOpen(false)}
                  data-testid="button-cancel-edit"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMutation.isPending} data-testid="button-submit-edit">
                  {updateMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

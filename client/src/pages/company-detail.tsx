import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Building2, Mail, Phone, MapPin, Globe, Users, Briefcase, Calendar, FileText, PoundSterling, Plus, TrendingUp, Edit, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import type { Company, Contact, Deal, Activity, CompanyFile, InsertCompany } from "@shared/schema";
import { DivisionBadge } from "@/components/division-badge";
import { insertCompanySchema } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { WJ_DIVISIONS } from "@shared/constants";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  rectIntersection,
  closestCenter,
  CollisionDetection,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SpendingMetrics } from "@/components/spending-metrics";

const DEAL_STAGES = [
  { value: "qualified", label: "Qualified" },
  { value: "quoted", label: "Quoted" },
  { value: "closed_won", label: "Closed Won" },
  { value: "closed_lost", label: "Closed Lost" },
];

interface CompanyDetails {
  company: Company;
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
  files: CompanyFile[];
}

function DraggableDealCard({ deal }: { deal: Deal }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: deal.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      className="hover-elevate cursor-move" 
      data-testid={`deal-card-${deal.id}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-2 mb-2 flex-wrap">
          <h4 className="font-medium text-sm truncate" data-testid={`deal-title-${deal.id}`}>
            {deal.title}
          </h4>
          <DivisionBadge division={deal.division} />
        </div>
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1">
            <PoundSterling className="h-3 w-3 text-muted-foreground" />
            <span className="font-medium" data-testid={`text-deal-value-${deal.id}`}>
              £{deal.value.toLocaleString()}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DroppableStageColumn({ 
  stage, 
  children 
}: { 
  stage: string; 
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage,
  });

  return (
    <div 
      ref={setNodeRef}
      className={`space-y-3 min-h-[200px] ${isOver ? 'bg-accent/20 rounded-lg' : ''}`}
      data-testid={`drop-zone-${stage}`}
    >
      {children}
    </div>
  );
}

export default function CompanyDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const { toast } = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Custom collision detection: prioritize droppable columns
  const customCollisionDetection: CollisionDetection = (args) => {
    const droppableContainers = args.droppableContainers.filter((container) => 
      DEAL_STAGES.some((stage) => stage.value === container.id)
    );
    
    const droppableCollisions = rectIntersection({
      ...args,
      droppableContainers,
    });
    
    if (droppableCollisions.length > 0) {
      return [droppableCollisions[0]];
    }
    
    return closestCenter(args);
  };

  const { data: details, isLoading } = useQuery<CompanyDetails>({
    queryKey: ["/api/companies", id, "details"],
    queryFn: async () => {
      const response = await fetch(`/api/companies/${id}/details`);
      if (!response.ok) {
        throw new Error("Failed to fetch company details");
      }
      return response.json();
    },
    enabled: !!id,
  });

  const updateStageMutation = useMutation({
    mutationFn: async ({ dealId, stage }: { dealId: string; stage: string }) => {
      return await apiRequest("PUT", `/api/deals/${dealId}`, { stage });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/companies", id, "details"] });
      toast({
        title: "Success",
        description: "Deal stage updated",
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

  const form = useForm<InsertCompany>({
    resolver: zodResolver(insertCompanySchema.partial()),
    defaultValues: {
      name: "",
      industry: "",
      website: "",
      phone: "",
      address: "",
      notes: "",
      division: undefined,
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<InsertCompany>) => {
      return await apiRequest("PUT", `/api/companies/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies", id, "details"] });
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setIsEditDialogOpen(false);
      toast({
        title: "Success",
        description: "Company updated successfully",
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

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/companies/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({
        title: "Success",
        description: "Company deleted successfully",
      });
      setLocation("/crm/companies");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (details?.company && isEditDialogOpen && !form.formState.isDirty) {
    form.reset({
      name: details.company.name,
      industry: details.company.industry || "",
      website: details.company.website || "",
      phone: details.company.phone || "",
      address: details.company.address || "",
      notes: details.company.notes || "",
      division: details.company.division || undefined,
    });
  }

  const onSubmit = (data: InsertCompany) => {
    updateMutation.mutate(data);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const deal = details?.deals.find((d) => d.id === event.active.id);
    if (deal) {
      setActiveDeal(deal);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDeal(null);

    if (!over) return;

    const dealId = active.id as string;
    const activeDeal = details?.deals.find((d) => d.id === dealId);
    
    if (!activeDeal) return;
    
    let targetStage: string | null = null;
    
    if (DEAL_STAGES.some((s) => s.value === over.id)) {
      targetStage = over.id as string;
    } else if (over.data?.current?.sortable?.containerId) {
      targetStage = over.data.current.sortable.containerId as string;
    }
    
    if (targetStage && activeDeal.stage !== targetStage) {
      updateStageMutation.mutate({ dealId, stage: targetStage });
    }
  };

  const getStageDeals = (stage: string) => {
    return details?.deals.filter((deal) => deal.stage === stage) || [];
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!details) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-muted-foreground">Company not found</p>
        <Button className="mt-4" onClick={() => setLocation("/crm/companies")}>
          Back to Companies
        </Button>
      </div>
    );
  }

  const { company, contacts, deals, activities, files } = details;

  // Calculate deals summary
  const openDeals = deals.filter(d => d.stage === 'qualified' || d.stage === 'quoted');
  const wonDeals = deals.filter(d => d.stage === 'closed_won');
  const openTotal = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const wonTotal = wonDeals.reduce((sum, deal) => sum + deal.value, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/crm/companies")}
          data-testid="button-back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold" data-testid="heading-company-name">
            {company.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {company.industry || "No industry specified"}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setIsEditDialogOpen(true)}
          data-testid="button-edit-company"
        >
          <Edit className="h-4 w-4 mr-2" />
          Edit Company
        </Button>
        <Button
          variant="outline"
          onClick={() => setIsDeleteAlertOpen(true)}
          data-testid="button-delete-company"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-4">
          <CardTitle className="text-lg font-medium">Company Information</CardTitle>
          {company.division && <DivisionBadge division={company.division} />}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {company.phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Phone</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-company-phone">
                    {company.phone}
                  </p>
                </div>
              </div>
            )}
            {company.address && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Address</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-company-address">
                    {company.address}
                  </p>
                </div>
              </div>
            )}
            {company.website && (
              <div className="flex items-start gap-3">
                <Globe className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Website</p>
                  <a
                    href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                    data-testid="link-company-website"
                  >
                    {company.website}
                  </a>
                </div>
              </div>
            )}
          </div>
          {company.notes && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium mb-2">Notes</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-company-notes">
                {company.notes}
              </p>
            </div>
          )}
          {deals.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium mb-3">Deals Summary</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Open Deals</p>
                    <p className="text-lg font-semibold text-primary" data-testid="text-open-total">
                      £{openTotal.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {openDeals.length} deal{openDeals.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <PoundSterling className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Closed Won</p>
                    <p className="text-lg font-semibold text-green-600 dark:text-green-500" data-testid="text-won-total">
                      £{wonTotal.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {wonDeals.length} deal{wonDeals.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <SpendingMetrics company={company} />

      <Tabs defaultValue="contacts" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="contacts" data-testid="tab-contacts">
            <Users className="h-4 w-4 mr-2" />
            Contacts ({contacts.length})
          </TabsTrigger>
          <TabsTrigger value="deals" data-testid="tab-deals">
            <Briefcase className="h-4 w-4 mr-2" />
            Deals ({deals.length})
          </TabsTrigger>
          <TabsTrigger value="activities" data-testid="tab-activities">
            <Calendar className="h-4 w-4 mr-2" />
            Activities ({activities.length})
          </TabsTrigger>
          <TabsTrigger value="analytics" data-testid="tab-analytics">
            <TrendingUp className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="files" data-testid="tab-files">
            <FileText className="h-4 w-4 mr-2" />
            Files ({files.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4 mt-6">
          {contacts.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No contacts found for this company</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contacts.map((contact: Contact) => (
                <Card key={contact.id} data-testid={`card-contact-${contact.id}`}>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {contact.firstName} {contact.lastName}
                    </CardTitle>
                    {contact.position && (
                      <p className="text-sm text-muted-foreground">{contact.position}</p>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {contact.email && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <a href={`mailto:${contact.email}`} className="text-primary hover:underline" data-testid={`link-contact-email-${contact.id}`}>
                          {contact.email}
                        </a>
                      </div>
                    )}
                    {contact.phone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span data-testid={`text-contact-phone-${contact.id}`}>{contact.phone}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="deals" className="space-y-4 mt-6">
          {deals.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No deals found for this company</p>
              </CardContent>
            </Card>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={customCollisionDetection}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {DEAL_STAGES.map((stage) => {
                  const stageDeals = getStageDeals(stage.value);
                  const stageTotal = stageDeals.reduce((sum, deal) => sum + deal.value, 0);
                  
                  return (
                    <div key={stage.value} data-testid={`stage-column-${stage.value}`}>
                      <Card>
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <CardTitle className="text-sm font-medium">
                              {stage.label}
                            </CardTitle>
                            <Badge variant="secondary">{stageDeals.length}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1" data-testid={`text-stage-total-${stage.value}`}>
                            £{stageTotal.toLocaleString()}
                          </p>
                        </CardHeader>
                        <CardContent>
                          <SortableContext 
                            id={stage.value}
                            items={stageDeals.map((d) => d.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <DroppableStageColumn stage={stage.value}>
                              {stageDeals.length === 0 ? (
                                <p className="text-xs text-muted-foreground text-center py-4">
                                  No deals
                                </p>
                              ) : (
                                stageDeals.map((deal) => (
                                  <DraggableDealCard key={deal.id} deal={deal} />
                                ))
                              )}
                            </DroppableStageColumn>
                          </SortableContext>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
              <DragOverlay>
                {activeDeal ? <DraggableDealCard deal={activeDeal} /> : null}
              </DragOverlay>
            </DndContext>
          )}
        </TabsContent>

        <TabsContent value="activities" className="space-y-4 mt-6">
          <div className="flex justify-end mb-4">
            <Button 
              onClick={() => setLocation(`/activities?companyId=${company.id}&openDialog=1`)}
              data-testid="button-log-activity"
            >
              <Plus className="mr-2 h-4 w-4" />
              Log Activity
            </Button>
          </div>
          {activities.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No activities found for this company</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {activities.map((activity: Activity) => (
                <Card key={activity.id} data-testid={`card-activity-${activity.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-4">
                    <div className="flex-1">
                      <CardTitle className="text-base mb-2" data-testid={`activity-title-${activity.id}`}>
                        {activity.title}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{activity.type}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(activity.activityDate), "PPP")}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  {activity.description && (
                    <CardContent>
                      <p className="text-sm whitespace-pre-wrap">{activity.description}</p>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4 mt-6">
          <CompanyAnalytics companyId={id!} />
        </TabsContent>

        <TabsContent value="files" className="space-y-4 mt-6">
          {files.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No files found for this company</p>
                <Button className="mt-4" data-testid="button-upload-file">
                  <FileText className="mr-2 h-4 w-4" />
                  Upload File
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {files.map((file: CompanyFile) => (
                <Card key={file.id} data-testid={`card-file-${file.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-2">
                    <div className="flex-1">
                      <CardTitle className="text-base">{file.fileName}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Uploaded {file.createdAt && format(new Date(file.createdAt), "PPP")}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {(file.fileSize / 1024).toFixed(1)} KB
                    </Badge>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{file.fileType}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" data-testid={`button-download-${file.id}`}>
                        Download
                      </Button>
                      <Button size="sm" variant="destructive" data-testid={`button-delete-${file.id}`}>
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Company</DialogTitle>
            <DialogDescription>
              Update the company information
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Acme Corporation" {...field} data-testid="input-edit-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="01234 567890" {...field} value={field.value || ""} data-testid="input-edit-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="industry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industry</FormLabel>
                      <FormControl>
                        <Input placeholder="Manufacturing" {...field} value={field.value || ""} data-testid="input-edit-industry" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com" {...field} value={field.value || ""} data-testid="input-edit-website" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="123 Main Street, City, Postcode" {...field} value={field.value || ""} data-testid="textarea-edit-address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Additional notes about this company" {...field} value={field.value || ""} data-testid="textarea-edit-notes" />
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

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Company</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this company? This action cannot be undone.
              All associated contacts, deals, and activities will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Company"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface MonthlyTrend {
  bucketStart: string;
  bucketEnd: string;
  label: string;
  calls: number;
  meetings: number;
  interactions: number;
  closedWonPounds: number;
  funnelPounds: number;
  fireFunnelPounds: number;
  totalRevenuePounds: number;
  marginPounds?: number;
  marginPercent?: number;
}

interface ActivityRevenueData {
  scope: 'organization' | 'company';
  range: {
    from: string;
    to: string;
    granularity: 'day' | 'week' | 'month';
  };
  activity: {
    totalCalls: number;
    totalMeetings: number;
    totalInteractions: number;
    averagePerBucket: number;
    latestBucketDelta: number;
  };
  revenue: {
    closedWonPounds: number;
    funnelPounds: number;
    fireFunnelPounds: number;
    totalRevenuePounds: number;
    marginPounds?: number;
    marginPercent?: number;
    averagePerBucket: number;
  };
  trends: MonthlyTrend[];
}

interface CompanyAnalyticsProps {
  companyId: string;
}

function CompanyAnalytics({ companyId }: CompanyAnalyticsProps) {
  const { data: analytics, isLoading, error } = useQuery<ActivityRevenueData>({
    queryKey: [`/api/analytics/activity-revenue?companyId=${companyId}`],
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-destructive">Failed to load analytics</p>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) return null;

  const { activity, revenue, trends } = analytics;

  return (
    <div className="space-y-4" data-testid="analytics-container">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Interactions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-interactions">
              {activity.totalInteractions.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {activity.totalCalls} calls, {activity.totalMeetings} meetings
            </p>
            {activity.latestBucketDelta !== 0 && (
              <p className={`text-xs mt-1 ${activity.latestBucketDelta > 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                {activity.latestBucketDelta > 0 ? '+' : ''}{activity.latestBucketDelta} vs previous period
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <PoundSterling className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-revenue">
              £{revenue.totalRevenuePounds.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg £{Math.round(revenue.averagePerBucket).toLocaleString()} per period
            </p>
            {revenue.marginPounds !== undefined && (
              <p className="text-xs text-muted-foreground mt-1">
                Margin: £{Math.round(revenue.marginPounds).toLocaleString()} ({revenue.marginPercent?.toFixed(1)}%)
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue per Interaction</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-revenue-per-interaction">
              £{activity.totalInteractions > 0 
                ? Math.round(revenue.totalRevenuePounds / activity.totalInteractions).toLocaleString()
                : '0'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Efficiency metric
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trends Table */}
      {trends && trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Activity & Revenue Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-3 text-left font-medium">Period</th>
                      <th className="p-3 text-right font-medium">Calls</th>
                      <th className="p-3 text-right font-medium">Meetings</th>
                      <th className="p-3 text-right font-medium">Total</th>
                      <th className="p-3 text-right font-medium">Revenue</th>
                      <th className="p-3 text-right font-medium">Per Interaction</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trends.map((trend: MonthlyTrend, idx: number) => (
                      <tr key={idx} className="border-b last:border-0" data-testid={`row-trend-${idx}`}>
                        <td className="p-3 font-medium">{trend.label}</td>
                        <td className="p-3 text-right text-muted-foreground">{trend.calls}</td>
                        <td className="p-3 text-right text-muted-foreground">{trend.meetings}</td>
                        <td className="p-3 text-right font-medium">{trend.interactions}</td>
                        <td className="p-3 text-right font-medium">£{Math.round(trend.totalRevenuePounds).toLocaleString()}</td>
                        <td className="p-3 text-right text-muted-foreground">
                          £{trend.interactions > 0 ? Math.round(trend.totalRevenuePounds / trend.interactions).toLocaleString() : '0'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {revenue.closedWonPounds > 0 && (
              <div className="mt-4 text-xs text-muted-foreground space-y-1">
                <p>Revenue breakdown:</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>Closed Won: £{Math.round(revenue.closedWonPounds).toLocaleString()}</div>
                  <div>Sales Funnel: £{Math.round(revenue.funnelPounds).toLocaleString()}</div>
                  <div>Fire Funnel: £{Math.round(revenue.fireFunnelPounds).toLocaleString()}</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {trends.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">No activity or revenue data available for the selected period</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { Plus, TrendingUp, PoundSterling, Calendar, LayoutGrid, List } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Deal, Company, Contact, User, InsertDeal } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDealSchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  pointerWithin,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  closestCenter,
  CollisionDetection,
  rectIntersection,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { WJ_DIVISIONS } from "@shared/constants";
import { DivisionBadge } from "@/components/division-badge";

const DEAL_STAGES = [
  { value: "leads", label: "Leads" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal", label: "Proposal" },
  { value: "quoted", label: "Quoted" },
  { value: "negotiation", label: "Negotiation" },
  { value: "closed_won", label: "Closed Won" },
  { value: "closed_lost", label: "Closed Lost" },
];

function DraggableDealCard({ 
  deal, 
  companyName, 
  ownerName 
}: { 
  deal: Deal; 
  companyName: string | null; 
  ownerName: string | null;
}) {
  const [, setLocation] = useLocation();
  const [wasDragged, setWasDragged] = useState(false);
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

  // Track when dragging starts and ends
  useEffect(() => {
    if (isDragging) {
      setWasDragged(true);
    } else if (wasDragged) {
      // Drag just ended - reset flag after a short delay
      const timer = setTimeout(() => {
        setWasDragged(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isDragging, wasDragged]);

  const handleClick = (e: React.MouseEvent) => {
    // Prevent navigation if we just dragged
    if (wasDragged) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    setLocation(`/deals/${deal.id}`);
  };

  return (
    <Card 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      className="hover-elevate cursor-pointer relative" 
      data-testid={`deal-card-${deal.id}`}
      onClick={handleClick}
    >
      <div {...listeners} className="absolute top-2 right-2 p-1 cursor-move hover-elevate rounded z-10" data-testid={`drag-handle-${deal.id}`}>
        <LayoutGrid className="h-4 w-4 text-muted-foreground" />
      </div>
      <CardContent className="p-4 pr-10">
        <div className="flex items-start gap-2 mb-2 flex-wrap">
          <h4 className="font-medium text-sm truncate" data-testid={`deal-title-${deal.id}`}>
            {deal.title}
          </h4>
          <DivisionBadge division={deal.division} />
        </div>
        {companyName && (
          <p className="text-xs text-muted-foreground mb-2 truncate">
            {companyName}
          </p>
        )}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1">
            <PoundSterling className="h-3 w-3 text-muted-foreground" />
            <span className="font-medium">£{deal.value.toLocaleString()}</span>
          </div>
          {ownerName && (
            <span className="text-muted-foreground truncate max-w-[100px]">
              {ownerName}
            </span>
          )}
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
      className={`space-y-3 min-h-[400px] ${isOver ? 'bg-accent/20' : ''}`}
      data-testid={`drop-zone-${stage}`}
    >
      {children}
    </div>
  );
}


export default function Deals() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const { toast} = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Custom collision detection: prioritize droppable columns over sortable items
  const customCollisionDetection: CollisionDetection = (args) => {
    // First, check for column droppables using rectIntersection
    const droppableContainers = args.droppableContainers.filter((container) => 
      DEAL_STAGES.some((stage) => stage.value === container.id)
    );
    
    const droppableCollisions = rectIntersection({
      ...args,
      droppableContainers,
    });
    
    // If we have droppable collisions, return the first (best) one
    if (droppableCollisions.length > 0) {
      return [droppableCollisions[0]];
    }
    
    // Fall back to checking sortable items within columns
    return closestCenter(args);
  };

  const { data: deals, isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const form = useForm<InsertDeal>({
    resolver: zodResolver(insertDealSchema),
    defaultValues: {
      title: "",
      value: 0,
      stage: "leads",
      companyId: "",
      contactId: "",
      ownerId: user?.id || "",
      expectedCloseDate: null,
      notes: "",
    },
  });

  // Watch the selected company and contact to filter and validate
  const selectedCompanyId = form.watch("companyId");
  const selectedContactId = form.watch("contactId");

  // Sort companies alphabetically
  const sortedCompanies = companies?.slice().sort((a, b) => 
    a.name.localeCompare(b.name)
  ) || [];

  // Filter contacts by selected company and sort alphabetically
  const filteredContacts = contacts
    ?.filter(contact => !selectedCompanyId || contact.companyId === selectedCompanyId)
    .sort((a, b) => {
      const aName = `${a.firstName} ${a.lastName}`;
      const bName = `${b.firstName} ${b.lastName}`;
      return aName.localeCompare(bName);
    }) || [];

  // Create combobox options
  const companyOptions: ComboboxOption[] = sortedCompanies.map(company => ({
    value: company.id,
    label: company.name,
  }));

  const contactOptions: ComboboxOption[] = filteredContacts.map(contact => ({
    value: contact.id,
    label: `${contact.firstName} ${contact.lastName}`,
  }));

  // Auto-clear contact if it's no longer in the filtered list
  useEffect(() => {
    if (selectedContactId && !filteredContacts.some(c => c.id === selectedContactId)) {
      form.setValue("contactId", "");
    }
  }, [selectedContactId, filteredContacts, form]);

  const createMutation = useMutation({
    mutationFn: async (data: InsertDeal) => {
      const response = await apiRequest("POST", "/api/deals", data);
      return await response.json() as Deal;
    },
    onSuccess: async (newDeal: Deal) => {
      // Wait for cache invalidation to complete before redirecting
      await queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Deal created successfully - redirecting to deal details",
      });
      // Redirect to deal detail page after cache is updated
      setLocation(`/deals/${newDeal.id}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateStageMutation = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      return await apiRequest("PUT", `/api/deals/${id}`, { stage });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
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

  const getStageDeals = (stage: string) => {
    return deals?.filter((deal) => deal.stage === stage) || [];
  };

  const getCompanyName = (companyId: string | null) => {
    if (!companyId) return null;
    return companies?.find((c) => c.id === companyId)?.name ?? null;
  };

  const getOwnerName = (ownerId: string | null) => {
    if (!ownerId) return null;
    const owner = users?.find((u) => u.id === ownerId);
    return (owner?.firstName && owner?.lastName ? `${owner.firstName} ${owner.lastName}` : owner?.email) ?? null;
  };

  const onSubmit = (data: InsertDeal) => {
    const submitData = {
      ...data,
      companyId: data.companyId || null,
      contactId: data.contactId || null,
      ownerId: data.ownerId || null,
    };
    createMutation.mutate(submitData);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const deal = deals?.find((d) => d.id === event.active.id);
    if (deal) {
      setActiveDeal(deal);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDeal(null);

    if (!over) return;

    const dealId = active.id as string;
    const activeDeal = deals?.find((d) => d.id === dealId);
    
    if (!activeDeal) return;
    
    // Get target stage - check droppable first, then sortable container
    let targetStage: string | null = null;
    
    // If over.id is a stage value (from droppable), use it directly
    if (DEAL_STAGES.some((s) => s.value === over.id)) {
      targetStage = over.id as string;
    }
    // Otherwise, try to get from sortable container ID
    else if (over.data?.current?.sortable?.containerId) {
      targetStage = over.data.current.sortable.containerId as string;
    }
    
    if (targetStage && activeDeal.stage !== targetStage) {
      updateStageMutation.mutate({ id: dealId, stage: targetStage });
    }
  };

  const filteredDeals = selectedStage 
    ? deals?.filter((deal) => deal.stage === selectedStage) 
    : deals;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="heading-deals">Deals Pipeline</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track and manage your sales opportunities
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-1 border rounded-md">
            <Button
              variant={viewMode === "kanban" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("kanban")}
              data-testid="button-view-kanban"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              data-testid="button-view-list"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-deal">
            <Plus className="mr-2 h-4 w-4" />
            Add Deal
          </Button>
        </div>
      </div>

      {viewMode === "list" && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          <Button
            variant={selectedStage === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedStage(null)}
            data-testid="filter-all"
          >
            All
          </Button>
          {DEAL_STAGES.map((stage) => (
            <Button
              key={stage.value}
              variant={selectedStage === stage.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedStage(stage.value)}
              data-testid={`filter-${stage.value}`}
            >
              {stage.label}
            </Button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-24" />
              </CardHeader>
              <CardContent className="space-y-3">
                {[1, 2].map((j) => (
                  <div key={j} className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : viewMode === "kanban" ? (
        <DndContext
          sensors={sensors}
          collisionDetection={customCollisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-visible">
            {DEAL_STAGES.map((stage) => {
              const stageDeals = getStageDeals(stage.value);
              const stageValue = stageDeals.reduce((sum, deal) => sum + deal.value, 0);

              return (
                <Card key={stage.value} className="flex-shrink-0 w-72" data-testid={`stage-column-${stage.value}`}>
                  <CardHeader className="space-y-1">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{stage.label}</CardTitle>
                      <Badge variant="secondary">{stageDeals.length}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      £{stageValue.toLocaleString()}
                    </p>
                  </CardHeader>
                  <DroppableStageColumn stage={stage.value}>
                    <SortableContext 
                      id={stage.value}
                      items={stageDeals.map((d) => d.id)} 
                      strategy={verticalListSortingStrategy}
                    >
                      {stageDeals.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-8">
                          Drop deals here
                        </p>
                      ) : (
                        stageDeals.map((deal) => (
                          <DraggableDealCard
                            key={deal.id}
                            deal={deal}
                            companyName={getCompanyName(deal.companyId)}
                            ownerName={getOwnerName(deal.ownerId)}
                          />
                        ))
                      )}
                    </SortableContext>
                  </DroppableStageColumn>
                </Card>
              );
            })}
          </div>
          <DragOverlay>
            {activeDeal ? (
              <Card className="w-80 opacity-90 cursor-grabbing">
                <CardContent className="p-4">
                  <h4 className="font-medium text-sm mb-2 truncate">
                    {activeDeal.title}
                  </h4>
                  {activeDeal.companyId && (
                    <p className="text-xs text-muted-foreground mb-2 truncate">
                      {getCompanyName(activeDeal.companyId)}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1">
                      <PoundSterling className="h-3 w-3 text-muted-foreground" />
                      <span className="font-medium">£{activeDeal.value.toLocaleString()}</span>
                    </div>
                    {activeDeal.ownerId && (
                      <span className="text-muted-foreground truncate max-w-[100px]">
                        {getOwnerName(activeDeal.ownerId)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {DEAL_STAGES.filter((s) => !selectedStage || s.value === selectedStage).map((stage) => {
            const stageDeals = getStageDeals(stage.value);
            const stageValue = stageDeals.reduce((sum, deal) => sum + deal.value, 0);

            return (
              <Card key={stage.value}>
                <CardHeader className="space-y-1">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{stage.label}</CardTitle>
                    <Badge variant="secondary">{stageDeals.length}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    £{stageValue.toLocaleString()}
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {stageDeals.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      No deals in this stage
                    </p>
                  ) : (
                    stageDeals.map((deal) => (
                      <Card key={deal.id} className="hover-elevate" data-testid={`deal-card-${deal.id}`}>
                        <CardContent className="p-4">
                          <h4 className="font-medium text-sm mb-2 truncate" data-testid={`deal-title-${deal.id}`}>
                            {deal.title}
                          </h4>
                          {deal.companyId && (
                            <p className="text-xs text-muted-foreground mb-2 truncate">
                              {getCompanyName(deal.companyId)}
                            </p>
                          )}
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1">
                              <PoundSterling className="h-3 w-3 text-muted-foreground" />
                              <span className="font-medium">£{deal.value.toLocaleString()}</span>
                            </div>
                            {deal.ownerId && (
                              <span className="text-muted-foreground truncate max-w-[100px]">
                                {getOwnerName(deal.ownerId)}
                              </span>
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

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create Deal</DialogTitle>
            <DialogDescription>
              Add a new deal to your pipeline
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
                      <Input placeholder="Q1 2024 Contract" {...field} data-testid="input-title" />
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
                      <FormLabel>Value ($) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="50000" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-value"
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
                          <SelectTrigger data-testid="select-stage">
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
                    <FormLabel>WJ Division</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-division">
                          <SelectValue placeholder="Select a division" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {WJ_DIVISIONS.map((division) => (
                          <SelectItem key={division} value={division}>
                            {division}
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
                    <FormControl>
                      <Combobox
                        options={companyOptions}
                        value={field.value || ""}
                        onValueChange={field.onChange}
                        placeholder="Select a company"
                        searchPlaceholder="Search companies..."
                        emptyText="No company found."
                        data-testid="select-company"
                      />
                    </FormControl>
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
                    <FormControl>
                      <Combobox
                        options={contactOptions}
                        value={field.value || ""}
                        onValueChange={field.onChange}
                        placeholder={selectedCompanyId ? "Select a contact" : "Select a company first"}
                        searchPlaceholder="Search contacts..."
                        emptyText={selectedCompanyId ? "No contacts found for this company." : "Please select a company first."}
                        disabled={!selectedCompanyId}
                        data-testid="select-contact"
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
                  {createMutation.isPending ? "Creating..." : "Create Deal"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

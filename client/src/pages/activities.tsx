import { useState, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Badge } from "@/components/ui/badge";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Plus, Calendar as CalendarIcon, Phone, Video, MapPin, Building2, User, Pencil, Search, X } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Activity, Company, Contact, Deal, InsertActivity, User as UserType } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertActivitySchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";

const ACTIVITY_TYPES = [
  { value: "meeting", label: "Meeting", icon: Video },
  { value: "call", label: "Call", icon: Phone },
  { value: "visit", label: "Site Visit", icon: MapPin },
];

export default function Activities() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [selectedType, setSelectedType] = useState<string>("call");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const hasProcessedParams = useRef(false);

  const { data: activities, isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: deals } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const { data: users } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });

  const form = useForm<InsertActivity>({
    resolver: zodResolver(insertActivitySchema),
    defaultValues: {
      type: "meeting",
      title: "",
      description: "",
      activityDate: new Date(),
      companyId: undefined,
      contactId: null,
      dealId: null,
      userId: user?.id || null,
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
      form.setValue("contactId", null);
    }
  }, [selectedContactId, filteredContacts, form]);

  const createMutation = useMutation({
    mutationFn: async (data: InsertActivity) => {
      const response = await apiRequest("POST", "/api/activities", data);
      return await response.json();
    },
    onSuccess: (newActivity: Activity) => {
      // Optimistically update cache with new activity
      queryClient.setQueryData(["/api/activities"], (old: Activity[] | undefined) => {
        return old ? [newActivity, ...old] : [newActivity];
      });
      
      // Also invalidate recent activities and company details
      queryClient.invalidateQueries({ queryKey: ["/api/activities/recent"] });
      if (newActivity.companyId) {
        queryClient.invalidateQueries({ queryKey: ["/api/companies", newActivity.companyId, "details"] });
      }
      
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Activity logged successfully",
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

  // Auto-populate company when contact is selected
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "contactId") {
        if (value.contactId) {
          // Contact selected - align company with contact's company
          const selectedContact = contacts?.find(c => c.id === value.contactId);
          if (selectedContact?.companyId) {
            form.setValue("companyId", selectedContact.companyId);
          } else {
            // Contact has no company - clear companyId to prevent mismatch and show warning
            form.setValue("companyId", undefined as any);
            toast({
              title: "Notice",
              description: "This contact is not linked to a company. Please select a company manually if needed.",
              variant: "default",
            });
          }
        }
        // If contactId is cleared, don't automatically clear companyId
        // User might want activity linked to company without specific contact
      }
    });
    return () => subscription.unsubscribe();
  }, [form, contacts, toast]);

  // Handle query params for pre-selecting company and auto-opening dialog
  useEffect(() => {
    if (hasProcessedParams.current || !search || !companies) return;
    
    const searchParams = new URLSearchParams(search);
    const companyId = searchParams.get('companyId');
    const openDialog = searchParams.get('openDialog');
    
    if (openDialog === '1' && companyId) {
      hasProcessedParams.current = true;
      
      // Auto-open dialog with company preselected
      setIsCreateDialogOpen(true);
      form.reset({
        type: "meeting",
        title: "",
        description: "",
        activityDate: new Date(),
        companyId: companyId,
        contactId: null,
        dealId: null,
        userId: user?.id || null,
      });
      
      // Clear query params
      window.history.replaceState({}, '', '/activities');
    }
  }, [search, companies, form, user]);

  const getCompanyName = (companyId: string | null) => {
    if (!companyId) return null;
    return companies?.find((c) => c.id === companyId)?.name;
  };

  const getContactName = (contactId: string | null) => {
    if (!contactId) return null;
    const contact = contacts?.find((c) => c.id === contactId);
    return contact ? `${contact.firstName} ${contact.lastName}` : null;
  };

  const getActivityIcon = (type: string) => {
    const activityType = ACTIVITY_TYPES.find((t) => t.value === type);
    return activityType ? activityType.icon : CalendarIcon;
  };

  const onSubmit = (data: InsertActivity) => {
    // Ensure activityDate is a Date object
    const submitData = {
      ...data,
      activityDate: data.activityDate instanceof Date ? data.activityDate : new Date(data.activityDate),
    };
    createMutation.mutate(submitData);
  };

  // Edit form
  const editForm = useForm<InsertActivity>({
    resolver: zodResolver(insertActivitySchema),
    defaultValues: {
      type: "meeting",
      title: "",
      description: "",
      activityDate: new Date(),
      companyId: undefined,
      contactId: null,
      dealId: null,
      userId: null,
    },
  });

  // Update edit form when selected activity changes
  useEffect(() => {
    if (selectedActivity) {
      editForm.reset({
        type: selectedActivity.type,
        title: selectedActivity.title,
        description: selectedActivity.description || "",
        activityDate: selectedActivity.activityDate ? new Date(selectedActivity.activityDate) : new Date(),
        companyId: selectedActivity.companyId || undefined,
        contactId: selectedActivity.contactId || null,
        dealId: selectedActivity.dealId || null,
        userId: selectedActivity.userId || null,
      });
    }
  }, [selectedActivity, editForm]);

  const editMutation = useMutation({
    mutationFn: async (data: InsertActivity) => {
      if (!selectedActivity) throw new Error("No activity selected");
      const response = await apiRequest("PUT", `/api/activities/${selectedActivity.id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities/recent"] });
      setIsEditDialogOpen(false);
      setSelectedActivity(null);
      editForm.reset();
      toast({
        title: "Success",
        description: "Activity updated successfully",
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

  const handleEditActivity = (activity: Activity) => {
    setSelectedActivity(activity);
    setIsEditDialogOpen(true);
  };

  const onEditSubmit = (data: InsertActivity) => {
    const submitData = {
      ...data,
      activityDate: data.activityDate instanceof Date ? data.activityDate : new Date(data.activityDate),
    };
    editMutation.mutate(submitData);
  };

  const filteredActivities = activities?.filter((activity) => {
    const matchesType = activity.type === selectedType;
    const matchesUser = !selectedUserId || activity.userId === selectedUserId;
    const matchesSearch = !searchQuery || 
      activity.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (activity.description && activity.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (activity.companyId && getCompanyName(activity.companyId)?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (activity.contactId && getContactName(activity.contactId)?.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesType && matchesUser && matchesSearch;
  });

  const sortedActivities = filteredActivities?.sort((a, b) => 
    new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime()
  );

  const getUserName = (userId: string | null) => {
    if (!userId) return "Unknown";
    const foundUser = users?.find(u => u.id === userId);
    if (!foundUser) return "Unknown";
    return `${foundUser.firstName || ''} ${foundUser.lastName || ''}`.trim() || foundUser.email;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="heading-activities">Activities</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track meetings, calls, and site visits
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-activity">
          <Plus className="mr-2 h-4 w-4" />
          Log Activity
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-4 pb-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search activities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10"
            data-testid="input-search-activities"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={() => setSearchQuery("")}
              data-testid="button-clear-search"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          {ACTIVITY_TYPES.map((type) => (
            <Button
              key={type.value}
              variant={selectedType === type.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedType(type.value)}
              data-testid={`filter-${type.value}`}
            >
              <type.icon className="h-4 w-4 mr-1" />
              {type.label}s
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <Select
            value={selectedUserId || "all"}
            onValueChange={(value) => setSelectedUserId(value === "all" ? null : value)}
          >
            <SelectTrigger className="w-[180px]" data-testid="filter-user">
              <SelectValue placeholder="All users" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {users?.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-3">
                <div className="flex gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !sortedActivities || sortedActivities.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CalendarIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground" data-testid="text-no-activities">
              {searchQuery ? (
                <>No {ACTIVITY_TYPES.find(t => t.value === selectedType)?.label.toLowerCase()}s matching "{searchQuery}"</>
              ) : (
                <>
                  No {ACTIVITY_TYPES.find(t => t.value === selectedType)?.label.toLowerCase()}s found
                  {selectedUserId && ` for ${getUserName(selectedUserId)}`}. Log your first {ACTIVITY_TYPES.find(t => t.value === selectedType)?.label.toLowerCase()} to get started.
                </>
              )}
            </p>
            {searchQuery && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setSearchQuery("")}
                data-testid="button-clear-search-empty"
              >
                Clear search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sortedActivities.map((activity) => {
            const Icon = getActivityIcon(activity.type);
            
            return (
              <Card key={activity.id} className="hover-elevate" data-testid={`activity-card-${activity.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate" data-testid={`activity-title-${activity.id}`}>
                            {activity.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <Badge variant="secondary" className="capitalize">
                              {activity.type}
                            </Badge>
                            {activity.activityDate && (
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(activity.activityDate), "MMM d, yyyy 'at' h:mm a")}
                              </span>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditActivity(activity)}
                          data-testid={`button-edit-activity-${activity.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>

                      {activity.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {activity.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 text-xs">
                        {activity.companyId && (
                          <Link href={`/companies/${activity.companyId}`}>
                            <Badge variant="outline" className="hover-elevate cursor-pointer" data-testid={`link-company-${activity.companyId}`}>
                              <Building2 className="h-3 w-3 mr-1" />
                              {getCompanyName(activity.companyId)}
                            </Badge>
                          </Link>
                        )}
                        {activity.contactId && (
                          <Badge variant="secondary" data-testid={`badge-contact-${activity.contactId}`}>
                            Contact: {getContactName(activity.contactId)}
                          </Badge>
                        )}
                        {activity.userId && (
                          <Badge variant="outline" data-testid={`badge-user-${activity.userId}`}>
                            <User className="h-3 w-3 mr-1" />
                            {getUserName(activity.userId)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
            <DialogDescription>
              Record a meeting, call, or site visit
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ACTIVITY_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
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
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Quarterly business review" {...field} data-testid="input-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="activityDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date & Time *</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local"
                        value={field.value instanceof Date && !isNaN(field.value.getTime()) 
                          ? new Date(field.value.getTime() - field.value.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
                          : ""}
                        onChange={(e) => {
                          const dateValue = e.target.value ? new Date(e.target.value) : new Date();
                          field.onChange(dateValue);
                        }}
                        data-testid="input-date"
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
                    <FormLabel>Company *</FormLabel>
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
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder={selectedCompanyId ? "Select a contact" : "Select a company first"}
                        searchPlaceholder="Search contacts..."
                        emptyText={selectedCompanyId ? "No contacts found for this company." : "Please select a company first."}
                        disabled={!selectedCompanyId}
                        nullable
                        data-testid="select-contact"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dealId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Related Deal</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-deal">
                          <SelectValue placeholder="Select a deal" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {deals?.map((deal) => (
                          <SelectItem key={deal.id} value={deal.id}>
                            {deal.title}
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
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Discussion points, outcomes, next steps..."
                        className="resize-none min-h-24"
                        {...field}
                        value={field.value || ""}
                        data-testid="input-description"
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
                  {createMutation.isPending ? "Logging..." : "Log Activity"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Activity Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) setSelectedActivity(null);
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Activity</DialogTitle>
            <DialogDescription>
              Update activity details
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="edit-select-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ACTIVITY_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Quarterly business review" {...field} data-testid="edit-input-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="activityDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date & Time *</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        {...field}
                        value={field.value instanceof Date 
                          ? field.value.toISOString().slice(0, 16) 
                          : new Date(field.value).toISOString().slice(0, 16)}
                        onChange={(e) => field.onChange(new Date(e.target.value))}
                        data-testid="edit-input-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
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
                        data-testid="edit-select-company"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact</FormLabel>
                    <FormControl>
                      <Combobox
                        options={contactOptions}
                        value={field.value || ""}
                        onValueChange={field.onChange}
                        placeholder="Select a contact"
                        searchPlaceholder="Search contacts..."
                        emptyText="No contact found."
                        nullable
                        data-testid="edit-select-contact"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="dealId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Related Deal</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="edit-select-deal">
                          <SelectValue placeholder="Select a deal" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {deals?.map((deal) => (
                          <SelectItem key={deal.id} value={deal.id}>
                            {deal.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Discussion points, outcomes, next steps..."
                        className="resize-none min-h-24"
                        {...field}
                        value={field.value || ""}
                        data-testid="edit-input-description"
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
                  onClick={() => {
                    setIsEditDialogOpen(false);
                    setSelectedActivity(null);
                  }}
                  data-testid="edit-button-cancel"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={editMutation.isPending} data-testid="edit-button-submit">
                  {editMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

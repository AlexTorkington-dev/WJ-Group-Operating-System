import { useState } from "react";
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
import { Plus, AlertTriangle, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { QualityIssue, Company, Contact, User, InsertQualityIssue } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertQualityIssueSchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";

const SEVERITY_LEVELS = [
  { value: "low", label: "Low", color: "text-green-600 dark:text-green-400" },
  { value: "medium", label: "Medium", color: "text-yellow-600 dark:text-yellow-400" },
  { value: "high", label: "High", color: "text-orange-600 dark:text-orange-400" },
  { value: "critical", label: "Critical", color: "text-destructive" },
];

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

export default function Quality() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: issues, isLoading } = useQuery<QualityIssue[]>({
    queryKey: ["/api/quality-issues"],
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

  const form = useForm<InsertQualityIssue>({
    resolver: zodResolver(insertQualityIssueSchema),
    defaultValues: {
      title: "",
      description: "",
      severity: "medium",
      category: "",
      status: "open",
      companyId: "",
      contactId: "",
      site: "",
      reportedById: user?.id || "",
      assignedToId: "",
      resolvedAt: null,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertQualityIssue) => {
      return await apiRequest("POST", "/api/quality-issues", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quality-issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quality-issues/recent"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Quality issue reported successfully",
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

  const getSeverityColor = (severity: string) => {
    return SEVERITY_LEVELS.find((s) => s.value === severity)?.color || "text-muted-foreground";
  };

  const getCompanyName = (companyId: string | null) => {
    if (!companyId) return null;
    return companies?.find((c) => c.id === companyId)?.name;
  };

  const getContactName = (contactId: string | null) => {
    if (!contactId) return null;
    const contact = contacts?.find((c) => c.id === contactId);
    return contact ? `${contact.firstName} ${contact.lastName}` : null;
  };

  const getUserName = (userId: string | null) => {
    if (!userId) return null;
    const foundUser = users?.find((u) => u.id === userId);
    return foundUser?.firstName && foundUser?.lastName 
      ? `${foundUser.firstName} ${foundUser.lastName}` 
      : foundUser?.email;
  };

  const onSubmit = (data: InsertQualityIssue) => {
    const submitData = {
      ...data,
      companyId: data.companyId || null,
      contactId: data.contactId || null,
      site: data.site || null,
      category: data.category || null,
      assignedToId: data.assignedToId || null,
    };
    createMutation.mutate(submitData);
  };

  const filteredIssues = issues?.filter((issue) => {
    const matchesSearch = issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.category?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = !selectedSeverity || issue.severity === selectedSeverity;
    return matchesSearch && matchesSeverity;
  }) || [];

  const sortedIssues = filteredIssues.sort((a, b) => 
    new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="heading-quality">Quality Issues</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track and resolve customer quality concerns
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-issue">
          <Plus className="mr-2 h-4 w-4" />
          Report Issue
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search issues..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-issues"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={selectedSeverity === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedSeverity(null)}
            data-testid="filter-all"
          >
            All
          </Button>
          {SEVERITY_LEVELS.map((severity) => (
            <Button
              key={severity.value}
              variant={selectedSeverity === severity.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedSeverity(severity.value)}
              data-testid={`filter-${severity.value}`}
            >
              {severity.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedIssues.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground" data-testid="text-no-issues">
              {searchQuery || selectedSeverity ? "No quality issues found" : "No quality issues reported yet."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sortedIssues.map((issue) => (
            <Card key={issue.id} className="hover-elevate" data-testid={`issue-card-${issue.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold mb-1 truncate" data-testid={`issue-title-${issue.id}`}>
                      {issue.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {issue.description}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant="outline" className={`capitalize ${getSeverityColor(issue.severity)}`}>
                      {issue.severity}
                    </Badge>
                    <Badge variant="secondary" className="capitalize">
                      {issue.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {issue.category && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">Category:</span> {issue.category}
                    </span>
                  )}
                  {issue.site && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">Site:</span> {issue.site}
                    </span>
                  )}
                  {issue.companyId && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">Company:</span> {getCompanyName(issue.companyId)}
                    </span>
                  )}
                  {issue.contactId && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">Contact:</span> {getContactName(issue.contactId)}
                    </span>
                  )}
                  {issue.assignedToId && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">Assigned:</span> {getUserName(issue.assignedToId)}
                    </span>
                  )}
                  {issue.createdAt && (
                    <span className="flex items-center gap-1">
                      <span className="font-medium">Reported:</span> {format(new Date(issue.createdAt), "MMM d, yyyy")}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Report Quality Issue</DialogTitle>
            <DialogDescription>
              Log a customer quality concern or issue
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Issue Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Brief description" {...field} data-testid="input-title" />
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
                    <FormLabel>Description *</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Detailed description of the issue..."
                        className="resize-none min-h-24"
                        {...field}
                        data-testid="input-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="severity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Severity *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-severity">
                            <SelectValue placeholder="Select severity" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SEVERITY_LEVELS.map((severity) => (
                            <SelectItem key={severity.value} value={severity.value}>
                              {severity.label}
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
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {STATUS_OPTIONS.map((status) => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input placeholder="Defect, Complaint, etc." {...field} value={field.value || ""} data-testid="input-category" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="site"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Site</FormLabel>
                      <FormControl>
                        <Input placeholder="Site location" {...field} value={field.value || ""} data-testid="input-site" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="companyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-company">
                          <SelectValue placeholder="Select a company" />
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
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-contact">
                          <SelectValue placeholder="Select a contact" />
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
                name="assignedToId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign To</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-assigned-to">
                          <SelectValue placeholder="Assign to team member" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users?.map((assignee) => (
                          <SelectItem key={assignee.id} value={assignee.id}>
                            {assignee.firstName && assignee.lastName
                              ? `${assignee.firstName} ${assignee.lastName}`
                              : assignee.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                  {createMutation.isPending ? "Reporting..." : "Report Issue"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

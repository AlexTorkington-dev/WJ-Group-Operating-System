import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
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
import { Plus, Building2, Phone, Globe, MapPin, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Company, InsertCompany } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCompanySchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WJ_DIVISIONS } from "@shared/constants";
import { DivisionBadge } from "@/components/division-badge";
import { useLocation } from "wouter";
import { DataTable, DataTableColumn } from "@/components/data-table";
import { PageHeader, PageSection } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

export default function CRMCompanies() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: companies, isLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const form = useForm<InsertCompany>({
    resolver: zodResolver(insertCompanySchema),
    defaultValues: {
      name: "",
      industry: "",
      website: "",
      phone: "",
      address: "",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertCompany) => {
      return await apiRequest("POST", "/api/companies", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Company created successfully",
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

  const onSubmit = (data: InsertCompany) => {
    createMutation.mutate(data);
  };

  const columns: DataTableColumn<Company>[] = [
    {
      id: "name",
      header: "Company",
      accessorKey: "name",
      minWidth: "200px",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 flex-shrink-0">
            <Building2 className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium truncate" data-testid={`company-name-${row.id}`}>
              {row.name}
            </p>
            {row.industry && (
              <p className="text-xs text-muted-foreground truncate">{row.industry}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "division",
      header: "Division",
      accessorKey: "division",
      minWidth: "150px",
      cell: (row) => <DivisionBadge division={row.division} />,
    },
    {
      id: "phone",
      header: "Phone",
      accessorKey: "phone",
      minWidth: "140px",
      cell: (row) =>
        row.phone ? (
          <div className="flex items-center gap-2 text-sm">
            <Phone className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <span className="truncate">{row.phone}</span>
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        ),
    },
    {
      id: "website",
      header: "Website",
      accessorKey: "website",
      minWidth: "180px",
      cell: (row) =>
        row.website ? (
          <a
            href={row.website.startsWith("http") ? row.website : `https://${row.website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
            data-testid={`company-website-${row.id}`}
          >
            <Globe className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate max-w-[140px]">{row.website}</span>
            <ExternalLink className="h-3 w-3 flex-shrink-0" />
          </a>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        ),
    },
    {
      id: "address",
      header: "Address",
      accessorKey: "address",
      minWidth: "200px",
      hiddenByDefault: true,
      cell: (row) =>
        row.address ? (
          <div className="flex items-start gap-2 text-sm">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <span className="line-clamp-2 text-muted-foreground">{row.address}</span>
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        ),
    },
    {
      id: "currentYearSpend",
      header: "YTD Spend",
      accessorKey: "currentYearSpend",
      minWidth: "120px",
      cell: (row) => (
        <Badge variant="outline" className="font-mono">
          £{(row.currentYearSpend || 0).toLocaleString()}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6" data-testid="crm-companies-page">
      <PageHeader
        title="Companies"
        description="Manage your company relationships and accounts"
        icon={<Building2 className="h-5 w-5 text-primary" />}
        testId="companies-page-header"
        actions={
          <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-company">
            <Plus className="mr-2 h-4 w-4" />
            Add Company
          </Button>
        }
      />

      <PageSection>
        <DataTable
          data={companies || []}
          columns={columns}
          isLoading={isLoading}
          searchPlaceholder="Search companies..."
          searchKeys={["name", "industry", "division"]}
          emptyMessage="No companies yet. Create your first company to get started."
          emptyIcon={<Building2 className="h-12 w-12 text-muted-foreground mb-4" />}
          onRowClick={(company) => setLocation(`/companies/${company.id}`)}
          getRowId={(company) => company.id}
          testIdPrefix="companies-table"
          pageSize={10}
          pageSizeOptions={[5, 10, 20, 50]}
        />
      </PageSection>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create Company</DialogTitle>
            <DialogDescription>
              Add a new company to your CRM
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
                      <Input placeholder="Acme Corporation" {...field} data-testid="input-company-name" />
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
                      <Input placeholder="Technology" {...field} value={field.value || ""} data-testid="input-industry" />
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

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 234 567 890" {...field} value={field.value || ""} data-testid="input-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input placeholder="example.com" {...field} value={field.value || ""} data-testid="input-website" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="123 Main Street, City, Country"
                        className="resize-none"
                        {...field}
                        value={field.value || ""}
                        data-testid="input-address"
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
                  {createMutation.isPending ? "Creating..." : "Create Company"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Search, FileText, MoreHorizontal, Eye, Edit, Trash2, Download, Building2, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { DivisionBadge } from "@/components/division-badge";
import type { Quote, Company, Contact, User as UserType } from "@shared/schema";
import { WJ_DIVISIONS } from "@shared/constants";

type QuoteWithRelations = Quote & {
  company: Company | null;
  contact: Contact | null;
  createdBy: UserType | null;
};

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Draft", variant: "secondary" },
  sent: { label: "Sent", variant: "default" },
  accepted: { label: "Accepted", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
  expired: { label: "Expired", variant: "outline" },
};

export default function Quotes() {
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: quotes, isLoading } = useQuery<QuoteWithRelations[]>({
    queryKey: ["/api/quotes", divisionFilter, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (divisionFilter && divisionFilter !== "all") params.append("division", divisionFilter);
      if (statusFilter && statusFilter !== "all") params.append("status", statusFilter);
      const response = await fetch(`/api/quotes?${params.toString()}`, { credentials: 'include' });
      if (!response.ok) throw new Error("Failed to fetch quotes");
      return response.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/quotes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      toast({
        title: "Success",
        description: "Quote deleted successfully",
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

  const filteredQuotes = quotes?.filter((quote) =>
    quote.quoteNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    quote.company?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    quote.title?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const formatCurrency = (pence: number) => {
    return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="heading-quotes">Quotes</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create and manage quotes for all divisions
          </p>
        </div>
        <Button onClick={() => setLocation("/crm/quotes/new")} data-testid="button-create-quote">
          <Plus className="mr-2 h-4 w-4" />
          New Quote
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search quotes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-quotes"
          />
        </div>
        <Select value={divisionFilter} onValueChange={setDivisionFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-division-filter">
            <SelectValue placeholder="All Divisions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Divisions</SelectItem>
            {WJ_DIVISIONS.map((div) => (
              <SelectItem key={div} value={div}>{div}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-0">
            <div className="space-y-4 p-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : filteredQuotes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No quotes found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery || divisionFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search or filters"
                : "Get started by creating your first quote"}
            </p>
            {!searchQuery && divisionFilter === "all" && statusFilter === "all" && (
              <Button onClick={() => setLocation("/crm/quotes/new")} data-testid="button-create-first-quote">
                <Plus className="mr-2 h-4 w-4" />
                Create Quote
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quote Number</TableHead>
                  <TableHead>Division</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Valid Until</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredQuotes.map((quote) => (
                  <TableRow
                    key={quote.id}
                    className="cursor-pointer hover-elevate"
                    onClick={() => setLocation(`/crm/quotes/${quote.id}`)}
                    data-testid={`row-quote-${quote.id}`}
                  >
                    <TableCell className="font-mono font-medium" data-testid={`text-quote-number-${quote.id}`}>
                      {quote.quoteNumber}
                    </TableCell>
                    <TableCell>
                      <DivisionBadge division={quote.division} />
                    </TableCell>
                    <TableCell>
                      {quote.company ? (
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span>{quote.company.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{quote.title || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(quote.total)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_LABELS[quote.status]?.variant || "secondary"}>
                        {STATUS_LABELS[quote.status]?.label || quote.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {quote.createdAt 
                        ? format(new Date(quote.createdAt as string | Date), "dd MMM yyyy")
                        : "—"
                      }
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {quote.validUntil 
                        ? format(new Date(quote.validUntil as string | Date), "dd MMM yyyy")
                        : "—"
                      }
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" data-testid={`button-quote-menu-${quote.id}`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setLocation(`/crm/quotes/${quote.id}`);
                            }}
                            data-testid={`menu-view-quote-${quote.id}`}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setLocation(`/crm/quotes/${quote.id}/edit`);
                            }}
                            data-testid={`menu-edit-quote-${quote.id}`}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`/api/quotes/${quote.id}/pdf`, '_blank');
                            }}
                            data-testid={`menu-download-quote-${quote.id}`}
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm("Are you sure you want to delete this quote?")) {
                                deleteMutation.mutate(quote.id);
                              }
                            }}
                            className="text-destructive"
                            data-testid={`menu-delete-quote-${quote.id}`}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

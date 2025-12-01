import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Blocks, Plus, FileText, Calendar, Building2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TrussCostingWithRelations } from "@shared/schema";
import { format } from "date-fns";

interface CostingsResponse {
  costings: TrussCostingWithRelations[];
  total: number;
  limit: number;
  offset: number;
}

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

function getStatusVariant(status: string | null | undefined): "default" | "secondary" | "outline" {
  switch (status) {
    case "finalized":
      return "default";
    case "archived":
      return "secondary";
    default:
      return "outline";
  }
}

function getStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "finalized":
      return "Finalized";
    case "archived":
      return "Archived";
    case "draft":
      return "Draft";
    default:
      return "Draft";
  }
}

export default function CostingsList() {
  const { data, isLoading, isError } = useQuery<CostingsResponse>({
    queryKey: ["/api/components/costings"],
  });

  const costings = data?.costings ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div 
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{ backgroundColor: "hsl(221 83% 53% / 0.2)" }}
          >
            <Blocks className="h-5 w-5" style={{ color: "hsl(221 83% 53%)" }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">
              Truss Costings
            </h1>
            <p className="text-muted-foreground">
              Saved truss costing calculations for WJ Components
            </p>
          </div>
        </div>
        <Link href="/costing/components/calculator">
          <Button data-testid="button-new-costing" style={{ backgroundColor: "#F28C00" }} className="hover:opacity-90">
            <Plus className="h-4 w-4 mr-2" />
            New Costing
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            All Costings
          </CardTitle>
          <CardDescription>
            {data?.total ?? 0} costing{(data?.total ?? 0) !== 1 ? "s" : ""} saved
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-10 flex-1" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-12 text-center" data-testid="error-state">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-1">Failed to load costings</h3>
              <p className="text-muted-foreground">
                There was an error loading the costings. Please try again.
              </p>
            </div>
          ) : costings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center" data-testid="empty-state">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-1">No costings yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first truss costing to get started.
              </p>
              <Link href="/costing/components/calculator">
                <Button data-testid="button-create-first-costing" style={{ backgroundColor: "#F28C00" }} className="hover:opacity-90">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Costing
                </Button>
              </Link>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[140px]">Costing Number</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Project Reference</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead className="text-right">Total Cost</TableHead>
                    <TableHead className="text-right">Sell Price</TableHead>
                    <TableHead className="w-[120px]">Created</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {costings.map((costing) => (
                    <TableRow 
                      key={costing.id} 
                      className="cursor-pointer hover-elevate"
                      data-testid={`row-costing-${costing.id}`}
                    >
                      <TableCell className="font-medium">
                        <Link href={`/costing/components/costings/${costing.id}`}>
                          <span 
                            className="hover:underline" 
                            style={{ color: "#F28C00" }}
                            data-testid={`link-costing-${costing.id}`}
                          >
                            {costing.costingNumber}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link href={`/costing/components/costings/${costing.id}`}>
                          <span className="hover:underline" data-testid={`text-name-${costing.id}`}>
                            {costing.name}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-project-ref-${costing.id}`}>
                        {costing.projectReference || "-"}
                      </TableCell>
                      <TableCell data-testid={`text-company-${costing.id}`}>
                        {costing.company ? (
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <span>{costing.company.name}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium" data-testid={`text-total-cost-${costing.id}`}>
                        {formatCurrency(costing.totalManufacturedCostPence)}
                      </TableCell>
                      <TableCell className="text-right font-medium" data-testid={`text-sell-price-${costing.id}`}>
                        {formatCurrency(costing.sellPricePence)}
                      </TableCell>
                      <TableCell data-testid={`text-created-${costing.id}`}>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span className="text-sm">
                            {costing.createdAt 
                              ? format(new Date(costing.createdAt), "dd MMM yyyy")
                              : "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`badge-status-${costing.id}`}>
                        <Badge variant={getStatusVariant(costing.status)}>
                          {getStatusLabel(costing.status)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

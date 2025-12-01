import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Blocks, 
  ArrowLeft, 
  Pencil, 
  Trash2, 
  Building2, 
  User, 
  Calendar,
  Package,
  Wrench,
  Clock,
  PoundSterling
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TrussCostingWithRelations } from "@shared/schema";
import { format } from "date-fns";

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

function formatTime(seconds: number | null | undefined): string {
  if (!seconds) return "0s";
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (remainingSeconds === 0) return `${minutes}m`;
  return `${minutes}m ${remainingSeconds}s`;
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

function getItemTypeLabel(itemType: string): string {
  switch (itemType) {
    case "top_spar":
      return "Top Spar";
    case "bottom_spar":
      return "Bottom Spar";
    case "brace":
      return "Brace";
    case "noggin":
      return "Noggin";
    default:
      return itemType;
  }
}

export default function CostingDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { data: costing, isLoading, isError } = useQuery<TrussCostingWithRelations>({
    queryKey: ["/api/components/costings", id],
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/components/costings/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Costing deleted",
        description: "The truss costing has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/components/costings"] });
      navigate("/costing/components/costings");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete costing",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !costing) {
    return (
      <div className="space-y-6">
        <Link href="/costing/components/costings">
          <Button variant="ghost" size="sm" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Costings
          </Button>
        </Link>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Blocks className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">Costing not found</h3>
            <p className="text-muted-foreground">
              The requested costing could not be found.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const timberItems = costing.timberItems || [];
  const nailPlates = costing.nailPlates || [];
  const machineOps = costing.machineOps?.filter(op => op.isInUse) || [];

  const totalTimberCost = timberItems.reduce((sum, item) => sum + (item.totalCostPence || 0), 0);
  const totalNailPlateCost = nailPlates.reduce((sum, plate) => sum + (plate.totalCostPence || 0), 0);
  const totalMachineOpCost = machineOps.reduce((sum, op) => sum + (op.costPence || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/costing/components/costings">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div 
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{ backgroundColor: "hsl(221 83% 53% / 0.2)" }}
          >
            <Blocks className="h-5 w-5" style={{ color: "hsl(221 83% 53%)" }} />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold" data-testid="text-costing-number">
                {costing.costingNumber}
              </h1>
              <Badge variant={getStatusVariant(costing.status)} data-testid="badge-status">
                {getStatusLabel(costing.status)}
              </Badge>
            </div>
            <p className="text-muted-foreground" data-testid="text-costing-name">
              {costing.name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/costing/components/calculator?edit=${id}`}>
            <Button variant="outline" data-testid="button-edit">
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="text-destructive" data-testid="button-delete">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Costing</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this costing? This action cannot be undone.
                  All related timber items, nail plates, and machine operations will also be deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate()}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  data-testid="button-confirm-delete"
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Building2 className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Company</p>
                <p className="font-medium" data-testid="text-company">
                  {costing.company?.name || "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Contact</p>
                <p className="font-medium" data-testid="text-contact">
                  {costing.contact 
                    ? `${costing.contact.firstName} ${costing.contact.lastName}`
                    : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Project Reference</p>
                <p className="font-medium" data-testid="text-project-ref">
                  {costing.projectReference || "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="font-medium" data-testid="text-created-date">
                  {costing.createdAt 
                    ? format(new Date(costing.createdAt), "dd MMM yyyy")
                    : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Timber Items
          </CardTitle>
          <CardDescription>
            {timberItems.length} item{timberItems.length !== 1 ? "s" : ""} in this costing
          </CardDescription>
        </CardHeader>
        <CardContent>
          {timberItems.length === 0 ? (
            <p className="text-muted-foreground text-center py-6" data-testid="empty-timber">
              No timber items in this costing
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Dimension</TableHead>
                    <TableHead className="text-right">Length (mm)</TableHead>
                    <TableHead className="text-right">Costed Length (mm)</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Unit Cost</TableHead>
                    <TableHead className="text-right">Total Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {timberItems.map((item, idx) => (
                    <TableRow key={item.id} data-testid={`row-timber-${idx}`}>
                      <TableCell className="font-medium">
                        {getItemTypeLabel(item.itemType)} {item.itemNumber > 1 ? `#${item.itemNumber}` : ""}
                      </TableCell>
                      <TableCell>{item.timberDimension || "-"}</TableCell>
                      <TableCell className="text-right">{item.lengthMm}</TableCell>
                      <TableCell className="text-right">{item.costedLengthMm || item.lengthMm}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitCostPence)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(item.totalCostPence)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={6} className="text-right font-medium">Total Timber Cost</TableCell>
                    <TableCell className="text-right font-bold" data-testid="text-total-timber-cost">
                      {formatCurrency(totalTimberCost)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Nail Plates
          </CardTitle>
          <CardDescription>
            {nailPlates.length} plate{nailPlates.length !== 1 ? "s" : ""} in this costing
          </CardDescription>
        </CardHeader>
        <CardContent>
          {nailPlates.length === 0 ? (
            <p className="text-muted-foreground text-center py-6" data-testid="empty-nailplates">
              No nail plates in this costing
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plate #</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Unit Cost</TableHead>
                    <TableHead className="text-right">Total Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {nailPlates.map((plate, idx) => (
                    <TableRow key={plate.id} data-testid={`row-nailplate-${idx}`}>
                      <TableCell className="font-medium">Plate {plate.plateNumber}</TableCell>
                      <TableCell>{plate.plateSize || "-"}</TableCell>
                      <TableCell className="text-right">{plate.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(plate.unitCostPence)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(plate.totalCostPence)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={4} className="text-right font-medium">Total Nail Plate Cost</TableCell>
                    <TableCell className="text-right font-bold" data-testid="text-total-nailplate-cost">
                      {formatCurrency(totalNailPlateCost)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Machine Operations
          </CardTitle>
          <CardDescription>
            {machineOps.length} operation{machineOps.length !== 1 ? "s" : ""} in use
          </CardDescription>
        </CardHeader>
        <CardContent>
          {machineOps.length === 0 ? (
            <p className="text-muted-foreground text-center py-6" data-testid="empty-machineops">
              No machine operations in this costing
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine</TableHead>
                    <TableHead className="text-right">Parts Count</TableHead>
                    <TableHead className="text-right">Time per Op</TableHead>
                    <TableHead className="text-right">Total Time</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {machineOps.map((op, idx) => (
                    <TableRow key={op.id} data-testid={`row-machineop-${idx}`}>
                      <TableCell className="font-medium">{op.machineName}</TableCell>
                      <TableCell className="text-right">{op.partsCount}</TableCell>
                      <TableCell className="text-right">{formatTime(op.timePerOperationSeconds)}</TableCell>
                      <TableCell className="text-right">{formatTime(op.totalTimeSeconds)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(op.costPence)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={4} className="text-right font-medium">Total Machine Shop Cost</TableCell>
                    <TableCell className="text-right font-bold" data-testid="text-total-machineop-cost">
                      {formatCurrency(totalMachineOpCost)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PoundSterling className="h-5 w-5" />
            Cost Summary
          </CardTitle>
          <CardDescription>
            Breakdown of all costs for batch of {costing.batchQuantity || 100} units
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Material Cost (Timber + Plates)</span>
                  <span className="font-medium" data-testid="text-material-cost">
                    {formatCurrency(costing.materialCostPence)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Machine Shop Cost</span>
                  <span className="font-medium" data-testid="text-machine-shop-cost">
                    {formatCurrency(costing.machineShopCostPence)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pressing Cost</span>
                  <span className="font-medium" data-testid="text-pressing-cost">
                    {formatCurrency(costing.pressingCostPence)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery Cost</span>
                  <span className="font-medium" data-testid="text-delivery-cost">
                    {formatCurrency(costing.deliveryCostPence)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg">
                  <span className="font-medium">Total Manufactured Cost</span>
                  <span className="font-bold" data-testid="text-total-cost">
                    {formatCurrency(costing.totalManufacturedCostPence)}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Batch Quantity</span>
                  <span className="font-medium" data-testid="text-batch-quantity">
                    {costing.batchQuantity || 100} units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cost per Unit</span>
                  <span className="font-medium" data-testid="text-cost-per-unit">
                    {formatCurrency((costing.totalManufacturedCostPence || 0) / (costing.batchQuantity || 100))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Gross Margin</span>
                  <span className="font-medium" data-testid="text-target-margin">
                    {((costing.targetGrossMargin || 0.3) * 100).toFixed(0)}%
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg" style={{ color: "#F28C00" }}>
                  <span className="font-medium">Sell Price (Total)</span>
                  <span className="font-bold" data-testid="text-sell-price">
                    {formatCurrency(costing.sellPricePence)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sell Price per Unit</span>
                  <span className="font-medium" data-testid="text-sell-price-per-unit">
                    {formatCurrency((costing.sellPricePence || 0) / (costing.batchQuantity || 100))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {costing.totalMachineTimeSeconds && costing.totalMachineTimeSeconds > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Timing Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-8">
              <div>
                <p className="text-sm text-muted-foreground">Total Machine Time</p>
                <p className="text-xl font-bold" data-testid="text-total-machine-time">
                  {formatTime(costing.totalMachineTimeSeconds)}
                </p>
              </div>
              {costing.pressOutputPerHour && (
                <div>
                  <p className="text-sm text-muted-foreground">Press Output</p>
                  <p className="text-xl font-bold" data-testid="text-press-output">
                    {costing.pressOutputPerHour}/hour
                  </p>
                </div>
              )}
              {costing.pressMenCount && (
                <div>
                  <p className="text-sm text-muted-foreground">Press Operators</p>
                  <p className="text-xl font-bold" data-testid="text-press-men">
                    {costing.pressMenCount}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

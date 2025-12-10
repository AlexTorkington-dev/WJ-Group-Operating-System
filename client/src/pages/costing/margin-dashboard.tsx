import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  AlertTriangle, 
  AlertCircle, 
  CheckCircle, 
  TrendingDown, 
  TrendingUp, 
  Package,
  Users,
  RefreshCw,
  ArrowRight,
  Layers
} from "lucide-react";
import { Link } from "wouter";
import type { CostingCustomerPricingWithRelations } from "@shared/schema";

interface DashboardStats {
  totalProducts: number;
  activeCustomerPricing: number;
  alertsCount: { soft: number; hard: number };
  avgMarginPercent: number;
  recentCostChanges: number;
  marginByCategory: Array<{ category: string; avgMargin: number; count: number }>;
  customersWithAlerts: Array<{ companyId: string; companyName: string; alertCount: number }>;
}

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "0.0%";
  return `${value.toFixed(1)}%`;
}

function getStatusColor(status: string): string {
  switch (status) {
    case "hard_alert":
      return "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20";
    case "soft_alert":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20";
    default:
      return "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20";
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case "hard_alert":
      return <AlertCircle className="w-4 h-4" />;
    case "soft_alert":
      return <AlertTriangle className="w-4 h-4" />;
    default:
      return <CheckCircle className="w-4 h-4" />;
  }
}

export default function MarginDashboard() {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/costing/dashboard"],
  });

  const { data: alerts, isLoading: alertsLoading } = useQuery<CostingCustomerPricingWithRelations[]>({
    queryKey: ["/api/costing/alerts"],
  });

  const recalculateMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/costing/recalculate-all", { 
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to recalculate");
      return response.json() as Promise<{ updated: number; alerts: number }>;
    },
    onSuccess: (data) => {
      toast({
        title: "Margins recalculated",
        description: `Updated ${data.updated} pricing records. Found ${data.alerts} alerts.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/costing"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to recalculate margins",
        variant: "destructive",
      });
    },
  });

  const isLoading = statsLoading || alertsLoading;
  const totalAlerts = (stats?.alertsCount.soft ?? 0) + (stats?.alertsCount.hard ?? 0);

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Margin Dashboard"
        description="Track cost changes, margin drift, and customer pricing alerts"
      />

      <PageSection>
        <div className="flex justify-end mb-6">
          <Button
            onClick={() => recalculateMutation.mutate()}
            disabled={recalculateMutation.isPending}
            variant="outline"
            data-testid="button-recalculate-all"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${recalculateMutation.isPending ? 'animate-spin' : ''}`} />
            Recalculate All Margins
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            <StatCard
              title="Total Products"
              value={stats?.totalProducts ?? 0}
              icon={Package}
              variant="blue"
              testId="stat-total-products"
            />
            <StatCard
              title="Customer Pricing"
              value={stats?.activeCustomerPricing ?? 0}
              icon={Users}
              variant="green"
              testId="stat-customer-pricing"
            />
            <StatCard
              title="Avg. Margin"
              value={formatPercent(stats?.avgMarginPercent)}
              icon={TrendingUp}
              variant="orange"
              testId="stat-avg-margin"
            />
            <StatCard
              title="Active Alerts"
              value={totalAlerts}
              icon={AlertTriangle}
              variant={totalAlerts > 0 ? "red" : "green"}
              testId="stat-total-alerts"
            />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Pricing Alerts</CardTitle>
                <CardDescription>Customer pricing requiring attention</CardDescription>
              </div>
              <Link href="/costing/customer-pricing?status=alert">
                <Button variant="ghost" size="sm" data-testid="link-view-all-alerts">
                  View all <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {alertsLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : !alerts || alerts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <p>No margin alerts - all pricing is within target</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.slice(0, 5).map((alert) => (
                    <Link 
                      key={alert.id}
                      href={`/costing/customer-pricing/${alert.id}`}
                    >
                      <div 
                        className="p-3 rounded-lg border hover-elevate cursor-pointer"
                        data-testid={`alert-${alert.id}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(alert.status)}>
                              {getStatusIcon(alert.status)}
                              <span className="ml-1">
                                {alert.status === "hard_alert" ? "Hard Alert" : "Soft Alert"}
                              </span>
                            </Badge>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {formatPercent(alert.currentMarginPercent)} margin
                          </span>
                        </div>
                        <div className="text-sm font-medium">{alert.company?.name}</div>
                        <div className="text-sm text-muted-foreground">{alert.product?.name}</div>
                        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                          <span>Quoted: {formatCurrency(alert.quotedPricePence)}</span>
                          <span className="flex items-center gap-1">
                            <TrendingDown className="w-3 h-3 text-red-500" />
                            {formatPercent(alert.marginDriftPercent)} drift
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Margin by Category</CardTitle>
              <CardDescription>Average margin performance by product category</CardDescription>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12" />
                  ))}
                </div>
              ) : !stats?.marginByCategory || stats.marginByCategory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No category data available yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.marginByCategory.map((cat) => (
                    <div 
                      key={cat.category}
                      className="flex items-center justify-between p-3 rounded-lg border"
                      data-testid={`category-${cat.category}`}
                    >
                      <div>
                        <div className="font-medium capitalize">{cat.category}</div>
                        <div className="text-sm text-muted-foreground">{cat.count} products</div>
                      </div>
                      <div className="text-right">
                        <div className={`font-medium ${cat.avgMargin >= 35 ? 'text-green-600' : cat.avgMargin >= 30 ? 'text-amber-600' : 'text-red-600'}`}>
                          {formatPercent(cat.avgMargin)}
                        </div>
                        <div className="text-xs text-muted-foreground">avg. margin</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Customers with Alerts</CardTitle>
                <CardDescription>Companies with pricing requiring review</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
              ) : !stats?.customersWithAlerts || stats.customersWithAlerts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <p>No customers with active alerts</p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {stats.customersWithAlerts.map((customer) => (
                    <Link
                      key={customer.companyId}
                      href={`/costing/customer-pricing?companyId=${customer.companyId}`}
                    >
                      <div 
                        className="p-3 rounded-lg border hover-elevate cursor-pointer text-center"
                        data-testid={`customer-alert-${customer.companyId}`}
                      >
                        <div className="font-medium truncate">{customer.companyName}</div>
                        <Badge variant="destructive" className="mt-2">
                          {customer.alertCount} alert{customer.alertCount !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/costing/customer-pricing">
            <Button variant="outline" data-testid="link-customer-pricing">
              <Users className="w-4 h-4 mr-2" />
              Customer Pricing
            </Button>
          </Link>
          <Link href="/costing/product-lookup">
            <Button variant="outline" data-testid="link-product-lookup">
              <Package className="w-4 h-4 mr-2" />
              Product Lookup
            </Button>
          </Link>
          <Link href="/costing/cost-upload">
            <Button variant="outline" data-testid="link-cost-upload">
              <Layers className="w-4 h-4 mr-2" />
              Cost Upload
            </Button>
          </Link>
        </div>
      </PageSection>
    </div>
  );
}

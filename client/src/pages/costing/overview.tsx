import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Link } from "wouter";
import { COSTING_DIVISIONS } from "@/lib/navigation-config";
import { ArrowRight, Calculator, Package, FileText, Blocks, Construction, Calendar, TrendingUp, Clock } from "lucide-react";
import { PageHeader, PageSection } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, isAfter } from "date-fns";
import type { TrussCosting, IBeamCosting } from "@shared/schema";

interface TrussCostingsResponse {
  costings: TrussCosting[];
  total: number;
  limit: number;
  offset: number;
}

interface IBeamCostingsResponse {
  costings: IBeamCosting[];
  total: number;
  limit: number;
  offset: number;
}

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

const divisionColors: Record<string, { gradient: string; border: string }> = {
  deckwright: { 
    gradient: "from-orange-500/10 via-orange-500/5 to-transparent", 
    border: "border-orange-500/20" 
  },
  firewright: { 
    gradient: "from-red-500/10 via-red-500/5 to-transparent", 
    border: "border-red-500/20" 
  },
  "timber-treatments": { 
    gradient: "from-emerald-500/10 via-emerald-500/5 to-transparent", 
    border: "border-emerald-500/20" 
  },
  components: { 
    gradient: "from-sky-500/10 via-sky-500/5 to-transparent", 
    border: "border-sky-500/20" 
  },
};

export default function CostingOverview() {
  const { data: trussData, isLoading: trussLoading } = useQuery<TrussCostingsResponse>({
    queryKey: ["/api/components/costings"],
  });

  const { data: ibeamData, isLoading: ibeamLoading } = useQuery<IBeamCostingsResponse>({
    queryKey: ["/api/components/ibeam/costings"],
  });

  const isLoading = trussLoading || ibeamLoading;

  const trussCostings = trussData?.costings ?? [];
  const ibeamCostings = ibeamData?.costings ?? [];

  const totalCostingsCount = (trussData?.total ?? 0) + (ibeamData?.total ?? 0);
  const trussCount = trussData?.total ?? 0;
  const ibeamCount = ibeamData?.total ?? 0;

  const allValues = [
    ...trussCostings.map(c => c.sellPricePence ?? c.totalManufacturedCostPence ?? 0),
    ...ibeamCostings.map(c => c.sellingPricePence ?? c.totalCostPence ?? 0),
  ].filter(v => v > 0);
  
  const averageValue = allValues.length > 0 
    ? Math.round(allValues.reduce((a, b) => a + b, 0) / allValues.length) 
    : 0;

  const sevenDaysAgo = subDays(new Date(), 7);
  const recentTruss = trussCostings.filter(c => 
    c.createdAt && isAfter(new Date(c.createdAt), sevenDaysAgo)
  );
  const recentIBeam = ibeamCostings.filter(c => 
    c.createdAt && isAfter(new Date(c.createdAt), sevenDaysAgo)
  );
  const recentCostingsCount = recentTruss.length + recentIBeam.length;

  type CombinedCosting = {
    id: string;
    costingNumber: string;
    name: string;
    description: string | null;
    totalCost: number;
    sellPrice: number;
    createdAt: Date | string | null;
    type: 'truss' | 'ibeam';
    detailUrl: string;
  };

  const combinedCostings: CombinedCosting[] = [
    ...trussCostings.map(c => ({
      id: c.id,
      costingNumber: c.costingNumber,
      name: c.name,
      description: c.description,
      totalCost: c.totalManufacturedCostPence ?? 0,
      sellPrice: c.sellPricePence ?? 0,
      createdAt: c.createdAt,
      type: 'truss' as const,
      detailUrl: `/costing/components/costings/${c.id}`,
    })),
    ...ibeamCostings.map(c => ({
      id: c.id,
      costingNumber: c.costingNumber,
      name: c.name,
      description: c.description,
      totalCost: c.totalCostPence ?? 0,
      sellPrice: c.sellingPricePence ?? 0,
      createdAt: c.createdAt,
      type: 'ibeam' as const,
      detailUrl: `/costing/components/ibeam/costings/${c.id}`,
    })),
  ].sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return dateB - dateA;
  }).slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Costing Portal"
        description="Product costing and pricing management for all WJ Group divisions"
        icon={<Calculator className="h-5 w-5 text-primary" />}
      />

      <PageSection title="Costing Metrics" description="Overview of all costing activity">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="costing-stats-grid">
          <StatCard
            title="Total Costings"
            value={isLoading ? "-" : totalCostingsCount}
            icon={FileText}
            variant="blue"
            loading={isLoading}
            testId="stat-total-costings"
          />
          <StatCard
            title="Average Value"
            value={isLoading ? "-" : formatCurrency(averageValue)}
            icon={TrendingUp}
            variant="green"
            loading={isLoading}
            testId="stat-average-value"
          />
          <StatCard
            title="Truss Costings"
            value={isLoading ? "-" : trussCount}
            changeLabel={ibeamCount > 0 ? `${ibeamCount} I-Beam costings` : undefined}
            icon={Blocks}
            variant="orange"
            loading={isLoading}
            testId="stat-truss-costings"
          />
          <StatCard
            title="Last 7 Days"
            value={isLoading ? "-" : recentCostingsCount}
            icon={Clock}
            variant="red"
            loading={isLoading}
            testId="stat-recent-costings"
          />
        </div>
      </PageSection>

      <PageSection title="Recent Costings" description="Latest costing calculations across all divisions">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="recent-costings-loading">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <Skeleton className="h-5 w-32 mb-2" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <div className="flex justify-between">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : combinedCostings.length === 0 ? (
          <Card className="p-8" data-testid="recent-costings-empty">
            <div className="flex flex-col items-center justify-center text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-1">No costings yet</h3>
              <p className="text-muted-foreground mb-4">
                Start by creating your first costing using one of the division tools below.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="recent-costings-grid">
            {combinedCostings.map((costing) => (
              <Link key={costing.id} href={costing.detailUrl}>
                <Card 
                  className="cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 h-full group"
                  data-testid={`card-costing-${costing.id}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {costing.type === 'truss' ? (
                          <Blocks className="h-4 w-4 text-sky-500 flex-shrink-0" />
                        ) : (
                          <Construction className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                        )}
                        <CardTitle 
                          className="text-sm font-semibold truncate"
                          style={{ color: "#F28C00" }}
                          data-testid={`text-costing-number-${costing.id}`}
                        >
                          {costing.costingNumber}
                        </CardTitle>
                      </div>
                      <Badge 
                        variant="outline" 
                        className="text-xs flex-shrink-0"
                        data-testid={`badge-type-${costing.id}`}
                      >
                        {costing.type === 'truss' ? 'Truss' : 'I-Beam'}
                      </Badge>
                    </div>
                    <CardDescription 
                      className="line-clamp-1"
                      data-testid={`text-costing-name-${costing.id}`}
                    >
                      {costing.name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {costing.description && (
                      <p 
                        className="text-sm text-muted-foreground line-clamp-2"
                        data-testid={`text-costing-description-${costing.id}`}
                      >
                        {costing.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span data-testid={`text-costing-date-${costing.id}`}>
                          {costing.createdAt 
                            ? format(new Date(costing.createdAt), "dd MMM yyyy")
                            : "-"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span 
                          className="font-semibold"
                          data-testid={`text-costing-price-${costing.id}`}
                        >
                          {formatCurrency(costing.sellPrice || costing.totalCost)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-xs text-primary flex items-center gap-1">
                        View details
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </PageSection>

      <PageSection title="Division Costing Tools">
        <div className="grid gap-4 md:grid-cols-2">
          {Object.values(COSTING_DIVISIONS).map((division) => {
            const colors = divisionColors[division.id] || { gradient: "", border: "" };
            return (
              <Link key={division.id} href={division.menuItems[0].url}>
                <Card 
                  className={`cursor-pointer transition-all-normal hover:shadow-md hover:-translate-y-0.5 bg-gradient-to-br ${colors.gradient} border ${colors.border} group`}
                  data-testid={`card-division-${division.id}`}
                >
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      {division.logo ? (
                        <img 
                          src={division.logo} 
                          alt={`${division.title} logo`}
                          className="h-10 w-auto object-contain transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div 
                          className="flex h-12 w-12 items-center justify-center rounded-xl transition-transform group-hover:scale-110"
                          style={{ backgroundColor: `${division.color}15` }}
                        >
                          <division.icon 
                            className="h-6 w-6" 
                            style={{ color: division.color }}
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <CardTitle className="flex items-center justify-between gap-2">
                          {division.title}
                          <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                        </CardTitle>
                        <CardDescription>{division.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2 flex-wrap">
                      {division.menuItems.slice(1).map((item) => (
                        <span 
                          key={item.title}
                          className="text-xs px-2.5 py-1 rounded-full bg-background/80 text-muted-foreground border border-border/50"
                        >
                          {item.title}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </PageSection>

      <PageSection title="Quick Access" description="Common costing tasks across all divisions">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/costing/products">
            <Card 
              className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group"
              data-testid="card-quick-access-products"
            >
              <CardContent className="pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 transition-transform group-hover:scale-110">
                    <Package className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">All Products</p>
                    <p className="text-xs text-muted-foreground">View and manage products</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/costing/components/costings">
            <Card 
              className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group"
              data-testid="card-quick-access-truss"
            >
              <CardContent className="pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/10 transition-transform group-hover:scale-110">
                    <Blocks className="h-4 w-4 text-sky-500" />
                  </div>
                  <div>
                    <p className="font-medium">Truss Costings</p>
                    <p className="text-xs text-muted-foreground">View all truss costings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/costing/components/ibeam/costings">
            <Card 
              className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group"
              data-testid="card-quick-access-ibeam"
            >
              <CardContent className="pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 transition-transform group-hover:scale-110">
                    <Construction className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div>
                    <p className="font-medium">I-Beam Costings</p>
                    <p className="text-xs text-muted-foreground">View all I-beam costings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/costing/components/calculator">
            <Card 
              className="cursor-pointer transition-all-normal hover:shadow-sm hover:-translate-y-0.5 group"
              data-testid="card-quick-access-calculator"
            >
              <CardContent className="pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 transition-transform group-hover:scale-110">
                    <Calculator className="h-4 w-4 text-orange-500" />
                  </div>
                  <div>
                    <p className="font-medium">New Costing</p>
                    <p className="text-xs text-muted-foreground">Create a new calculation</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </PageSection>
    </div>
  );
}

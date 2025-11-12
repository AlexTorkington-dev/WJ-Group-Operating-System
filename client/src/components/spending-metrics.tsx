import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PoundSterling, TrendingUp, Package } from "lucide-react";
import type { Company } from "@shared/schema";

interface SpendingMetricsProps {
  company: Company;
}

export function SpendingMetrics({ company }: SpendingMetricsProps) {
  const currentYear = new Date().getFullYear();
  const currentYearSpendPounds = company.currentYearSpend ? company.currentYearSpend / 100 : 0;
  
  // Parse yearly spending from JSON
  const yearlySpending = company.yearlySpending as Record<string, number> | null;
  const yearlyData = yearlySpending
    ? Object.entries(yearlySpending)
        .map(([year, amount]) => ({
          year: parseInt(year),
          amount: amount / 100, // Convert pence to pounds
        }))
        .sort((a, b) => b.year - a.year)
    : [];

  // Calculate total all-time spend
  const totalSpend = yearlyData.reduce((sum, item) => sum + item.amount, 0) + currentYearSpendPounds;

  const productsTreated = company.productsTreated || [];
  const productsAntiSlipped = company.productsAntiSlipped || [];

  // Check if there's any spending data to display
  const hasSpendingData = currentYearSpendPounds > 0 || yearlyData.length > 0;
  const hasProductData = productsTreated.length > 0 || productsAntiSlipped.length > 0;

  if (!hasSpendingData && !hasProductData) {
    return null; // Don't show the component if there's no data
  }

  return (
    <Card data-testid="card-spending-metrics">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Customer Spending Data
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {hasSpendingData && (
          <>
            {/* Current Year Spend */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">
                  {currentYear} Spend
                </span>
                <div className="flex items-center gap-1">
                  <PoundSterling className="h-4 w-4 text-primary" />
                  <span className="text-2xl font-bold" data-testid="text-current-year-spend">
                    {currentYearSpendPounds.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Historical Spending */}
            {yearlyData.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium">Historical Spending</h4>
                <div className="space-y-2">
                  {yearlyData.map(({ year, amount }) => (
                    <div key={year} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{year}</span>
                      <span className="font-medium" data-testid={`text-spend-${year}`}>
                        £{amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-2">
                  <div className="flex items-center justify-between font-medium">
                    <span>Total Lifetime Spend</span>
                    <div className="flex items-center gap-1">
                      <PoundSterling className="h-4 w-4" />
                      <span data-testid="text-total-spend">
                        {totalSpend.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Products */}
        {hasProductData && (
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-sm font-medium">
              <Package className="h-4 w-4" />
              Products & Services
            </h4>
            
            {productsTreated.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">Treated</span>
                <div className="flex flex-wrap gap-2">
                  {productsTreated.map((product, index) => (
                    <Badge key={index} variant="secondary" data-testid={`badge-treated-${index}`}>
                      {product}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {productsAntiSlipped.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">Anti-Slipped</span>
                <div className="flex flex-wrap gap-2">
                  {productsAntiSlipped.map((product, index) => (
                    <Badge key={index} variant="secondary" data-testid={`badge-anti-slipped-${index}`}>
                      {product}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

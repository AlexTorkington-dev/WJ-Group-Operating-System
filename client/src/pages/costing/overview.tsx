import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Link } from "wouter";
import { COSTING_DIVISIONS } from "@/lib/navigation-config";
import { ArrowRight } from "lucide-react";

export default function CostingOverview() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Costing Portal</h1>
        <p className="text-muted-foreground">
          Product costing and pricing management for all divisions
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {Object.values(COSTING_DIVISIONS).map((division) => (
          <Link key={division.id} href={division.menuItems[0].url}>
            <Card className="cursor-pointer hover-elevate transition-all">
              <CardHeader>
                <div className="flex items-center gap-4">
                  {division.logo ? (
                    <img 
                      src={division.logo} 
                      alt={`${division.title} logo`}
                      className="h-10 w-auto object-contain"
                    />
                  ) : (
                    <div 
                      className="flex h-12 w-12 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${division.color}20` }}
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
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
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
                      className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground"
                    >
                      {item.title}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Access</CardTitle>
          <CardDescription>
            Common costing tasks across all divisions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/costing/products">
              <Card className="cursor-pointer hover-elevate">
                <CardContent className="pt-4">
                  <p className="font-medium">All Products</p>
                  <p className="text-xs text-muted-foreground">View and manage all products</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

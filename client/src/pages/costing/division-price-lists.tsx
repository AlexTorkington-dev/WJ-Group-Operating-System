import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { COSTING_DIVISIONS, getCostingDivisionFromPath } from "@/lib/navigation-config";
import { Plus, FileText } from "lucide-react";

export default function DivisionPriceLists() {
  const [location] = useLocation();
  const divisionId = getCostingDivisionFromPath(location);
  const division = divisionId ? COSTING_DIVISIONS[divisionId] : null;

  if (!division) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Division not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {division.logo ? (
            <img 
              src={division.logo} 
              alt={`${division.title} logo`}
              className="h-10 w-auto object-contain"
            />
          ) : (
            <div 
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${division.color}20` }}
            >
              <division.icon 
                className="h-5 w-5" 
                style={{ color: division.color }}
              />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">
              {division.title} Price Lists
            </h1>
            <p className="text-muted-foreground">
              Manage pricing for {division.title} products
            </p>
          </div>
        </div>
        <Button disabled data-testid="button-new-price-list">
          <Plus className="h-4 w-4 mr-2" />
          New Price List
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle>Price Lists</CardTitle>
              <CardDescription>Coming soon</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            The price list management system for {division.title} is currently under development. You will be able to:
          </p>
          <ul className="list-disc pl-6 mt-4 space-y-2 text-muted-foreground">
            <li>Create and manage versioned price lists</li>
            <li>Set effective dates for pricing changes</li>
            <li>Apply bulk pricing updates</li>
            <li>Import and export price lists</li>
            <li>Track pricing history</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

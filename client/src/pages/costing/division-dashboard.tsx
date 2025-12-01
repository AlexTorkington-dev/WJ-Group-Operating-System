import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { COSTING_DIVISIONS, getCostingDivisionFromPath } from "@/lib/navigation-config";
import { Package, FileText, Calculator, TrendingUp } from "lucide-react";
import { Link } from "wouter";

export default function DivisionDashboard() {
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

  const stats = [
    { title: "Products", value: "0", icon: Package, href: `${division.menuItems[0].url.replace(/\/[^/]*$/, '')}/products` },
    { title: "Price Lists", value: "0", icon: FileText, href: `${division.menuItems[0].url.replace(/\/[^/]*$/, '')}/price-lists` },
    { title: "Calculations", value: "0", icon: Calculator, href: `${division.menuItems[0].url.replace(/\/[^/]*$/, '')}/calculator` },
    { title: "Revenue", value: "£0", icon: TrendingUp, href: "#" },
  ];

  return (
    <div className="space-y-6">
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
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">
            {division.title}
          </h1>
          <p className="text-muted-foreground">{division.description}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="cursor-pointer hover-elevate">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks for {division.title}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {division.menuItems.slice(1).map((item) => (
              <Link key={item.title} href={item.url}>
                <div className="flex items-center gap-3 p-3 rounded-lg hover-elevate cursor-pointer">
                  <item.icon className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{item.title}</span>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest updates for {division.title}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <p>No recent activity</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

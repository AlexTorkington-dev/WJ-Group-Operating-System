import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ClipboardList, Truck, Package, TrendingUp } from "lucide-react";

export default function SOPDashboard() {
  const stats = [
    { title: "Open Orders", value: "0", icon: ClipboardList, change: "+0%" },
    { title: "Pending Dispatch", value: "0", icon: Truck, change: "+0%" },
    { title: "Items in Stock", value: "0", icon: Package, change: "+0%" },
    { title: "Monthly Revenue", value: "£0", icon: TrendingUp, change: "+0%" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Sales Order Processing</h1>
        <p className="text-muted-foreground">
          Manage orders, dispatch, and fulfilment
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.change} from last month</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Coming Soon</CardTitle>
          <CardDescription>
            The Sales Order Processing module is under development. This section will include:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>Order creation and management</li>
            <li>Order tracking and status updates</li>
            <li>Dispatch scheduling and management</li>
            <li>Inventory integration</li>
            <li>Delivery confirmation and proof of delivery</li>
            <li>Customer notifications</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

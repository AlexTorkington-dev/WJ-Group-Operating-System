import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Truck } from "lucide-react";

export default function SOPDispatch() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Dispatch</h1>
        <p className="text-muted-foreground">
          Schedule and manage order dispatch
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Truck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle>Dispatch Module</CardTitle>
              <CardDescription>Coming soon</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            The dispatch management system is currently under development. You will be able to:
          </p>
          <ul className="list-disc pl-6 mt-4 space-y-2 text-muted-foreground">
            <li>Schedule deliveries and pickups</li>
            <li>Assign drivers and vehicles</li>
            <li>Track delivery status in real-time</li>
            <li>Capture proof of delivery</li>
            <li>Manage returns and re-deliveries</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

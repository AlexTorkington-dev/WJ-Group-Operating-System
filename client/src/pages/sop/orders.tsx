import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, ClipboardList } from "lucide-react";

export default function SOPOrders() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Orders</h1>
          <p className="text-muted-foreground">
            Manage sales orders and fulfilment
          </p>
        </div>
        <Button disabled data-testid="button-new-order">
          <Plus className="h-4 w-4 mr-2" />
          New Order
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle>Orders Module</CardTitle>
              <CardDescription>Coming soon</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            The orders management system is currently under development. You will be able to:
          </p>
          <ul className="list-disc pl-6 mt-4 space-y-2 text-muted-foreground">
            <li>Create and manage sales orders</li>
            <li>Link orders to quotes and deals</li>
            <li>Track order status and progress</li>
            <li>Generate order confirmations and invoices</li>
            <li>View order history and analytics</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

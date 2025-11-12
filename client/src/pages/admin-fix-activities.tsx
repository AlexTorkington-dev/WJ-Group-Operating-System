import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, Link as LinkIcon, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function AdminFixActivities() {
  const { toast } = useToast();
  const [fixing, setFixing] = useState(false);

  const { data: unlinkedData, isLoading, error, isError } = useQuery<{
    total: number;
    activities: any[];
  }>({
    queryKey: ['/api/admin/unlinked-activities'],
    retry: false,
  });

  const autoFixMutation = useMutation({
    mutationFn: async () => {
      if (!unlinkedData?.activities) return { success: 0 };

      // Build updates from suggested matches
      const updates = unlinkedData.activities
        .filter((item: any) => item.suggestedCompany || item.suggestedContact)
        .map((item: any) => ({
          activityId: item.activity.id,
          companyId: item.suggestedCompany?.id || item.activity.companyId,
          contactId: item.suggestedContact?.id || item.activity.contactId,
        }));

      const response = await apiRequest("POST", "/api/admin/link-activities", {
        updates,
        dryRun: false,
      });

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Success!",
        description: `Fixed ${data.success} activity linkages`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/unlinked-activities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activities'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to fix linkages",
        variant: "destructive",
      });
    },
  });

  const handleAutoFix = async () => {
    // Block if no fixable updates
    if (fixableCount === 0) {
      toast({
        title: "No Fixable Activities",
        description: "There are no activities that can be automatically fixed.",
        variant: "destructive",
      });
      return;
    }

    setFixing(true);
    try {
      await autoFixMutation.mutateAsync();
    } finally {
      setFixing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Show error if user is not authorized
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    const isForbidden = errorMessage.includes("403") || errorMessage.includes("Forbidden");

    return (
      <div className="flex items-center justify-center p-8">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              {isForbidden ? "Admin Access Required" : "Error"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              {isForbidden
                ? "You need admin privileges to access this page. Please contact your system administrator."
                : `Failed to load admin data: ${errorMessage}`}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const unlinkedCount = unlinkedData?.total || 0;
  const fixableCount = unlinkedData?.activities?.filter(
    (item: any) => item.suggestedCompany || item.suggestedContact
  ).length || 0;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Fix Activity Linkages</h1>
        <p className="text-muted-foreground mt-2">
          Automatically link activities to their companies and contacts based on deal relationships
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Activity Status</CardTitle>
            <CardDescription>
              Current state of activity linkages in the system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Unlinked Activities</span>
              <span className="text-2xl font-bold" data-testid="text-unlinked-count">
                {unlinkedCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Auto-Fixable</span>
              <span className="text-2xl font-bold text-green-600" data-testid="text-fixable-count">
                {fixableCount}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Auto-Fix Tool</CardTitle>
            <CardDescription>
              Automatically link activities using deal relationships
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {unlinkedCount === 0 ? (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  All activities are properly linked! No action needed.
                </AlertDescription>
              </Alert>
            ) : fixableCount === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Found {unlinkedCount} unlinked activities, but none can be auto-fixed. 
                  They may need manual linking.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    This will automatically link {fixableCount} activities to their companies 
                    and contacts based on associated deals.
                  </AlertDescription>
                </Alert>
                <Button
                  onClick={handleAutoFix}
                  disabled={fixing || autoFixMutation.isPending}
                  className="w-full"
                  data-testid="button-auto-fix"
                >
                  {fixing || autoFixMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Fixing Linkages...
                    </>
                  ) : (
                    <>
                      <LinkIcon className="mr-2 h-4 w-4" />
                      Auto-Fix {fixableCount} Activities
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {unlinkedData?.activities && unlinkedData.activities.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>
              Activities that will be linked (showing first 10)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {unlinkedData.activities.slice(0, 10).map((item: any) => (
                <div
                  key={item.activity.id}
                  className="flex items-center justify-between p-3 border rounded-md"
                  data-testid={`preview-activity-${item.activity.id}`}
                >
                  <div className="flex-1">
                    <div className="font-medium">{item.activity.title}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.activity.type} • {new Date(item.activity.activityDate).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-sm text-right">
                    {item.suggestedCompany && (
                      <div className="text-green-600">
                        → {item.suggestedCompany.name}
                      </div>
                    )}
                    {item.suggestedContact && (
                      <div className="text-blue-600">
                        → {item.suggestedContact.firstName} {item.suggestedContact.lastName}
                      </div>
                    )}
                    {!item.suggestedCompany && !item.suggestedContact && (
                      <div className="text-muted-foreground">No match found</div>
                    )}
                  </div>
                </div>
              ))}
              {unlinkedData.activities.length > 10 && (
                <div className="text-sm text-muted-foreground text-center pt-2">
                  ... and {unlinkedData.activities.length - 10} more
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, XCircle, Loader2, Database } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function MigratePage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesResult, setActivitiesResult] = useState<any>(null);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  const handleMigrate = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await apiRequest("POST", "/api/migrate-data", {});
      const data = await res.json();
      
      if (res.ok) {
        setResult(data);
      } else {
        setError(data.message || "Migration failed");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during migration");
    } finally {
      setLoading(false);
    }
  };

  const handleActivitiesMigrate = async () => {
    setActivitiesLoading(true);
    setActivitiesError(null);
    setActivitiesResult(null);

    try {
      const res = await apiRequest("POST", "/api/migrate-activities", {});
      const data = await res.json();
      
      if (res.ok) {
        setActivitiesResult(data);
      } else {
        setActivitiesError(data.message || "Activities migration failed");
      }
    } catch (err: any) {
      setActivitiesError(err.message || "An error occurred during activities migration");
    } finally {
      setActivitiesLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-8 max-w-2xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Database className="h-8 w-8 text-primary" />
            <div>
              <CardTitle>Data Migration</CardTitle>
              <CardDescription>
                Import companies, contacts, and deals from development to production
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              <strong>Important:</strong> This migration should only be run <strong>once</strong> when
              deploying to production for the first time. It will import:
              <ul className="list-disc ml-6 mt-2">
                <li>1,223 companies</li>
                <li>1,997 contacts</li>
                <li>873 deals (with DeckWright/FireWright categorization)</li>
                <li>5,024 activities (meetings, calls, site visits)</li>
              </ul>
            </AlertDescription>
          </Alert>

          {!result && !error && (
            <Button
              onClick={handleMigrate}
              disabled={loading}
              className="w-full"
              size="lg"
              data-testid="button-migrate"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Migrating data...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Start Migration
                </>
              )}
            </Button>
          )}

          {result && (
            <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                <strong>Migration completed successfully!</strong>
                <div className="mt-2 space-y-1">
                  <div>✓ Imported {result.imported?.companies || 0} companies</div>
                  <div>✓ Imported {result.imported?.contacts || 0} contacts</div>
                  <div>✓ Imported {result.imported?.deals || 0} deals</div>
                  <div>✓ Imported {result.imported?.activities || 0} activities</div>
                </div>
                <div className="mt-4">
                  <p className="font-semibold">All users can now see the data!</p>
                  <p className="text-sm mt-1">You can safely close this page.</p>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert className="bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
              <XCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 dark:text-red-200">
                <strong>Migration failed:</strong>
                <div className="mt-2">{error}</div>
                {error.includes("already completed") && (
                  <div className="mt-2 text-sm">
                    The database already contains data. The migration has been run before.
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Database className="h-8 w-8 text-primary" />
            <div>
              <CardTitle>Activities Migration</CardTitle>
              <CardDescription>
                Import 5,024 activities (meetings, calls, site visits) separately
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              If the main migration already completed but activities are missing, use this button to import just the activities data.
            </AlertDescription>
          </Alert>

          {!activitiesResult && !activitiesError && (
            <Button
              onClick={handleActivitiesMigrate}
              disabled={activitiesLoading}
              className="w-full"
              size="lg"
              data-testid="button-migrate-activities"
            >
              {activitiesLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Migrating activities...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Import Activities
                </>
              )}
            </Button>
          )}

          {activitiesResult && (
            <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                <strong>Activities migration completed!</strong>
                <div className="mt-2">
                  ✓ Imported {activitiesResult.imported?.activities || 0} activities
                </div>
                <div className="mt-4">
                  <p className="font-semibold">Activities are now available!</p>
                  <p className="text-sm mt-1">Check the Activities and Analytics pages.</p>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {activitiesError && (
            <Alert className="bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
              <XCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 dark:text-red-200">
                <strong>Activities migration failed:</strong>
                <div className="mt-2">{activitiesError}</div>
                {activitiesError.includes("already completed") && (
                  <div className="mt-2 text-sm">
                    Activities have already been imported.
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

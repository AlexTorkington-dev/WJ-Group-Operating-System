import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, GraduationCap, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const COMPLYSURE_URL = "https://comply-sure.replit.app/";

export default function PeopleSafetyDashboard() {
  return (
    <div className="flex flex-col h-full" data-testid="people-safety-dashboard">
      <div className="flex-shrink-0">
        <PageHeader
          title="People & Safety"
          description="HR, training records, health & safety compliance"
          icon={<Shield className="h-5 w-5 text-primary" />}
          testId="people-safety-page-header"
          actions={
            <div className="flex gap-2">
              <Link href="/people/training-matrix">
                <Button variant="outline" size="sm" data-testid="button-training-matrix">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Training Matrix
                </Button>
              </Link>
              <a 
                href={COMPLYSURE_URL} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm" data-testid="button-open-fullscreen">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Full Screen
                </Button>
              </a>
            </div>
          }
        />
      </div>

      <Tabs defaultValue="complysure" className="flex-1 flex flex-col mt-4">
        <TabsList className="w-fit" data-testid="people-safety-tabs">
          <TabsTrigger value="complysure" data-testid="tab-complysure">
            <Shield className="h-4 w-4 mr-2" />
            ComplySure Platform
          </TabsTrigger>
          <TabsTrigger value="training" data-testid="tab-training">
            <GraduationCap className="h-4 w-4 mr-2" />
            Training Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="complysure" className="flex-1 mt-4" data-testid="tab-content-complysure">
          <div className="w-full h-full min-h-[600px] rounded-lg border bg-card overflow-hidden">
            <iframe
              src={COMPLYSURE_URL}
              title="ComplySure - HR & Health & Safety Platform"
              className="w-full h-full min-h-[600px]"
              style={{ border: 'none' }}
              allow="clipboard-read; clipboard-write"
              data-testid="iframe-complysure"
            />
          </div>
        </TabsContent>

        <TabsContent value="training" className="flex-1 mt-4" data-testid="tab-content-training">
          <div className="rounded-lg border bg-card p-8">
            <div className="flex flex-col items-center justify-center text-center">
              <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-1">Training Management</h3>
              <p className="text-muted-foreground max-w-md mb-4">
                View and manage employee training records, certifications, and compliance across all departments.
              </p>
              <Link href="/people/training-matrix">
                <Button data-testid="button-view-training-matrix">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  View Training Matrix
                </Button>
              </Link>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

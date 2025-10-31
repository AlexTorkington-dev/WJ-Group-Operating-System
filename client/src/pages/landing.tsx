import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, TrendingUp, Users, Calendar, BarChart3, AlertTriangle } from "lucide-react";
import wjLogo from "@assets/wj-group-logo.png";

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b">
        <div className="container mx-auto flex h-20 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <img src={wjLogo} alt="WJ Group" className="h-10 w-auto object-contain" />
            <span className="text-lg font-semibold">WJ Group CRM</span>
          </div>
          <Button asChild data-testid="button-login">
            <a href="/api/login">Log In</a>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="container mx-auto px-6 py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              WJ Group Customer Relationship Management
            </h1>
            <p className="mt-6 text-lg text-muted-foreground md:text-xl">
              Streamline your timber engineering business operations. Manage contacts, track deals, monitor multi-site sales funnels, log activities, and ensure quality across all customer touchpoints.
            </p>
            <div className="mt-8">
              <Button size="lg" asChild data-testid="button-get-started">
                <a href="/api/login">Get Started</a>
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t bg-muted/30 py-16">
          <div className="container mx-auto px-6">
            <h2 className="mb-12 text-center text-2xl font-semibold md:text-3xl">
              Everything You Need to Manage Customer Relationships
            </h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Contact Management</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Organize contacts and companies with detailed profiles and relationship tracking.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                    <TrendingUp className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Deal Pipeline</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Track opportunities through customizable stages and manage your sales process.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Sales Funnel</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Monitor orders by site, track stages from opportunity to completion.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                    <Calendar className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Activity Logging</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Record meetings, calls, and site visits with comprehensive activity history.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                    <AlertTriangle className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Quality Tracking</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Log and track customer issues and quality concerns across all sites.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex flex-col items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Weekly Reports</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Generate comprehensive reports of activities, meetings, and key insights.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-6 py-16 text-center">
          <h2 className="text-2xl font-semibold md:text-3xl">Ready to get started?</h2>
          <p className="mt-4 text-muted-foreground">
            Log in to access your CRM dashboard and start managing your customer relationships.
          </p>
          <div className="mt-8">
            <Button size="lg" asChild data-testid="button-login-footer">
              <a href="/api/login">Log In Now</a>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-6">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} WJ Group. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

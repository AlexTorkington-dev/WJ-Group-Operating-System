import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import RequestReset from "@/pages/request-reset";
import ResetPassword from "@/pages/reset-password";
import Dashboard from "@/pages/dashboard";
import Companies from "@/pages/companies";
import CompanyDetail from "@/pages/company-detail";
import Contacts from "@/pages/contacts";
import Deals from "@/pages/deals";
import DealDetail from "@/pages/deal-detail";
import Activities from "@/pages/activities";
import SalesFunnel from "@/pages/sales-funnel";
import Quality from "@/pages/quality";
import ActivityAnalytics from "@/pages/activity-analytics";
import OpportunitiesAnalytics from "@/pages/opportunities-analytics";
import ImportSpending from "@/pages/import-spending";
import AdminFixActivities from "@/pages/admin-fix-activities";
import PasswordResetManager from "@/pages/admin/password-reset-manager";
import MigratePage from "@/pages/migrate";
import Quotes from "@/pages/quotes";
import QuoteEditor from "@/pages/quote-editor";
import Products from "@/pages/products";
import NotFound from "@/pages/not-found";
import { Redirect } from "wouter";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading || !isAuthenticated) {
    return (
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/request-reset" component={RequestReset} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3.5rem",
  };

  return (
    <SidebarProvider defaultOpen={true} style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-muted/30">
        <AppSidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <AppHeader />
          <main className="flex-1 overflow-auto p-6">
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/companies/:id" component={CompanyDetail} />
              <Route path="/companies" component={Companies} />
              <Route path="/contacts" component={Contacts} />
              <Route path="/deals/:id" component={DealDetail} />
              <Route path="/deals" component={Deals} />
              <Route path="/activities" component={Activities} />
              <Route path="/sales-funnel" component={SalesFunnel} />
              <Route path="/quality" component={Quality} />
              <Route path="/activity-analytics" component={ActivityAnalytics} />
              <Route path="/opportunities-analytics" component={OpportunitiesAnalytics} />
              <Route path="/analytics">
                {() => <Redirect to="/activity-analytics" />}
              </Route>
              <Route path="/import-spending" component={ImportSpending} />
              <Route path="/quotes/new" component={QuoteEditor} />
              <Route path="/quotes/:id/edit" component={QuoteEditor} />
              <Route path="/quotes/:id" component={QuoteEditor} />
              <Route path="/quotes" component={Quotes} />
              <Route path="/products" component={Products} />
              <Route path="/admin/fix-activities" component={AdminFixActivities} />
              <Route path="/admin/password-reset" component={PasswordResetManager} />
              <Route path="/migrate" component={MigratePage} />
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

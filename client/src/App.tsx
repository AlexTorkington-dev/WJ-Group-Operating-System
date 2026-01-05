import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { CommandPalette } from "@/components/command-palette";
import { useAuth } from "@/hooks/useAuth";

import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import RequestReset from "@/pages/request-reset";
import ResetPassword from "@/pages/reset-password";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import CRMDashboard from "@/pages/crm/index";
import CRMCompanies from "@/pages/crm/companies";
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
import UserAdmin from "@/pages/admin/users";
import MigratePage from "@/pages/migrate";
import Quotes from "@/pages/quotes";
import QuoteEditor from "@/pages/quote-editor";
import Products from "@/pages/products";
import NotFound from "@/pages/not-found";

import MaintenanceDashboard from "@/pages/maintenance/index";
import TransportDashboard from "@/pages/transport/index";
import TransportVehicles from "@/pages/transport/vehicles";
import TransportDrivers from "@/pages/transport/drivers";
import TransportJourneys from "@/pages/transport/journeys";
import TransportMaintenance from "@/pages/transport/maintenance";
import TransportSchedule from "@/pages/transport/schedule";
import PeopleSafetyDashboard from "@/pages/people/index";
import PeopleTrainingMatrix from "@/pages/people/training-matrix";
import ProjectsDashboard from "@/pages/projects/index";

import CostingOverview from "@/pages/costing/overview";
import CostingProducts from "@/pages/costing/products";
import DivisionDashboard from "@/pages/costing/division-dashboard";
import DivisionProducts from "@/pages/costing/division-products";
import DivisionPriceLists from "@/pages/costing/division-price-lists";
import DivisionCalculator from "@/pages/costing/division-calculator";
import ComponentsCalculator from "@/pages/costing/components/calculator";
import IBeamCalculator from "@/pages/costing/components/ibeam-calculator";
import CostingsList from "@/pages/costing/components/costings-list";
import CostingDetail from "@/pages/costing/components/costing-detail";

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
      <CommandPalette />
      <div className="flex h-screen w-full bg-muted/30">
        <AppSidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <AppHeader />
          <main className="flex-1 overflow-auto p-6">
            <Switch>
              <Route path="/" component={Home} />
              <Route path="/home" component={Home} />

              <Route path="/crm" component={CRMDashboard} />
              <Route path="/crm/companies/:id" component={CompanyDetail} />
              <Route path="/crm/companies" component={CRMCompanies} />
              <Route path="/crm/contacts" component={Contacts} />
              <Route path="/crm/deals/:id" component={DealDetail} />
              <Route path="/crm/deals" component={Deals} />
              <Route path="/crm/activities" component={Activities} />
              <Route path="/crm/sales-funnel" component={SalesFunnel} />
              <Route path="/crm/quality" component={Quality} />
              <Route path="/crm/quotes/new" component={QuoteEditor} />
              <Route path="/crm/quotes/:id/edit" component={QuoteEditor} />
              <Route path="/crm/quotes/:id" component={QuoteEditor} />
              <Route path="/crm/quotes" component={Quotes} />
              <Route path="/crm/analytics">
                {() => <Redirect to="/crm/analytics/activity" />}
              </Route>
              <Route path="/crm/analytics/activity" component={ActivityAnalytics} />
              <Route path="/crm/analytics/opportunities" component={OpportunitiesAnalytics} />
              <Route path="/crm/import-spending" component={ImportSpending} />
              <Route path="/crm/admin/fix-activities" component={AdminFixActivities} />
              <Route path="/crm/admin/password-reset" component={PasswordResetManager} />
              <Route path="/crm/admin/users" component={UserAdmin} />

              <Route path="/maintenance" component={MaintenanceDashboard} />
              <Route path="/transport" component={TransportDashboard} />
              <Route path="/transport/vehicles" component={TransportVehicles} />
              <Route path="/transport/drivers" component={TransportDrivers} />
              <Route path="/transport/journeys" component={TransportJourneys} />
              <Route path="/transport/schedule" component={TransportSchedule} />
              <Route path="/transport/maintenance" component={TransportMaintenance} />
              <Route path="/people" component={PeopleSafetyDashboard} />
              <Route path="/people/training-matrix" component={PeopleTrainingMatrix} />
              {/* Redirects for old HR and H&S routes */}
              <Route path="/hr">{() => <Redirect to="/people" />}</Route>
              <Route path="/hr/training-matrix">{() => <Redirect to="/people/training-matrix" />}</Route>
              <Route path="/hs">{() => <Redirect to="/people" />}</Route>
              <Route path="/projects" component={ProjectsDashboard} />

              <Route path="/costing" component={CostingOverview} />
              <Route path="/costing/products" component={CostingProducts} />
              
              <Route path="/costing/deckwright" component={DivisionDashboard} />
              <Route path="/costing/deckwright/products" component={DivisionProducts} />
              <Route path="/costing/deckwright/price-lists" component={DivisionPriceLists} />
              <Route path="/costing/deckwright/calculator" component={DivisionCalculator} />
              
              <Route path="/costing/firewright" component={DivisionDashboard} />
              <Route path="/costing/firewright/products" component={DivisionProducts} />
              <Route path="/costing/firewright/price-lists" component={DivisionPriceLists} />
              <Route path="/costing/firewright/calculator" component={DivisionCalculator} />
              
              <Route path="/costing/timber-treatments" component={DivisionDashboard} />
              <Route path="/costing/timber-treatments/products" component={DivisionProducts} />
              <Route path="/costing/timber-treatments/price-lists" component={DivisionPriceLists} />
              <Route path="/costing/timber-treatments/calculator" component={DivisionCalculator} />
              
              <Route path="/costing/components" component={DivisionDashboard} />
              <Route path="/costing/components/products" component={DivisionProducts} />
              <Route path="/costing/components/price-lists" component={DivisionPriceLists} />
              <Route path="/costing/components/calculator" component={ComponentsCalculator} />
              <Route path="/costing/components/ibeam-calculator" component={IBeamCalculator} />
              <Route path="/costing/components/costings/:id" component={CostingDetail} />
              <Route path="/costing/components/costings" component={CostingsList} />

              <Route path="/migrate" component={MigratePage} />

              <Route path="/companies/:id">
                {(params) => <Redirect to={`/crm/companies/${params.id}`} />}
              </Route>
              <Route path="/companies">
                {() => <Redirect to="/crm/companies" />}
              </Route>
              <Route path="/contacts">
                {() => <Redirect to="/crm/contacts" />}
              </Route>
              <Route path="/deals/:id">
                {(params) => <Redirect to={`/crm/deals/${params.id}`} />}
              </Route>
              <Route path="/deals">
                {() => <Redirect to="/crm/deals" />}
              </Route>
              <Route path="/activities">
                {() => <Redirect to="/crm/activities" />}
              </Route>
              <Route path="/sales-funnel">
                {() => <Redirect to="/crm/sales-funnel" />}
              </Route>
              <Route path="/quality">
                {() => <Redirect to="/crm/quality" />}
              </Route>
              <Route path="/quotes">
                {() => <Redirect to="/crm/quotes" />}
              </Route>
              <Route path="/products">
                {() => <Redirect to="/costing/products" />}
              </Route>
              <Route path="/activity-analytics">
                {() => <Redirect to="/crm/analytics/activity" />}
              </Route>
              <Route path="/opportunities-analytics">
                {() => <Redirect to="/crm/analytics/opportunities" />}
              </Route>
              <Route path="/analytics">
                {() => <Redirect to="/crm/analytics/activity" />}
              </Route>
              <Route path="/import-spending">
                {() => <Redirect to="/crm/import-spending" />}
              </Route>
              <Route path="/admin/fix-activities">
                {() => <Redirect to="/crm/admin/fix-activities" />}
              </Route>
              <Route path="/admin/password-reset">
                {() => <Redirect to="/crm/admin/password-reset" />}
              </Route>

              {/* Allow reset-password to work even when logged in */}
              <Route path="/reset-password" component={ResetPassword} />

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

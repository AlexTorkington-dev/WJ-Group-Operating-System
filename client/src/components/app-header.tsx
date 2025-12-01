import { Bell, MessageSquare, Search, Settings, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useLocation, Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  SECTIONS, 
  COSTING_DIVISIONS, 
  getSectionFromPath, 
  getCostingDivisionFromPath 
} from "@/lib/navigation-config";

const routeTitles: Record<string, string> = {
  "/crm": "Dashboard",
  "/crm/companies": "Companies",
  "/crm/contacts": "Contacts",
  "/crm/deals": "Deals",
  "/crm/quotes": "Quotes",
  "/crm/activities": "Activities",
  "/crm/sales-funnel": "Sales Funnel",
  "/crm/quality": "Quality Issues",
  "/crm/analytics/activity": "Activity Analytics",
  "/crm/analytics/opportunities": "Opportunities Analytics",
  "/crm/import-spending": "Import Spending",
  "/crm/admin/fix-activities": "Fix Activity Links",
  "/crm/admin/password-reset": "Password Reset Manager",
  "/sop": "Dashboard",
  "/sop/orders": "Orders",
  "/sop/dispatch": "Dispatch",
  "/costing": "Overview",
  "/costing/products": "All Products",
};

function getBreadcrumbs(location: string): Array<{ label: string; href: string }> {
  const breadcrumbs: Array<{ label: string; href: string }> = [];
  
  const section = getSectionFromPath(location);
  
  if (!section || section === "home") {
    return [{ label: "Home", href: "/" }];
  }

  const sectionConfig = SECTIONS[section];
  const sectionUrl = sectionConfig.menuItems.length > 0 ? sectionConfig.menuItems[0].url : "/";
  breadcrumbs.push({ label: sectionConfig.title, href: sectionUrl });

  if (section === "crm") {
    if (location.includes("/companies/") && !location.endsWith("/companies")) {
      breadcrumbs.push({ label: "Companies", href: "/crm/companies" });
      breadcrumbs.push({ label: "Company Details", href: location });
      return breadcrumbs;
    }
    
    if (location.includes("/deals/") && !location.endsWith("/deals")) {
      breadcrumbs.push({ label: "Deals", href: "/crm/deals" });
      breadcrumbs.push({ label: "Deal Details", href: location });
      return breadcrumbs;
    }
    
    if (location.includes("/quotes/") && !location.endsWith("/quotes")) {
      breadcrumbs.push({ label: "Quotes", href: "/crm/quotes" });
      if (location.includes("/new")) {
        breadcrumbs.push({ label: "New Quote", href: location });
      } else if (location.includes("/edit")) {
        breadcrumbs.push({ label: "Edit Quote", href: location });
      } else {
        breadcrumbs.push({ label: "Quote Details", href: location });
      }
      return breadcrumbs;
    }

    const pageTitle = routeTitles[location];
    if (pageTitle && pageTitle !== "Dashboard") {
      breadcrumbs.push({ label: pageTitle, href: location });
    }
  } else if (section === "sop") {
    const pageTitle = routeTitles[location];
    if (pageTitle && pageTitle !== "Dashboard") {
      breadcrumbs.push({ label: pageTitle, href: location });
    }
  } else if (section === "costing") {
    const division = getCostingDivisionFromPath(location);
    if (division) {
      const divisionConfig = COSTING_DIVISIONS[division];
      breadcrumbs.push({ label: divisionConfig.title, href: divisionConfig.menuItems[0].url });
      
      const pageTitle = divisionConfig.menuItems.find(item => item.url === location)?.title;
      if (pageTitle && pageTitle !== "Dashboard") {
        breadcrumbs.push({ label: pageTitle, href: location });
      }
    } else {
      const pageTitle = routeTitles[location];
      if (pageTitle && pageTitle !== "Overview") {
        breadcrumbs.push({ label: pageTitle, href: location });
      }
    }
  }

  return breadcrumbs;
}

export function AppHeader() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    if (!firstName && !lastName) return "U";
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  };

  const handleLogout = async () => {
    try {
      await apiRequest('POST', '/api/auth/logout');
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      setLocation('/');
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
    } catch (error: any) {
      toast({
        title: "Logout failed",
        description: error.message || "Failed to log out",
        variant: "destructive",
      });
    }
  };

  const breadcrumbs = getBreadcrumbs(location);

  return (
    <header className="sticky top-0 z-50 flex h-14 items-center justify-between gap-4 border-b bg-background px-4 lg:px-6" data-testid="app-header">
      <div className="flex items-center gap-4">
        <SidebarTrigger data-testid="button-sidebar-toggle" />
        
        <nav className="hidden md:flex items-center gap-1 text-sm">
          {breadcrumbs.map((crumb, index) => (
            <span key={crumb.href} className="flex items-center gap-1">
              {index > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
              {index === breadcrumbs.length - 1 ? (
                <span className="font-medium" data-testid="text-breadcrumb-current">
                  {crumb.label}
                </span>
              ) : (
                <Link 
                  href={crumb.href} 
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  data-testid={`link-breadcrumb-${crumb.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden lg:flex relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search..." 
            className="w-64 pl-9 h-9 bg-muted/50"
            data-testid="input-global-search"
          />
        </div>

        <Button variant="ghost" size="icon" className="relative" data-testid="button-messages">
          <MessageSquare className="h-5 w-5" />
        </Button>

        <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications">
          <Bell className="h-5 w-5" />
          <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
            3
          </Badge>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative ml-2" data-testid="button-header-user-menu">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.profileImageUrl || undefined} style={{ objectFit: 'cover' }} />
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {getInitials(user?.firstName, user?.lastName)}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">
                  {user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : "User"}
                </p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-testid="menu-item-settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} data-testid="button-header-logout">
              Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

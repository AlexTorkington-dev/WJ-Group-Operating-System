import { 
  Home, 
  Users, 
  Briefcase, 
  Calendar, 
  TrendingUp, 
  AlertTriangle, 
  BarChart3, 
  Phone, 
  Target, 
  Upload, 
  Wrench, 
  Key,
  Settings,
  LogOut,
  ChevronDown,
  FileText,
  Package
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useAnalyticsNavigation } from "@/hooks/useAnalyticsNavigation";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import wjLogo from "@assets/WJ-Group-RGB-SML_1764369817182.png";
import { useState } from "react";
import { cn } from "@/lib/utils";

const crmMenuItems = [
  { title: "Dashboard", url: "/", icon: Home },
  { title: "Companies", url: "/companies", icon: Briefcase },
  { title: "Contacts", url: "/contacts", icon: Users },
  { title: "Deals", url: "/deals", icon: TrendingUp },
  { title: "Quotes", url: "/quotes", icon: FileText },
  { title: "Products", url: "/products", icon: Package },
  { title: "Activities", url: "/activities", icon: Calendar },
  { title: "Sales Funnel", url: "/sales-funnel", icon: BarChart3 },
  { title: "Quality Issues", url: "/quality", icon: AlertTriangle },
];

const analyticsMenuItems = [
  { title: "Activity Analytics", url: "/activity-analytics", icon: Phone },
  { title: "Opportunities", url: "/opportunities-analytics", icon: Target },
  { title: "Import Data", url: "/import-spending", icon: Upload },
];

const adminMenuItems = [
  { title: "Fix Activity Links", url: "/admin/fix-activities", icon: Wrench },
  { title: "Password Reset", url: "/admin/password-reset", icon: Key },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const { getAnalyticsHref } = useAnalyticsNavigation();
  const { toast } = useToast();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  
  const [crmOpen, setCrmOpen] = useState(true);
  const [analyticsOpen, setAnalyticsOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(true);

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

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    if (!firstName && !lastName) return "U";
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  };

  const renderMenuItem = (item: { title: string; url: string; icon: any }) => {
    const isActive = location === item.url;
    return (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton 
          asChild 
          isActive={isActive}
          tooltip={item.title}
          className={cn(
            "transition-all duration-200",
            isActive && "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          <Link 
            href={getAnalyticsHref(item.url)} 
            data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <img 
            src={wjLogo} 
            alt="WJ Group" 
            className={cn(
              "object-contain",
              isCollapsed ? "h-8 w-8" : "h-10"
            )}
          />
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="text-xs text-sidebar-foreground/70">Business OS</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <Collapsible open={crmOpen} onOpenChange={setCrmOpen}>
          <SidebarGroup>
            <CollapsibleTrigger asChild>
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:text-sidebar-foreground transition-colors">
                <span>CRM</span>
                {!isCollapsed && (
                  <ChevronDown className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    crmOpen && "rotate-180"
                  )} />
                )}
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {crmMenuItems.map(renderMenuItem)}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        <Collapsible open={analyticsOpen} onOpenChange={setAnalyticsOpen}>
          <SidebarGroup>
            <CollapsibleTrigger asChild>
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:text-sidebar-foreground transition-colors">
                <span>Analytics</span>
                {!isCollapsed && (
                  <ChevronDown className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    analyticsOpen && "rotate-180"
                  )} />
                )}
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {analyticsMenuItems.map(renderMenuItem)}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {user?.role === "admin" && (
          <Collapsible open={adminOpen} onOpenChange={setAdminOpen}>
            <SidebarGroup>
              <CollapsibleTrigger asChild>
                <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:text-sidebar-foreground transition-colors">
                  <span>Admin</span>
                  {!isCollapsed && (
                    <ChevronDown className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      adminOpen && "rotate-180"
                    )} />
                  )}
                </SidebarGroupLabel>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {adminMenuItems.map(renderMenuItem)}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )}
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-sidebar-border">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button 
              className={cn(
                "flex w-full items-center gap-3 rounded-lg p-2 hover-elevate active-elevate-2 transition-colors",
                isCollapsed && "justify-center"
              )}
              data-testid="button-user-menu"
            >
              <Avatar className="h-8 w-8 ring-2 ring-primary/20">
                <AvatarImage src={user?.profileImageUrl || undefined} style={{ objectFit: 'cover' }} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                  {getInitials(user?.firstName, user?.lastName)}
                </AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex flex-1 flex-col items-start text-left min-w-0">
                  <span className="text-sm font-medium truncate w-full">
                    {user?.firstName && user?.lastName
                      ? `${user.firstName} ${user.lastName}`
                      : user?.email || "User"}
                  </span>
                  <span className="text-xs text-sidebar-foreground/60 truncate w-full" data-testid="text-user-email">
                    {user?.email || ""}
                  </span>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-56">
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">
                {user?.firstName && user?.lastName
                  ? `${user.firstName} ${user.lastName}`
                  : "User"}
              </p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-testid="menu-item-settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
              <LogOut className="mr-2 h-4 w-4" />
              Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

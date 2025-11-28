import { Home, Users, Briefcase, Calendar, TrendingUp, AlertTriangle, BarChart3, LineChart, Phone, Target, Upload, Wrench, Key } from "lucide-react";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import wjLogo from "@assets/wj-group-logo.png";

const crmMenuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: Home,
    group: "core",
  },
  {
    title: "Companies",
    url: "/companies",
    icon: Briefcase,
    group: "core",
  },
  {
    title: "Contacts",
    url: "/contacts",
    icon: Users,
    group: "core",
  },
  {
    title: "Deals",
    url: "/deals",
    icon: TrendingUp,
    group: "core",
  },
  {
    title: "Activities",
    url: "/activities",
    icon: Calendar,
    group: "core",
  },
  {
    title: "Sales Funnel",
    url: "/sales-funnel",
    icon: BarChart3,
    group: "core",
  },
  {
    title: "Quality Issues",
    url: "/quality",
    icon: AlertTriangle,
    group: "core",
  },
];

const analyticsMenuItems = [
  {
    title: "Activity Analytics",
    url: "/activity-analytics",
    icon: Phone,
    group: "analytics",
  },
  {
    title: "Opportunities Analytics",
    url: "/opportunities-analytics",
    icon: Target,
    group: "analytics",
  },
  {
    title: "Import Spending",
    url: "/import-spending",
    icon: Upload,
    group: "analytics",
  },
];

const adminMenuItems = [
  {
    title: "Fix Activity Links",
    url: "/admin/fix-activities",
    icon: Wrench,
    adminOnly: true,
    group: "admin",
  },
  {
    title: "Password Reset Manager",
    url: "/admin/password-reset",
    icon: Key,
    adminOnly: true,
    group: "admin",
  },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const { getAnalyticsHref } = useAnalyticsNavigation();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await apiRequest('POST', '/api/auth/logout');
      // Invalidate auth query to trigger refetch and update UI state
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      // Redirect to landing page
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

  return (
    <Sidebar>
      <SidebarHeader className="p-6">
        <div className="flex flex-col gap-3">
          <img src={wjLogo} alt="WJ Group" className="h-12 w-auto object-contain" />
          <span className="text-base font-semibold">WJ Group CRM</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="flex flex-col gap-4">
        <SidebarGroup>
          <SidebarGroupLabel>CRM</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {crmMenuItems
                .filter((item) => !(item as any).adminOnly || user?.role === "admin")
                .map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={location === item.url}>
                      <Link href={getAnalyticsHref(item.url)} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Analytics</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {analyticsMenuItems
                .filter((item) => !(item as any).adminOnly || user?.role === "admin")
                .map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={location === item.url}>
                      <Link href={getAnalyticsHref(item.url)} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.role === "admin" && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminMenuItems
                  .filter((item) => !(item as any).adminOnly || user?.role === "admin")
                  .map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild isActive={location === item.url}>
                        <Link href={getAnalyticsHref(item.url)} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-md p-2 hover-elevate active-elevate-2" data-testid="button-user-menu">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.profileImageUrl || undefined} style={{ objectFit: 'cover' }} />
                <AvatarFallback>{getInitials(user?.firstName, user?.lastName)}</AvatarFallback>
              </Avatar>
              <div className="flex flex-1 flex-col items-start text-left">
                <span className="text-sm font-medium">
                  {user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : user?.email || "User"}
                </span>
                <span className="text-xs text-muted-foreground" data-testid="text-user-email">
                  {user?.email || ""}
                </span>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
              Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

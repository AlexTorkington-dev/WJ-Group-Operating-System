import { 
  Settings,
  LogOut,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Users,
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
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { 
  SECTIONS, 
  COSTING_DIVISIONS, 
  getSectionFromPath, 
  getCostingDivisionFromPath,
  type Section,
  type CostingDivision,
  type MenuItem
} from "@/lib/navigation-config";

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  
  const [analyticsOpen, setAnalyticsOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(true);
  const [divisionsOpen, setDivisionsOpen] = useState(true);
  const [showModuleSelector, setShowModuleSelector] = useState(false);

  const currentSection = getSectionFromPath(location);
  const currentDivision = getCostingDivisionFromPath(location);
  
  // Reset module selector when navigating to a new section
  useEffect(() => {
    if (currentSection) {
      setShowModuleSelector(false);
    }
  }, [currentSection]);

  useEffect(() => {
    if (currentDivision) {
      setDivisionsOpen(true);
    }
  }, [currentDivision]);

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

  const renderMenuItem = (item: MenuItem, checkActive = true) => {
    const isActive = checkActive && location === item.url;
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
            href={item.url} 
            data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  const renderSectionSelector = () => {
    const selectableSections = Object.values(SECTIONS).filter(s => s.id !== "home");
    
    return (
    <SidebarContent className="px-2 py-4">
      <SidebarGroup>
        <SidebarGroupLabel className="text-xs uppercase tracking-wider mb-2">
          Select Module
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu className="space-y-1">
            {selectableSections.map((section) => (
              <SidebarMenuItem key={section.id}>
                <SidebarMenuButton 
                  asChild 
                  tooltip={section.title}
                  className="h-auto py-3 hover-elevate"
                >
                  <Link 
                    href={section.menuItems[0].url}
                    data-testid={`link-section-${section.id}`}
                  >
                    <div 
                      className="flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${section.color}20` }}
                    >
                      <section.icon 
                        className="h-5 w-5" 
                        style={{ color: section.color }}
                      />
                    </div>
                    {!isCollapsed && (
                      <div className="flex flex-col gap-0.5 flex-1">
                        <span className="font-medium">{section.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {section.description}
                        </span>
                      </div>
                    )}
                    {!isCollapsed && (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  );
  };

  const renderSectionMenu = (section: Section) => {
    const config = SECTIONS[section];
    
    return (
      <SidebarContent className="px-2 py-4">
        <div className="px-2 mb-4">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
            onClick={() => setLocation("/")}
            data-testid="button-back-to-modules"
          >
            <ChevronLeft className="h-4 w-4" />
            {!isCollapsed && <span>Select Module</span>}
          </Button>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel 
            className="flex items-center gap-2"
            style={{ color: config.color }}
          >
            <config.icon className="h-4 w-4" />
            <span>{config.title}</span>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {config.menuItems.map((item) => renderMenuItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {section === "crm" && config.analyticsItems && (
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
                    {config.analyticsItems.map((item) => renderMenuItem(item))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )}

        {section === "crm" && user?.role === "admin" && config.adminItems && (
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
                    {config.adminItems.map((item) => renderMenuItem(item))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )}

        {section === "costing" && (
          <Collapsible open={divisionsOpen} onOpenChange={setDivisionsOpen}>
            <SidebarGroup>
              <CollapsibleTrigger asChild>
                <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:text-sidebar-foreground transition-colors">
                  <span>Divisions</span>
                  {!isCollapsed && (
                    <ChevronDown className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      divisionsOpen && "rotate-180"
                    )} />
                  )}
                </SidebarGroupLabel>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    {Object.values(COSTING_DIVISIONS).map((division) => {
                      const isActiveDivision = currentDivision === division.id;
                      return (
                        <SidebarMenuItem key={division.id}>
                          <SidebarMenuButton 
                            asChild 
                            isActive={isActiveDivision}
                            tooltip={division.title}
                            className={cn(
                              "transition-all duration-200",
                              isActiveDivision && "bg-primary text-primary-foreground hover:bg-primary/90"
                            )}
                          >
                            <Link 
                              href={division.menuItems[0].url}
                              data-testid={`link-division-${division.id}`}
                            >
                              <division.icon 
                                className="h-4 w-4"
                                style={{ color: isActiveDivision ? undefined : division.color }}
                              />
                              <span>{division.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )}

        {section === "costing" && currentDivision && (
          <SidebarGroup>
            <SidebarGroupLabel 
              className="flex items-center gap-2"
              style={{ color: COSTING_DIVISIONS[currentDivision].color }}
            >
              {(() => {
                const DivisionIcon = COSTING_DIVISIONS[currentDivision].icon;
                return <DivisionIcon className="h-4 w-4" />;
              })()}
              <span>{COSTING_DIVISIONS[currentDivision].title}</span>
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {COSTING_DIVISIONS[currentDivision].menuItems.map((item) => renderMenuItem(item))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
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

      {showModuleSelector || !currentSection || currentSection === "home" ? renderSectionSelector() : renderSectionMenu(currentSection)}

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
            {user?.role === "admin" && (
              <Link href="/crm/admin/users">
                <DropdownMenuItem data-testid="menu-item-user-management">
                  <Users className="mr-2 h-4 w-4" />
                  User Management
                </DropdownMenuItem>
              </Link>
            )}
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

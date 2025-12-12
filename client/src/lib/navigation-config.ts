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
  FileText,
  Package,
  ShoppingCart,
  ClipboardList,
  Truck,
  Calculator,
  Layers,
  Flame,
  TreeDeciduous,
  Blocks,
  Settings,
  LucideIcon,
  Ruler,
  Construction,
  HardHat,
  Shield,
  HeartPulse,
  Route,
  MapPin,
  Clock,
  FolderKanban,
  CheckSquare,
  UserCircle,
  GraduationCap,
  HardDrive
} from "lucide-react";

import deckwrightLogo from "@assets/image_1764628224152.png";
import firewrightLogo from "@assets/image_1764628238547.png";
import timberTreatmentsLogo from "@assets/image_1764628231635.png";
import componentsLogo from "@assets/image_1764628207348.png";

export type Section = "home" | "crm" | "maintenance" | "transport" | "hr" | "hs" | "projects" | "costing";
export type CostingDivision = "deckwright" | "firewright" | "timber-treatments" | "components";

export interface MenuItem {
  title: string;
  url: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export interface SectionConfig {
  id: Section;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  menuItems: MenuItem[];
  analyticsItems?: MenuItem[];
  adminItems?: MenuItem[];
}

export interface CostingDivisionConfig {
  id: CostingDivision;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  logo?: string;
  menuItems: MenuItem[];
}

export const SECTIONS: Record<Section, SectionConfig> = {
  home: {
    id: "home",
    title: "Home",
    description: "All Modules",
    icon: Home,
    color: "hsl(var(--foreground))",
    menuItems: [],
  },
  crm: {
    id: "crm",
    title: "CRM",
    description: "Customer Relationship Management",
    icon: Users,
    color: "hsl(var(--primary))",
    menuItems: [
      { title: "Dashboard", url: "/crm", icon: Home },
      { title: "Companies", url: "/crm/companies", icon: Briefcase },
      { title: "Contacts", url: "/crm/contacts", icon: Users },
      { title: "Deals", url: "/crm/deals", icon: TrendingUp },
      { title: "Quotes", url: "/crm/quotes", icon: FileText },
      { title: "Activities", url: "/crm/activities", icon: Calendar },
      { title: "Sales Funnel", url: "/crm/sales-funnel", icon: BarChart3 },
      { title: "Quality Issues", url: "/crm/quality", icon: AlertTriangle },
    ],
    analyticsItems: [
      { title: "Activity Analytics", url: "/crm/analytics/activity", icon: Phone },
      { title: "Opportunities", url: "/crm/analytics/opportunities", icon: Target },
      { title: "Import Data", url: "/crm/import-spending", icon: Upload },
    ],
    adminItems: [
      { title: "User Management", url: "/crm/admin/users", icon: UserCircle, adminOnly: true },
      { title: "Fix Activity Links", url: "/crm/admin/fix-activities", icon: Wrench, adminOnly: true },
      { title: "Password Reset", url: "/crm/admin/password-reset", icon: Key, adminOnly: true },
    ],
  },
  maintenance: {
    id: "maintenance",
    title: "Maintenance & Engineering",
    description: "Equipment & Facility Management",
    icon: Wrench,
    color: "hsl(142 76% 36%)",
    menuItems: [
      { title: "Dashboard", url: "/maintenance", icon: Home },
      { title: "Work Orders", url: "/maintenance/work-orders", icon: ClipboardList },
      { title: "Equipment", url: "/maintenance/equipment", icon: HardHat },
      { title: "Maintenance Schedule", url: "/maintenance/schedule", icon: Calendar },
    ],
  },
  transport: {
    id: "transport",
    title: "Transport Planning",
    description: "Fleet & Logistics Management",
    icon: Truck,
    color: "hsl(200 95% 40%)",
    menuItems: [
      { title: "Dashboard", url: "/transport", icon: Home },
      { title: "Journey Planner", url: "/transport/journeys", icon: Route },
      { title: "Vehicle Fleet", url: "/transport/vehicles", icon: Truck },
      { title: "Drivers", url: "/transport/drivers", icon: Users },
      { title: "Schedule", url: "/transport/schedule", icon: Clock },
      { title: "Maintenance", url: "/transport/maintenance", icon: Wrench },
    ],
  },
  hr: {
    id: "hr",
    title: "Human Resources",
    description: "Employee Management & HR",
    icon: UserCircle,
    color: "hsl(280 70% 50%)",
    menuItems: [
      { title: "Dashboard", url: "/hr", icon: Home },
      { title: "Employees", url: "/hr/employees", icon: Users },
      { title: "Training Matrix", url: "/hr/training-matrix", icon: GraduationCap },
      { title: "Documents", url: "/hr/documents", icon: FileText },
    ],
  },
  hs: {
    id: "hs",
    title: "Health & Safety",
    description: "Safety Compliance & Reporting",
    icon: Shield,
    color: "hsl(0 70% 50%)",
    menuItems: [
      { title: "Dashboard", url: "/hs", icon: Home },
      { title: "Incidents", url: "/hs/incidents", icon: AlertTriangle },
      { title: "Risk Assessments", url: "/hs/risk-assessments", icon: ClipboardList },
      { title: "Compliance", url: "/hs/compliance", icon: CheckSquare },
    ],
  },
  projects: {
    id: "projects",
    title: "Projects",
    description: "Project Management & Tracking",
    icon: FolderKanban,
    color: "hsl(45 90% 50%)",
    menuItems: [
      { title: "Dashboard", url: "/projects", icon: Home },
      { title: "Active Projects", url: "/projects/active", icon: FolderKanban },
      { title: "Tasks", url: "/projects/tasks", icon: CheckSquare },
      { title: "Resources", url: "/projects/resources", icon: HardDrive },
    ],
  },
  costing: {
    id: "costing",
    title: "Costing Portal",
    description: "Product Costing & Pricing",
    icon: Calculator,
    color: "hsl(25 95% 53%)",
    menuItems: [
      { title: "Dashboard", url: "/costing", icon: Home },
      { title: "Margin Alerts", url: "/costing/alerts", icon: AlertTriangle },
      { title: "Products", url: "/costing/products", icon: Package },
      { title: "Customer Pricing", url: "/costing/customer-pricing", icon: Users },
      { title: "Cost Updates", url: "/costing/cost-updates", icon: Upload },
    ],
  },
};

export const COSTING_DIVISIONS: Record<CostingDivision, CostingDivisionConfig> = {
  deckwright: {
    id: "deckwright",
    title: "DeckWright",
    description: "Decking & Timber Products",
    icon: Layers,
    color: "hsl(25 95% 53%)",
    logo: deckwrightLogo,
    menuItems: [
      { title: "Dashboard", url: "/costing/deckwright", icon: Home },
      { title: "Products", url: "/costing/deckwright/products", icon: Package },
      { title: "Price Lists", url: "/costing/deckwright/price-lists", icon: FileText },
      { title: "Calculator", url: "/costing/deckwright/calculator", icon: Calculator },
    ],
  },
  firewright: {
    id: "firewright",
    title: "FireWright",
    description: "Fire Retardant Solutions",
    icon: Flame,
    color: "hsl(0 84% 60%)",
    logo: firewrightLogo,
    menuItems: [
      { title: "Dashboard", url: "/costing/firewright", icon: Home },
      { title: "Products", url: "/costing/firewright/products", icon: Package },
      { title: "Price Lists", url: "/costing/firewright/price-lists", icon: FileText },
      { title: "Calculator", url: "/costing/firewright/calculator", icon: Calculator },
    ],
  },
  "timber-treatments": {
    id: "timber-treatments",
    title: "Timber Treatments",
    description: "Wood Treatment Services",
    icon: TreeDeciduous,
    color: "hsl(142 76% 36%)",
    logo: timberTreatmentsLogo,
    menuItems: [
      { title: "Dashboard", url: "/costing/timber-treatments", icon: Home },
      { title: "Products", url: "/costing/timber-treatments/products", icon: Package },
      { title: "Price Lists", url: "/costing/timber-treatments/price-lists", icon: FileText },
      { title: "Calculator", url: "/costing/timber-treatments/calculator", icon: Calculator },
    ],
  },
  components: {
    id: "components",
    title: "Components",
    description: "Component Manufacturing",
    icon: Blocks,
    color: "hsl(221 83% 53%)",
    logo: componentsLogo,
    menuItems: [
      { title: "Dashboard", url: "/costing/components", icon: Home },
      { title: "Saved Costings", url: "/costing/components/costings", icon: ClipboardList },
      { title: "Truss Calculator", url: "/costing/components/calculator", icon: Construction },
      { title: "I-Beam Calculator", url: "/costing/components/ibeam-calculator", icon: Ruler },
      { title: "Products", url: "/costing/components/products", icon: Package },
      { title: "Price Lists", url: "/costing/components/price-lists", icon: FileText },
    ],
  },
};

export function getSectionFromPath(pathname: string): Section | null {
  if (pathname === "/" || pathname === "/home") return "home";
  if (pathname.startsWith("/crm")) return "crm";
  if (pathname.startsWith("/maintenance")) return "maintenance";
  if (pathname.startsWith("/transport")) return "transport";
  if (pathname.startsWith("/hr")) return "hr";
  if (pathname.startsWith("/hs")) return "hs";
  if (pathname.startsWith("/projects")) return "projects";
  if (pathname.startsWith("/costing")) return "costing";
  return null;
}

export function getCostingDivisionFromPath(pathname: string): CostingDivision | null {
  if (pathname.startsWith("/costing/deckwright")) return "deckwright";
  if (pathname.startsWith("/costing/firewright")) return "firewright";
  if (pathname.startsWith("/costing/timber-treatments")) return "timber-treatments";
  if (pathname.startsWith("/costing/components")) return "components";
  return null;
}

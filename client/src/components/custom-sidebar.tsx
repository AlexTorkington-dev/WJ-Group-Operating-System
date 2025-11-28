import { Link, useLocation } from "wouter";
import { Home, Building2, Users, TrendingUp, AlertTriangle, Zap, DollarSign, Calendar, CheckSquare } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function CustomSidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => location === path || location.startsWith(path + "/");

  return (
    <div className="w-64 bg-white border-r h-screen flex flex-col">
      {/* Header */}
      <div className="p-4 border-b">
        <h1 className="text-xl font-bold text-slate-900">WJ Operating System</h1>
        <p className="text-xs text-slate-500 mt-1">{user?.firstName} {user?.lastName}</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-auto p-4 space-y-2">
        {/* Main CRM */}
        <div>
          <p className="text-xs font-semibold text-slate-500 px-3 py-2 mb-2">CRM</p>
          <NavItem 
            path="/" 
            label="Dashboard" 
            icon={Home} 
            active={isActive("/")} 
          />
          <NavItem 
            path="/companies" 
            label="Companies" 
            icon={Building2} 
            active={isActive("/companies")} 
          />
          <NavItem 
            path="/contacts" 
            label="Contacts" 
            icon={Users} 
            active={isActive("/contacts")} 
          />
          <NavItem 
            path="/deals" 
            label="Deals" 
            icon={TrendingUp} 
            active={isActive("/deals")} 
          />
        </div>

        {/* Planning */}
        <div>
          <p className="text-xs font-semibold text-slate-500 px-3 py-2 mb-2 mt-4">Planning</p>
          <NavItem 
            path="/planning" 
            label="Production Planning" 
            icon={Calendar} 
            active={isActive("/planning")} 
          />
        </div>

        {/* Costing */}
        <div>
          <p className="text-xs font-semibold text-slate-500 px-3 py-2 mb-2 mt-4">Costing</p>
          <NavItem 
            path="/costing" 
            label="Cost Dashboard" 
            icon={DollarSign} 
            active={isActive("/costing")} 
          />
        </div>

        {/* Sales Order Processing */}
        <div>
          <p className="text-xs font-semibold text-slate-500 px-3 py-2 mb-2 mt-4">SOP</p>
          <NavItem 
            path="/sop/orders" 
            label="Orders" 
            icon={Zap} 
            active={isActive("/sop")} 
          />
        </div>

        {/* Quality Control */}
        <div>
          <p className="text-xs font-semibold text-slate-500 px-3 py-2 mb-2 mt-4">Quality</p>
          <NavItem 
            path="/qc/inbound" 
            label="Inbound QC" 
            icon={CheckSquare} 
            active={isActive("/qc")} 
          />
          <NavItem 
            path="/quality" 
            label="Issues" 
            icon={AlertTriangle} 
            active={isActive("/quality")} 
          />
        </div>
      </nav>
    </div>
  );
}

function NavItem({ 
  path, 
  label, 
  icon: Icon, 
  active 
}: { 
  path: string; 
  label: string; 
  icon: any; 
  active: boolean;
}) {
  return (
    <Link href={path}>
      <div
        className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors ${
          active
            ? "bg-blue-50 text-blue-700 font-semibold"
            : "text-slate-700 hover:bg-slate-50"
        }`}
      >
        <Icon className="w-4 h-4" />
        <span className="text-sm">{label}</span>
      </div>
    </Link>
  );
}

import { Link, useLocation } from "wouter";

const brandColors = {
  orange: "#F28C00",
  blue: "#009FE3",
  green: "#2FAC66",
  red: "#DB2128",
  black: "#000000",
};

export function AppSidebar() {
  const [location] = useLocation();

  const navItem = (path: string, label: string, color: string) => {
    const active = location.startsWith(path);

    return (
      <Link href={path}>
        <div
          className={`
            block px-4 py-2 rounded font-sans cursor-pointer transition-colors
            ${active ? `text-white` : "text-black hover:bg-gray-200"}
          `}
          style={active ? { backgroundColor: color } : {}}
          data-testid={`link-${label.toLowerCase().replace(/\s+/g, '-')}`}
        >
          {label}
        </div>
      </Link>
    );
  };

  return (
    <div className="w-64 h-screen bg-white border-r p-4 space-y-4">
      <img src="/images/logos/wj-group-black.png" className="h-10 mb-4" alt="WJ Group" />

      {navItem("/crm", "CRM", brandColors.blue)}
      {navItem("/quoting", "Quoting", brandColors.orange)}
      {navItem("/costing", "Costing", brandColors.green)}
      {navItem("/sop", "Sales Order Processing", brandColors.black)}
      {navItem("/planning", "Planning", brandColors.blue)}
      {navItem("/qc", "Quality Control", brandColors.red)}
      {navItem("/admin", "Admin", brandColors.black)}
    </div>
  );
}

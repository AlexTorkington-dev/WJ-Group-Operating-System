import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SECTIONS, COSTING_DIVISIONS } from "@/lib/navigation-config";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const { user } = useAuth();

  const mainSections = [
    {
      ...SECTIONS.crm,
      url: "/crm",
      gradient: "from-blue-500/10 to-blue-600/5",
      iconBg: "bg-blue-500/10",
      iconColor: "text-blue-600",
    },
    {
      ...SECTIONS.sop,
      url: "/sop",
      gradient: "from-green-500/10 to-green-600/5",
      iconBg: "bg-green-500/10",
      iconColor: "text-green-600",
    },
    {
      ...SECTIONS.costing,
      url: "/costing",
      gradient: "from-orange-500/10 to-orange-600/5",
      iconBg: "bg-orange-500/10",
      iconColor: "text-orange-600",
    },
  ];

  const costingDivisions = [
    {
      ...COSTING_DIVISIONS.deckwright,
      url: "/costing/deckwright",
      gradient: "from-orange-500/10 to-orange-600/5",
      iconBg: "bg-orange-500/10",
      iconColor: "text-orange-600",
    },
    {
      ...COSTING_DIVISIONS.firewright,
      url: "/costing/firewright",
      gradient: "from-red-500/10 to-red-600/5",
      iconBg: "bg-red-500/10",
      iconColor: "text-red-600",
    },
    {
      ...COSTING_DIVISIONS["timber-treatments"],
      url: "/costing/timber-treatments",
      gradient: "from-emerald-500/10 to-emerald-600/5",
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-600",
    },
    {
      ...COSTING_DIVISIONS.components,
      url: "/costing/components",
      gradient: "from-blue-500/10 to-blue-600/5",
      iconBg: "bg-blue-500/10",
      iconColor: "text-blue-600",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">
            Welcome{user?.firstName ? `, ${user.firstName}` : ""}
          </h1>
          <p className="text-muted-foreground mt-1">
            Select a module to get started
          </p>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Main Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mainSections.map((section) => (
            <Link key={section.id} href={section.url}>
              <Card 
                className={`cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 bg-gradient-to-br ${section.gradient} border-0`}
                data-testid={`card-module-${section.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${section.iconBg}`}>
                      <section.icon className={`h-6 w-6 ${section.iconColor}`} />
                    </div>
                    <div>
                      <CardTitle className="text-xl">{section.title}</CardTitle>
                      <CardDescription className="text-sm">
                        {section.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {section.menuItems.slice(1, 5).map((item) => (
                      <span 
                        key={item.url} 
                        className="text-xs px-2 py-1 rounded-full bg-background/80 text-muted-foreground"
                      >
                        {item.title}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">WJ Group Divisions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {costingDivisions.map((division) => (
            <Link key={division.id} href={division.url}>
              <Card 
                className={`cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 bg-gradient-to-br ${division.gradient} border-0 h-full`}
                data-testid={`card-division-${division.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${division.iconBg}`}>
                      <division.icon className={`h-5 w-5 ${division.iconColor}`} />
                    </div>
                    <div>
                      <CardTitle className="text-base">{division.title}</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground">
                    {division.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

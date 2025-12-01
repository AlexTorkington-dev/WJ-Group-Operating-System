import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SECTIONS, COSTING_DIVISIONS } from "@/lib/navigation-config";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader, PageSection } from "@/components/page-header";
import { ArrowRight } from "lucide-react";

export default function Home() {
  const { user } = useAuth();

  const mainSections = [
    {
      ...SECTIONS.crm,
      url: "/crm",
      gradient: "from-blue-500/10 via-blue-500/5 to-transparent",
      iconBg: "bg-blue-500/10",
      iconColor: "text-blue-600 dark:text-blue-400",
      borderColor: "border-blue-500/20",
    },
    {
      ...SECTIONS.maintenance,
      url: "/maintenance",
      gradient: "from-emerald-500/10 via-emerald-500/5 to-transparent",
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      borderColor: "border-emerald-500/20",
    },
    {
      ...SECTIONS.transport,
      url: "/transport",
      gradient: "from-cyan-500/10 via-cyan-500/5 to-transparent",
      iconBg: "bg-cyan-500/10",
      iconColor: "text-cyan-600 dark:text-cyan-400",
      borderColor: "border-cyan-500/20",
    },
    {
      ...SECTIONS.hr,
      url: "/hr",
      gradient: "from-purple-500/10 via-purple-500/5 to-transparent",
      iconBg: "bg-purple-500/10",
      iconColor: "text-purple-600 dark:text-purple-400",
      borderColor: "border-purple-500/20",
    },
    {
      ...SECTIONS.hs,
      url: "/hs",
      gradient: "from-red-500/10 via-red-500/5 to-transparent",
      iconBg: "bg-red-500/10",
      iconColor: "text-red-600 dark:text-red-400",
      borderColor: "border-red-500/20",
    },
    {
      ...SECTIONS.projects,
      url: "/projects",
      gradient: "from-amber-500/10 via-amber-500/5 to-transparent",
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-600 dark:text-amber-400",
      borderColor: "border-amber-500/20",
    },
    {
      ...SECTIONS.costing,
      url: "/costing",
      gradient: "from-orange-500/10 via-orange-500/5 to-transparent",
      iconBg: "bg-orange-500/10",
      iconColor: "text-orange-600 dark:text-orange-400",
      borderColor: "border-orange-500/20",
    },
  ];

  const costingDivisions = [
    {
      ...COSTING_DIVISIONS.deckwright,
      url: "/costing/deckwright",
      gradient: "from-orange-500/10 via-orange-500/5 to-transparent",
      iconBg: "bg-orange-500/10",
      iconColor: "text-orange-600 dark:text-orange-400",
      borderColor: "border-orange-500/20",
    },
    {
      ...COSTING_DIVISIONS.firewright,
      url: "/costing/firewright",
      gradient: "from-red-500/10 via-red-500/5 to-transparent",
      iconBg: "bg-red-500/10",
      iconColor: "text-red-600 dark:text-red-400",
      borderColor: "border-red-500/20",
    },
    {
      ...COSTING_DIVISIONS["timber-treatments"],
      url: "/costing/timber-treatments",
      gradient: "from-emerald-500/10 via-emerald-500/5 to-transparent",
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      borderColor: "border-emerald-500/20",
    },
    {
      ...COSTING_DIVISIONS.components,
      url: "/costing/components",
      gradient: "from-sky-500/10 via-sky-500/5 to-transparent",
      iconBg: "bg-sky-500/10",
      iconColor: "text-sky-600 dark:text-sky-400",
      borderColor: "border-sky-500/20",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader 
        title={`Welcome${user?.firstName ? `, ${user.firstName}` : ""}`}
        description="Select a module to get started with your workflow"
      />

      <PageSection title="Main Modules">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {mainSections.map((section) => (
            <Link key={section.id} href={section.url}>
              <Card 
                className={`cursor-pointer transition-all-normal hover:shadow-md hover:-translate-y-0.5 bg-gradient-to-br ${section.gradient} border ${section.borderColor} group h-full`}
                data-testid={`card-module-${section.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${section.iconBg} transition-transform group-hover:scale-110 flex-shrink-0`}>
                      <section.icon className={`h-5 w-5 ${section.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base flex items-center justify-between gap-2">
                        <span className="truncate">{section.title}</span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 flex-shrink-0" />
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground mb-3">{section.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {section.menuItems.slice(1, 4).map((item) => (
                      <span 
                        key={item.url} 
                        className="text-xs px-2 py-0.5 rounded-full bg-background/80 text-muted-foreground border border-border/50"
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
      </PageSection>

      <PageSection title="WJ Group Divisions" description="Costing tools for each business division">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {costingDivisions.map((division) => (
            <Link key={division.id} href={division.url}>
              <Card 
                className={`cursor-pointer transition-all-normal hover:shadow-md hover:-translate-y-0.5 bg-gradient-to-br ${division.gradient} border ${division.borderColor} h-full group`}
                data-testid={`card-division-${division.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-3">
                    {division.logo ? (
                      <img 
                        src={division.logo} 
                        alt={`${division.title} logo`}
                        className="h-8 w-auto object-contain transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <>
                        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${division.iconBg} transition-transform group-hover:scale-110`}>
                          <division.icon className={`h-5 w-5 ${division.iconColor}`} />
                        </div>
                        <CardTitle className="text-base flex-1">
                          {division.title}
                        </CardTitle>
                      </>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {division.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </PageSection>
    </div>
  );
}

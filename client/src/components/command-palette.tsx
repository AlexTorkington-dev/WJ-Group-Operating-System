import { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  SECTIONS,
  COSTING_DIVISIONS,
  type Section,
  type CostingDivision,
} from "@/lib/navigation-config";
import {
  Building2,
  Handshake,
  FileText,
  Clock,
  Plus,
} from "lucide-react";

const RECENT_PAGES_KEY = "wj-command-palette-recent";
const MAX_RECENT_PAGES = 5;

interface RecentPage {
  title: string;
  url: string;
}

function getRecentPages(): RecentPage[] {
  try {
    const stored = localStorage.getItem(RECENT_PAGES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function addRecentPage(page: RecentPage) {
  const recent = getRecentPages().filter((p) => p.url !== page.url);
  recent.unshift(page);
  localStorage.setItem(
    RECENT_PAGES_KEY,
    JSON.stringify(recent.slice(0, MAX_RECENT_PAGES))
  );
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const [recentPages, setRecentPages] = useState<RecentPage[]>([]);

  useEffect(() => {
    setRecentPages(getRecentPages());
  }, [open]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelect = useCallback(
    (url: string, title: string) => {
      addRecentPage({ title, url });
      setLocation(url);
      setOpen(false);
    },
    [setLocation]
  );

  const sectionEntries = Object.entries(SECTIONS) as [Section, typeof SECTIONS[Section]][];
  const divisionEntries = Object.entries(COSTING_DIVISIONS) as [CostingDivision, typeof COSTING_DIVISIONS[CostingDivision]][];

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search pages, actions, or divisions..."
        data-testid="input-command-search"
      />
      <CommandList data-testid="list-command-results">
        <CommandEmpty data-testid="text-command-empty">
          No results found.
        </CommandEmpty>

        {recentPages.length > 0 && (
          <>
            <CommandGroup heading="Recent" data-testid="group-recent-pages">
              {recentPages.map((page) => (
                <CommandItem
                  key={page.url}
                  value={`recent-${page.title}`}
                  onSelect={() => handleSelect(page.url, page.title)}
                  data-testid={`item-recent-${page.url.replace(/\//g, "-")}`}
                >
                  <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>{page.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Quick Actions" data-testid="group-quick-actions">
          <CommandItem
            value="new-company"
            onSelect={() => handleSelect("/crm/companies?new=true", "New Company")}
            data-testid="item-action-new-company"
          >
            <Plus className="mr-2 h-4 w-4" />
            <Building2 className="mr-2 h-4 w-4" />
            <span>New Company</span>
          </CommandItem>
          <CommandItem
            value="new-deal"
            onSelect={() => handleSelect("/crm/deals?new=true", "New Deal")}
            data-testid="item-action-new-deal"
          >
            <Plus className="mr-2 h-4 w-4" />
            <Handshake className="mr-2 h-4 w-4" />
            <span>New Deal</span>
          </CommandItem>
          <CommandItem
            value="new-quote"
            onSelect={() => handleSelect("/crm/quotes/new", "New Quote")}
            data-testid="item-action-new-quote"
          >
            <Plus className="mr-2 h-4 w-4" />
            <FileText className="mr-2 h-4 w-4" />
            <span>New Quote</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Sections" data-testid="group-sections">
          {sectionEntries
            .filter(([id]) => id !== "home")
            .map(([id, section]) => {
              const Icon = section.icon;
              return (
                <CommandItem
                  key={id}
                  value={`section-${section.title}`}
                  onSelect={() => handleSelect(section.menuItems[0]?.url || `/${id}`, section.title)}
                  data-testid={`item-section-${id}`}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  <span>{section.title}</span>
                  <CommandShortcut>{section.description}</CommandShortcut>
                </CommandItem>
              );
            })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="CRM Pages" data-testid="group-crm-pages">
          {SECTIONS.crm.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`crm-${item.title}`}
                onSelect={() => handleSelect(item.url, `CRM - ${item.title}`)}
                data-testid={`item-crm-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Maintenance Pages" data-testid="group-maintenance-pages">
          {SECTIONS.maintenance.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`maintenance-${item.title}`}
                onSelect={() => handleSelect(item.url, `Maintenance - ${item.title}`)}
                data-testid={`item-maintenance-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Transport Pages" data-testid="group-transport-pages">
          {SECTIONS.transport.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`transport-${item.title}`}
                onSelect={() => handleSelect(item.url, `Transport - ${item.title}`)}
                data-testid={`item-transport-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="HR Pages" data-testid="group-hr-pages">
          {SECTIONS.hr.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`hr-${item.title}`}
                onSelect={() => handleSelect(item.url, `HR - ${item.title}`)}
                data-testid={`item-hr-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Health & Safety Pages" data-testid="group-hs-pages">
          {SECTIONS.hs.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`hs-${item.title}`}
                onSelect={() => handleSelect(item.url, `H&S - ${item.title}`)}
                data-testid={`item-hs-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Projects Pages" data-testid="group-projects-pages">
          {SECTIONS.projects.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`projects-${item.title}`}
                onSelect={() => handleSelect(item.url, `Projects - ${item.title}`)}
                data-testid={`item-projects-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Costing Divisions" data-testid="group-costing-divisions">
          {divisionEntries.map(([id, division]) => {
            const Icon = division.icon;
            return (
              <CommandItem
                key={id}
                value={`division-${division.title}`}
                onSelect={() => handleSelect(`/costing/${id}`, division.title)}
                data-testid={`item-division-${id}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{division.title}</span>
                <CommandShortcut>{division.description}</CommandShortcut>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Costing Pages" data-testid="group-costing-pages">
          {SECTIONS.costing.menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.url}
                value={`costing-${item.title}`}
                onSelect={() => handleSelect(item.url, `Costing - ${item.title}`)}
                data-testid={`item-costing-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

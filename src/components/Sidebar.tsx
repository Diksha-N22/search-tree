import { cn } from "../utils/cn";
import { useLab } from "../lib/store";
import { ALGORITHMS } from "../lib/explanations";
import { INFORMED_IDS, UNINFORMED_IDS } from "../lib/algorithms/core";
import type { AlgorithmId } from "../lib/types";
import type { Route } from "../lib/routes";
import { Chip } from "./ui";
import { Icon } from "./icons";

interface NavItem {
  label: string;
  href: string;
  id?: AlgorithmId;
  icon?: keyof typeof Icon;
  match: (r: Route) => boolean;
}

const GROUPS: { title: string; tone?: "steel" | "rust"; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "#/", icon: "Home", match: (r) => r.name === "home" || r.name === "notfound" },
      { label: "Algorithm Comparison", href: "#/compare", icon: "Chart", match: (r) => r.name === "compare" },
      { label: "Graph Editor", href: "#/graph", icon: "Graph", match: (r) => r.name === "graph" },
    ],
  },
  {
    title: "Uninformed Search",
    tone: "steel",
    items: UNINFORMED_IDS.map((id) => ({
      label: ALGORITHMS[id].name,
      href: `#/algo/${id}`,
      id,
      match: (r) => r.name === "algo" && r.id === id,
    })),
  },
  {
    title: "Informed Search",
    tone: "rust",
    items: INFORMED_IDS.map((id) => ({
      label: ALGORITHMS[id].name,
      href: `#/algo/${id}`,
      id,
      match: (r) => r.name === "algo" && r.id === id,
    })),
  },
  {
    title: "Learning",
    items: [
      { label: "Learn Search Algorithms", href: "#/learn", icon: "Book", match: (r) => r.name === "learn" },
      { label: "Guide & Troubleshooting", href: "#/guide", icon: "Help", match: (r) => r.name === "guide" },
    ],
  },
];

export function isActive(route: Route, href: string): boolean {
  return GROUPS.some((g) => g.items.some((i) => i.href === href && i.match(route)));
}

export function Sidebar({ route, open, onClose }: { route: Route; open: boolean; onClose: () => void }) {
  const lab = useLab();
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-line bg-paper-2 transition-transform duration-200",
          "lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="border-b border-line px-5 pt-5 pb-4">
          <a href="#/" className="flex items-center gap-3" onClick={onClose}>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
              <Icon.Graph />
            </span>
            <div>
              <div className="font-display text-[20px] leading-none text-ink">SearchLab</div>
              <div className="mt-1 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">AI Search Algorithms</div>
            </div>
          </a>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          {GROUPS.map((group) => (
            <div key={group.title} className="mb-4">
              <div className="mb-1 flex items-center gap-2 px-2 text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
                {group.tone && <span className={cn("h-2 w-2 rounded-full", group.tone === "rust" ? "bg-rust" : "bg-steel")} />}
                {group.title}
              </div>
              {group.items.map((item) => {
                const active = item.match(route);
                const Ic = item.icon ? Icon[item.icon] : null;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
                      active ? "bg-surface font-semibold text-brand-2 shadow-sm" : "text-ink-2 hover:bg-paper hover:text-ink",
                    )}
                  >
                    {item.id && <span className="w-5 font-mono text-[11px] text-muted">{ALGORITHMS[item.id].number}</span>}
                    {Ic && <Ic width={16} height={16} className="shrink-0 text-muted" />}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.id && <span className="font-mono text-[11px] text-muted">{ALGORITHMS[item.id].short}</span>}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-line px-4 py-3">
          <div className="text-[11px] font-semibold tracking-wide text-muted uppercase">Current graph</div>
          <div className="mt-1 truncate text-sm font-medium text-ink" title={lab.graph.name}>
            {lab.graph.name}
          </div>
          <div className="tnum mt-0.5 text-xs text-muted">
            {lab.graph.nodes.length} nodes · {lab.graph.edges.length} edges · {lab.graph.weighted ? "weighted" : "unweighted"}
            {lab.graph.directed ? " · directed" : ""}
          </div>
          {lab.start && lab.goal && (
            <div className="mt-2 flex items-center gap-1">
              <Chip tone="emerald" className="h-5 px-1.5 text-[11px]">
                {lab.labelOf(lab.start)}
              </Chip>
              <Icon.ArrowRight width={12} height={12} className="text-muted" />
              <Chip tone="coral" className="h-5 px-1.5 text-[11px]">
                {lab.labelOf(lab.goal)}
              </Chip>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export function MobileBar({ onMenu }: { onMenu: () => void }) {
  return (
    <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-2 backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={onMenu}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line-2 bg-surface text-ink"
        aria-label="Open navigation"
      >
        <Icon.Menu />
      </button>
      <a href="#/" className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
          <Icon.Graph width={15} height={15} />
        </span>
        <span className="font-display text-[18px] text-ink">SearchLab</span>
      </a>
    </div>
  );
}

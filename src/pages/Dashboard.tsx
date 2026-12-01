import { useMemo } from "react";
import { useLab } from "../lib/store";
import { ALGORITHM_LIST, CATEGORY_META } from "../lib/explanations";
import { heuristicValue, makeProblem, runAlgorithm } from "../lib/algorithms";
import { SAMPLES } from "../lib/samples";
import { KARNATAKA_DISTRICT_OPTIONS, KARNATAKA_GRAPH, KARNATAKA_DISTRICTS } from "../lib/karnataka";
import type { Category } from "../lib/types";
import { AlgorithmCard } from "../components/AlgorithmCard";
import { SearchPlayer } from "../components/player";
import { GraphCanvas } from "../components/GraphCanvas";
import { Badge, Button, Callout, Select, buttonClass, SectionTitle } from "../components/ui";
import { Icon } from "../components/icons";
import { cn } from "../utils/cn";

const CONCEPTS = [
  {
    title: "State-space graph",
    text: "The problem is modelled as a graph: nodes are states (districts, cities, grid cells, puzzle configurations) and edges are the actions that move between them, optionally with a cost.",
    icon: <Icon.Graph />,
  },
  {
    title: "Frontier",
    text: "Every strategy keeps a frontier of discovered-but-not-yet-expanded nodes. The data structure holding it — queue, stack or priority queue — is what makes BFS, DFS and UCS different.",
    icon: <Icon.Layers />,
  },
  {
    title: "Goal test & path",
    text: "Expanding a node means generating its successors. The search ends when the goal is expanded (or generated); parent pointers are then followed backwards to recover the path.",
    icon: <Icon.Flag />,
  },
];

function KarnatakaPlanner() {
  const lab = useLab();
  const isK = lab.graph.sampleKey === "karnataka";
  const startId = isK ? lab.start : KARNATAKA_GRAPH.defaultStart;
  const goalId = isK ? lab.goal : KARNATAKA_GRAPH.defaultGoal;
  const apply = (patch: { start?: string; goal?: string }) => {
    if (!isK) lab.loadSample("karnataka");
    if (patch.start) lab.setStart(patch.start);
    if (patch.goal) lab.setGoal(patch.goal);
  };
  const startName = KARNATAKA_DISTRICTS.find((d) => d.id === startId)?.name ?? "—";
  const goalName = KARNATAKA_DISTRICTS.find((d) => d.id === goalId)?.name ?? "—";
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="dot-grid flex items-center justify-center p-4">
          <GraphCanvas graph={KARNATAKA_GRAPH} start={startId} goal={goalId} showWeights={false} className="max-w-[460px]" />
        </div>
        <div className="p-6">
          <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">Karnataka · 31 districts</p>
          <h2 className="mt-1 text-[26px] leading-tight sm:text-[30px]">District route planner</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            Pick any two districts. All eight algorithms then search the same road network with approximate highway distances in kilometres; Greedy and A* use the
            great-circle distance between district headquarters as their heuristic.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <Select label="Starting district" value={startId ?? ""} onChange={(v) => apply({ start: v })} options={KARNATAKA_DISTRICT_OPTIONS} />
            <Select label="Destination district" value={goalId ?? ""} onChange={(v) => apply({ goal: v })} options={KARNATAKA_DISTRICT_OPTIONS} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => { apply({}); window.location.hash = "#/algo/astar"; }}>
              <Icon.Route width={16} height={16} /> Find best route (A*)
            </Button>
            <Button variant="secondary" onClick={() => { apply({}); window.location.hash = "#/compare"; }}>
              <Icon.Chart width={16} height={16} /> Compare all 8
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted">
            <span className="font-medium text-emerald-2">{startName}</span> → <span className="font-medium text-coral-2">{goalName}</span> · currently loaded: {lab.graph.name} · {lab.graph.nodes.length} nodes
          </p>
        </div>
      </div>
    </section>
  );
}

export function Dashboard() {
  const lab = useLab();
  const hero = useMemo(() => {
    // Compact layout of the Greedy Trap so nodes stay readable in the hero card.
    const g: typeof SAMPLES.trap = {
      ...SAMPLES.trap,
      nodes: SAMPLES.trap.nodes.map((n) => ({ ...n, x: 110 + (n.x - 120) * 0.62, y: 300 + (n.y - 300) * 1.25 })),
    };
    return { graph: g, result: runAlgorithm("astar", makeProblem(g, "S", "G", 0, true)) };
  }, []);

  return (
    <div className="fade-in space-y-16">
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">Artificial Intelligence · Search</p>
          <h1 className="mt-3 text-[34px] leading-[1.1] sm:text-[42px]">
            Implementation &amp; Performance Comparison of AI Search Algorithms
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-2">
            A hands-on lab for eight classic search strategies — six blind, two heuristic-guided — run on the road network of Karnataka's 31 districts. Watch each
            algorithm explore district by district, and benchmark them side by side on execution time, districts visited, route length and route distance.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#/compare" className={buttonClass("primary", "lg")}>
              <Icon.Chart width={18} height={18} /> Compare all eight
            </a>
            <a href="#/algo/astar" className={buttonClass("secondary", "lg")}>
              Open A* Search <Icon.ArrowRight width={16} height={16} />
            </a>
          </div>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-5">
            {[
              ["8", "algorithms"],
              ["31", "districts"],
              ["6", "live metrics"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="tnum font-display text-[28px] leading-none text-ink">{v}</dt>
                <dd className="mt-1 text-xs tracking-wide text-muted uppercase">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3 shadow-card">
          <div className="mb-2 flex items-center justify-between px-2 text-xs text-muted">
            <span className="font-medium text-ink-2">Live demo · A* on the Greedy Trap graph</span>
            <span className="font-mono">S → G</span>
          </div>
          <SearchPlayer graph={hero.graph} result={hero.result} heuristicOf={(id) => heuristicValue(hero.graph, "G", id)} autoLoop hideControls labelOf={(id) => id} start="S" goal="G" />
          <p className="mt-2 px-2 text-center text-xs text-muted">Loops automatically · open any algorithm page for full controls</p>
        </div>
      </section>

      <section>
        <SectionTitle
          eyebrow="Karnataka dataset"
          title="31 districts, one road network"
          description="Every district is a node placed at its headquarters; edges are the major road corridors with approximate distances in kilometres. Choose a start and destination to search the real map below."
        />
        <KarnatakaPlanner />
      </section>

      <section>
        <SectionTitle
          eyebrow="Foundations"
          title="What is an AI search algorithm?"
          description="A search algorithm is a systematic procedure for finding a path from a start state to a goal state. Uninformed (blind) algorithms use only the graph structure; informed algorithms additionally use a heuristic h(n) that estimates how far a node is from the goal."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {CONCEPTS.map((c) => (
            <div key={c.title} className="rounded-xl border border-line bg-surface p-5 shadow-card">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-brand">{c.icon}</div>
              <h3 className="font-display text-[19px] text-ink">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{c.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Callout tone="honey" title="Route length ≠ route distance" icon={<Icon.Route />}>
            <b>Path length</b> is the number of edges in the path. <b>Path cost</b> is the sum of their weights — on the Karnataka map, the total road distance in km.
            BFS, IDDFS and bidirectional search minimise length; UCS and A* minimise cost. On unweighted graphs the two coincide.
          </Callout>
          <Callout tone="neutral" title="Complete vs optimal" icon={<Icon.Info />}>
            <b>Complete</b> means the algorithm always finds a solution when one exists. <b>Optimal</b> means it finds the cheapest one.
            DFS is complete on finite graphs but not optimal; A* is both — provided the heuristic never overestimates (the great-circle distance never does).
          </Callout>
        </div>
      </section>

      <section>
        <SectionTitle eyebrow="The eight algorithms" title="Two families, eight strategies" description="Each card opens a dedicated page where the algorithm runs on the current graph with a step-by-step animation, pseudocode, complexity and pros and cons." />
        {(["uninformed", "informed"] as Category[]).map((cat) => {
          const meta = CATEGORY_META[cat];
          return (
            <div key={cat} className="mb-8">
              <div className="mb-1 flex flex-wrap items-center gap-3">
                <span className={cn("h-3 w-3 rounded-full", meta.tone === "rust" ? "bg-rust" : "bg-steel")} />
                <h3 className="font-display text-[22px] text-ink">{meta.title}</h3>
                <Badge tone={meta.tone}>{cat === "informed" ? "uses h(n)" : "no heuristic"}</Badge>
              </div>
              <p className="mb-4 max-w-2xl text-sm text-ink-2">{meta.blurb}</p>
              <div className={cn("grid gap-4", cat === "uninformed" ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2")}>
                {ALGORITHM_LIST.filter((a) => a.category === cat).map((a) => (
                  <AlgorithmCard key={a.id} info={a} />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <SectionTitle eyebrow="Workflow" title="How to use the lab" />
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            { n: "1", title: "Pick or build a graph", text: "Start from the Karnataka district map, the Greedy Trap or the grid maze — or draw your own in the editor.", href: "#/graph", cta: "Open Graph Editor" },
            { n: "2", title: "Run an algorithm", text: "Choose start and goal, press Execute and watch the frontier grow. Step through every expansion.", href: "#/algo/bfs", cta: "Open Breadth-First Search" },
            { n: "3", title: "Compare all eight", text: "Run every algorithm on the identical problem and read the table, charts and winners.", href: "#/compare", cta: "Open Comparison" },
          ].map((s) => (
            <li key={s.n} className="flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-display text-lg text-white">{s.n}</span>
              <h3 className="mt-3 font-display text-[19px] text-ink">{s.title}</h3>
              <p className="mt-1 flex-1 text-sm text-ink-2">{s.text}</p>
              <a href={s.href} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-2 hover:underline">
                {s.cta} <Icon.ArrowRight width={14} height={14} />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold tracking-wide text-muted uppercase">Currently loaded graph</div>
            <div className="truncate font-display text-[20px] text-ink">{lab.graph.name}</div>
            <div className="tnum text-sm text-muted">
              {lab.graph.nodes.length} nodes · {lab.graph.edges.length} edges · {lab.graph.weighted ? (lab.graph.unit ? `weights in ${lab.graph.unit}` : "weighted") : "unweighted"}
              {lab.start && lab.goal ? ` · ${lab.labelOf(lab.start)} → ${lab.labelOf(lab.goal)}` : ""}
            </div>
          </div>
          <div className="flex gap-2">
            <a href="#/graph" className={buttonClass("secondary")}>
              <Icon.Edit width={16} height={16} /> Edit graph
            </a>
            <a href="#/compare" className={buttonClass("primary")}>
              <Icon.Chart width={16} height={16} /> Run comparison
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

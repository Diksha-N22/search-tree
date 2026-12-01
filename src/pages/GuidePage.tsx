import { useMemo } from "react";
import { useLab } from "../lib/store";
import { ALGORITHM_IDS } from "../lib/algorithms/core";
import { ALGORITHMS } from "../lib/explanations";
import { makeProblem, runAlgorithm } from "../lib/algorithms";
import { SAMPLES } from "../lib/samples";
import type { AlgorithmId, Graph, SearchResult } from "../lib/types";
import { Badge, Card, Callout, SectionTitle, buttonClass } from "../components/ui";
import { Icon } from "../components/icons";
import { formatCost, formatInt } from "../lib/format";

function expected(g: Graph, start: string, goal: string, limit: number): Record<AlgorithmId, SearchResult> {
  const out = {} as Record<AlgorithmId, SearchResult>;
  for (const id of ALGORITHM_IDS) out[id] = runAlgorithm(id, makeProblem(g, start, goal, limit, true));
  return out;
}

function ExpectedTable({ title, blurb, g, start, goal, limit }: { title: string; blurb: string; g: Graph; start: string; goal: string; limit: number }) {
  const res = useMemo(() => expected(g, start, goal, limit), [g, start, goal, limit]);
  const label = (id: string) => g.nodes.find((n) => n.id === id)?.label ?? id;
  return (
    <Card title={title} subtitle={blurb} padded={false}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-paper-2 text-left text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-4 py-2">Algorithm</th>
              <th className="px-3 py-2">Outcome</th>
              <th className="px-3 py-2">Path</th>
              <th className="px-3 py-2 text-right">Cost</th>
              <th className="px-3 py-2 text-right">Edges</th>
              <th className="px-3 py-2 text-right">Visited</th>
            </tr>
          </thead>
          <tbody>
            {ALGORITHM_IDS.map((id) => {
              const r = res[id];
              return (
                <tr key={id} className="border-t border-line">
                  <td className="px-4 py-1.5 font-medium text-ink">{ALGORITHMS[id].name}</td>
                  <td className="px-3 py-1.5">
                    {r.found ? (
                      <Badge tone="emerald">Found</Badge>
                    ) : r.status === "cutoff" ? (
                      <Badge tone="coral">Cut off</Badge>
                    ) : (
                      <Badge tone="coral">Not found</Badge>
                    )}
                  </td>
                  <td className="px-3 py-1.5 font-mono text-[13px] text-ink-2">{r.found ? r.path.map(label).join(" → ") : r.reason}</td>
                  <td className="tnum px-3 py-1.5 text-right font-mono">{r.found ? formatCost(r.pathCost) : "—"}</td>
                  <td className="tnum px-3 py-1.5 text-right font-mono">{r.found ? r.pathLength : "—"}</td>
                  <td className="tnum px-3 py-1.5 text-right font-mono">{formatInt(r.nodesVisited)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const TROUBLE: { q: string; a: string }[] = [
  { q: "An algorithm reports “No path found”.", a: "The goal is in a different connected component (or, in a directed graph, only reachable against the arrows). Add an edge in the Graph Editor or pick another goal. This is a genuine result, not an error — all uninformed algorithms will agree." },
  { q: "Depth-Limited Search says “Cut off at depth limit”.", a: "DLS never expands nodes at depth L, so a deeper goal is invisible to it. Raise the depth limit in the run panel (or use IDDFS, which raises it automatically). If DLS finishes with no cutoff and still fails, the goal is truly unreachable." },
  { q: "A* did not return the cheapest path.", a: "A* is only optimal with an admissible heuristic — one that never overestimates the remaining cost. On the Karnataka map the heuristic is the great-circle distance between district headquarters, which is admissible because every road weight is at least the straight-line distance. Switch the heuristic to Distance mode, or fix manual values." },
  { q: "Are the Karnataka road distances exact?", a: "No — they are rounded approximations along the major highway corridors, meant for teaching. The graph builder guarantees each weight is at least the straight-line distance, so A* and UCS remain provably optimal on this dataset. Edit any weight in the Graph Editor to use your own figures." },
  { q: "Execution times look tiny and change between runs.", a: "These graphs are small, so runs take microseconds. Each number is a wall-clock average over hundreds to thousands of untraced runs. Compare the relative ordering, not the absolute values; the “fastest” callout is recomputed on every run." },
  { q: "Greedy and A* return the same path.", a: "On small or easy graphs the two often agree. Try the Greedy Trap sample (S → G): Greedy follows the heuristic into the expensive S–A–D–G route while A* finds S–B–C–G." },
  { q: "I cannot add an edge.", a: "Self-loops and duplicate edges are rejected. In an undirected graph A—B and B—A are the same edge. Switch to Directed in Graph properties if you need both directions separately." },
  { q: "Bidirectional search behaves oddly on my directed graph.", a: "The backward search follows incoming edges. If the goal has no incoming edges, the two searches can never meet — add edges pointing into the goal." },
  { q: "The animation is very long on big graphs.", a: "IDDFS re-expands shallow nodes in every iteration, and every expansion is recorded as a step. Use “Skip to end” to jump to the final path, or keep random graphs below ~40 nodes." },
  { q: "My graph disappeared after reloading.", a: "The graph is saved in your browser's local storage. Clearing site data, using a private window, or the “Reset saved data” button on the error page will restore the default Karnataka district map." },
];

const GLOSSARY: [string, string][] = [
  ["Frontier", "Discovered but not yet expanded nodes. Queue (BFS), stack (DFS/DLS) or priority queue (UCS, Greedy, A*)."],
  ["Expansion", "Generating the successors of a node and adding the new ones to the frontier."],
  ["g(n)", "Exact cost of the path from the start to n."],
  ["h(n)", "Heuristic estimate of the cost from n to the goal."],
  ["f(n)", "Estimated total cost through n; f = g + h in A*."],
  ["Admissible", "A heuristic that never overestimates: h(n) ≤ true remaining cost. Guarantees A* optimality."],
  ["Complete", "Guaranteed to find a solution whenever one exists."],
  ["Optimal", "Guaranteed to find the cheapest solution."],
  ["b, d, m, L", "Branching factor, depth of shallowest goal, maximum depth, depth limit."],
  ["Path length", "Number of edges in a path."],
  ["Path cost", "Sum of the edge weights in a path."],
  ["Cutoff", "DLS result meaning “the search hit the depth limit; the goal might be deeper”."],
];

export function GuidePage() {
  const lab = useLab();
  return (
    <div className="fade-in space-y-10">
      <SectionTitle
        eyebrow="Guide"
        title="How to use SearchLab"
        description="Quick start, sample inputs with their expected outputs, troubleshooting and a glossary. Every expected value below is computed live by the real algorithms — nothing is hardcoded."
      />

      <section className="grid gap-4 md:grid-cols-4">
        {[
          { n: "1", t: "Load a graph", d: "Open the Graph Editor and pick the Karnataka district map, the Greedy Trap or the Grid maze — or draw your own.", href: "#/graph" },
          { n: "2", t: "Pick start & goal", d: "Use the Select / Move tool, the node list, or the “Set as start / goal” buttons.", href: "#/graph" },
          { n: "3", t: "Run an algorithm", d: "Choose one of the eight algorithm pages and press Execute; use the player controls to step through the search.", href: "#/algo/bfs" },
          { n: "4", t: "Compare", d: "Run all eight on the identical test case and read the table, charts and winners.", href: "#/compare" },
        ].map((s) => (
          <a key={s.n} href={s.href} className="group rounded-xl border border-line bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-pop">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-display text-base text-white">{s.n}</span>
            <h3 className="mt-3 font-display text-[18px] text-ink group-hover:text-brand-2">{s.t}</h3>
            <p className="mt-1 text-sm text-ink-2">{s.d}</p>
          </a>
        ))}
      </section>

      <section>
        <h2 className="mb-1 font-display text-[24px]">Sample input &amp; expected output</h2>
        <p className="mb-4 max-w-3xl text-sm text-ink-2">
          Load a sample in the Graph Editor, then open any algorithm page. These tables show what you should see for each algorithm (computed right now).
        </p>
        <div className="space-y-4">
          <ExpectedTable title="Karnataka · Bengaluru Urban → Belagavi" blurb="31 districts, road distances in km, great-circle heuristic. DLS is cut off at depth limit 4 on purpose." g={SAMPLES.karnataka} start="bengaluru_urban" goal="belagavi" limit={4} />
          <ExpectedTable title="Karnataka · Mangaluru (Dakshina Kannada) → Kalaburagi" blurb="Coast to north-east interior — a long route where informed search shines." g={SAMPLES.karnataka} start="dakshina_kannada" goal="kalaburagi" limit={6} />
          <ExpectedTable title="Greedy Trap · S → G" blurb="Weighted, 6 nodes. Greedy takes the expensive route; UCS and A* find cost 870." g={SAMPLES.trap} start="S" goal="G" limit={3} />
          <ExpectedTable title="Grid maze · A1 → E8" blurb="Unweighted, 34 nodes. Path length equals path cost." g={SAMPLES.maze} start="A1" goal="E8" limit={6} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-[24px]">Troubleshooting</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {TROUBLE.map((t) => (
            <div key={t.q} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex gap-2 font-medium text-ink">
                <Icon.Alert width={16} height={16} className="mt-1 shrink-0 text-honey-2" /> {t.q}
              </div>
              <p className="mt-1.5 pl-6 text-sm leading-relaxed text-ink-2">{t.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card title="Glossary" padded={false}>
          <dl className="divide-y divide-line">
            {GLOSSARY.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 px-5 py-2.5">
                <dt className="text-sm font-semibold text-ink">{k}</dt>
                <dd className="text-sm text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="space-y-4">
          <Callout tone="brand" title="How measurements work" icon={<Icon.Timer width={16} height={16} />}>
            <p>
              Each algorithm runs once with step tracing for the animation, then repeatedly without tracing until at least 6 ms has elapsed (up to 20 000 runs). The reported time is the
              average per run, measured with the high-resolution <code className="font-mono text-xs">performance.now()</code> timer. Nodes visited counts expansions, including IDDFS
              re-expansions; peak frontier is the largest queue/stack observed and serves as an empirical proxy for memory use.
            </p>
          </Callout>
          <Callout tone="honey" title="Fair comparison rules" icon={<Icon.Info width={16} height={16} />}>
            <p>
              Every algorithm receives the same graph object, start node, goal node and depth limit, and the same heuristic function (Greedy and A*). Path length (edges) and path cost (sum of weights) are reported separately; on unweighted graphs they coincide.
            </p>
          </Callout>
          <Callout tone="neutral" title="Project structure" icon={<Icon.Layers width={16} height={16} />}>
            <p className="font-mono text-xs leading-relaxed">
              lib/algorithms/* — the 8 algorithms + core (≈ algorithms.py)
              <br />
              components/GraphCanvas, player — visualisation (≈ graph_visualization.py)
              <br />
              pages/ComparePage, lib/algorithms/runAndMeasure — comparison &amp; timing (≈ comparison.py)
              <br />
              lib/explanations — theory content (≈ explanations.ts)
            </p>
          </Callout>
          <div className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-2">
            <div className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">Currently loaded</div>
            <span className="font-medium text-ink">{lab.graph.name}</span> · {lab.graph.nodes.length} nodes · {lab.graph.edges.length} edges
            {lab.start && lab.goal ? (
              <>
                {" "}
                · {lab.labelOf(lab.start)} → {lab.labelOf(lab.goal)}
              </>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="#/compare" className={buttonClass("primary", "sm")}>
                Run comparison
              </a>
              <a href="#/learn" className={buttonClass("secondary", "sm")}>
                Start learning
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

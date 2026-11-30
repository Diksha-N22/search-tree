import { useCallback, useEffect, useMemo, useState } from "react";
import type { AlgorithmId } from "../lib/types";
import { useLab } from "../lib/store";
import { ALGORITHMS } from "../lib/explanations";
import { ALGORITHM_IDS, categoryOf } from "../lib/algorithms/core";
import { runAndMeasure, type TimedResult } from "../lib/algorithms";
import { BarChart, HBar, type BarDatum } from "../components/charts";
import { GraphCanvas } from "../components/GraphCanvas";
import { Badge, Button, Callout, Card, Chip, EmptyState, Kpi, NumberField, PathChips, SectionTitle, Select, buttonClass } from "../components/ui";
import { Icon } from "../components/icons";
import { formatCost, formatDistance, formatInt, formatMicros } from "../lib/format";
import { cn } from "../utils/cn";

type Results = Record<AlgorithmId, TimedResult>;

const COLOR = { uninformed: "#3d6b9e", informed: "#d9742a" } as const;
const colorFor = (id: AlgorithmId) => COLOR[categoryOf(id)];
const chartLabel = (id: AlgorithmId) => (id === "bidirectional" ? "Bidir." : ALGORITHMS[id].short);

export function ComparePage() {
  const lab = useLab();
  const ready = lab.graph.nodes.length >= 2 && !!lab.start && !!lab.goal;
  const [results, setResults] = useState<Results | null>(null);
  const [stamp, setStamp] = useState<string>("");
  const [highlight, setHighlight] = useState<AlgorithmId | null>(null);
  const unit = lab.graph.unit;
  const noun = lab.graph.noun ?? "node";
  const nounCap = noun.charAt(0).toUpperCase() + noun.slice(1);

  const run = useCallback(() => {
    if (!lab.start || !lab.goal) return;
    const out = {} as Results;
    for (const id of ALGORITHM_IDS) out[id] = runAndMeasure(id, lab.graph, lab.start, lab.goal, lab.depthLimit);
    setResults(out);
    setStamp(new Date().toLocaleTimeString());
  }, [lab.graph, lab.start, lab.goal, lab.depthLimit]);

  useEffect(() => {
    run();
  }, [run]);

  const stats = useMemo(() => {
    if (!results) return null;
    const list = ALGORITHM_IDS.map((id) => ({ id, r: results[id].result, t: results[id].timeMicros }));
    const found = list.filter((x) => x.r.found);
    const minCost = found.length ? Math.min(...found.map((x) => x.r.pathCost)) : null;
    const maxVisited = Math.max(1, ...list.map((x) => x.r.nodesVisited));
    return {
      list,
      maxVisited,
      minCost,
      fastest: list.reduce((a, b) => (b.t < a.t ? b : a)),
      fewest: list.reduce((a, b) => (b.r.nodesVisited < a.r.nodesVisited ? b : a)),
      cheapest: found.length ? found.reduce((a, b) => (b.r.pathCost < a.r.pathCost ? b : a)) : null,
      shortest: found.length ? found.reduce((a, b) => (b.r.pathLength < a.r.pathLength ? b : a)) : null,
    };
  }, [results]);

  const nodeOptions = lab.graph.nodes.map((n) => ({ value: n.id, label: n.label }));
  const labelOf = lab.labelOf;
  const isGeo = !!lab.graph.geo;

  const chart = (pick: (id: AlgorithmId) => number | null): BarDatum[] =>
    ALGORITHM_IDS.map((id) => ({ key: id, label: chartLabel(id), value: pick(id), color: colorFor(id), detail: ALGORITHMS[id].name }));

  const previewId = highlight ?? stats?.cheapest?.id ?? ALGORITHM_IDS[0];
  const preview = results ? results[previewId].result : null;
  const previewVisual = useMemo(() => {
    if (!preview || !preview.found) return null;
    return { visited: new Set<string>(), visitedSecondary: new Set<string>(), frontier: new Set<string>(), current: null, path: preview.path, nodeLabels: {} };
  }, [preview]);

  return (
    <div className="fade-in space-y-8">
      <SectionTitle
        eyebrow="Benchmark"
        title="Algorithm Comparison"
        description={`All eight algorithms run on the identical graph, start ${noun}, goal ${noun} and depth limit. Timings are averaged over many untraced runs; every number below comes from actually executing the algorithms.`}
        actions={
          <a href="#/graph" className={buttonClass("secondary")}>
            <Icon.Edit width={16} height={16} /> Edit graph
          </a>
        }
      />

      {!ready ? (
        <EmptyState
          icon={<Icon.Graph />}
          title="Load a graph to compare"
          description="The comparison needs at least two nodes with a start and a goal."
          action={
            <a href="#/graph" className={buttonClass("primary")}>
              Open Graph Editor
            </a>
          }
        />
      ) : (
        <>
          <Card title="Test case" subtitle={`${lab.graph.name} — ${lab.graph.description}`}>
            <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_auto_auto]">
              <Select label={isGeo ? "Starting district" : "Start node"} value={lab.start ?? ""} onChange={lab.setStart} options={nodeOptions} />
              <Select label={isGeo ? "Destination district" : "Goal node"} value={lab.goal ?? ""} onChange={lab.setGoal} options={nodeOptions} />
              <NumberField label="Depth limit (DLS)" value={lab.depthLimit} onChange={lab.setDepthLimit} min={0} max={Math.max(0, lab.graph.nodes.length - 1)} />
              <Button size="lg" onClick={run} className="md:w-auto">
                <Icon.Play width={16} height={16} /> Run all 8 algorithms
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span className="tnum">
                {lab.graph.nodes.length} {noun}s · {lab.graph.edges.length} edges · {lab.graph.weighted ? (unit ? `weights in ${unit}` : "weighted") : "unweighted (every edge = 1)"} ·{" "}
                {lab.graph.directed ? "directed" : "undirected"} · heuristic: {lab.graph.heuristicMode === "manual" ? "manual table" : lab.graph.geo ? "great-circle distance (km)" : "straight-line distance"}
              </span>
              {stamp && (
                <span>
                  Last run {stamp} · timing ≈ {formatMicros(results?.bfs.timeMicros)} avg per run of BFS across {formatInt(results?.bfs.runs ?? 0)} runs
                </span>
              )}
            </div>
          </Card>

          {results && stats && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Kpi
                  label="Fastest algorithm"
                  value={
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: colorFor(stats.fastest.id) }} />
                      {ALGORITHMS[stats.fastest.id].name}
                    </span>
                  }
                  sub={`${formatMicros(stats.fastest.t)} average per run`}
                  icon={<Icon.Timer />}
                />
                <Kpi
                  label={`Fewest ${noun}s visited`}
                  value={
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: colorFor(stats.fewest.id) }} />
                      {ALGORITHMS[stats.fewest.id].name}
                    </span>
                  }
                  sub={`${formatInt(stats.fewest.r.nodesVisited)} expansions`}
                  icon={<Icon.Eye />}
                />
                <Kpi
                  label={unit ? `Shortest route distance (${unit})` : "Lowest path cost"}
                  value={
                    stats.cheapest ? (
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ background: colorFor(stats.cheapest.id) }} />
                        {ALGORITHMS[stats.cheapest.id].name}
                      </span>
                    ) : (
                      "—"
                    )
                  }
                  sub={stats.minCost !== null ? `${formatDistance(stats.minCost, unit)}` : "no algorithm found a route"}
                  icon={<Icon.Route />}
                />
                <Kpi
                  label="Shortest route (links)"
                  value={
                    stats.shortest ? (
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ background: colorFor(stats.shortest.id) }} />
                        {ALGORITHMS[stats.shortest.id].name}
                      </span>
                    ) : (
                      "—"
                    )
                  }
                  sub={stats.shortest ? `${stats.shortest.r.pathLength} link(s) · ${stats.shortest.r.pathLength + 1} ${noun}s` : "no route found"}
                  icon={<Icon.Flag />}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
                <Card title={lab.graph.outline ? `${lab.graph.name} — routes on the map` : "Routes on the graph"} subtitle="Hover a row in the table to preview another algorithm's route" padded={false}>
                  <div className="dot-grid p-3">
                    <GraphCanvas
                      graph={lab.graph}
                      state={previewVisual}
                      start={lab.start}
                      goal={lab.goal}
                      showWeights={false}
                      className={lab.graph.outline ? "mx-auto max-w-[380px]" : undefined}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorFor(previewId) }} />
                    <span className="font-medium text-ink">{ALGORITHMS[previewId].name}</span>
                    {preview?.found ? (
                      <span className="tnum text-muted">
                        {formatDistance(preview.pathCost, unit)} · {preview.pathLength} links
                      </span>
                    ) : (
                      <span className="text-muted">{preview?.reason}</span>
                    )}
                  </div>
                </Card>
                <Callout tone="neutral" icon={<Icon.Info />} className="self-start">
                  <b>Which algorithms found an optimal route here?</b>{" "}
                  {stats.list
                    .filter((x) => x.r.found && x.r.pathCost === stats.minCost)
                    .map((x) => ALGORITHMS[x.id].short)
                    .join(", ") || "none"}
                  {stats.minCost !== null && <> — all reached the minimum distance of {formatDistance(stats.minCost, unit)}.</>} By theory, UCS and A* (with an admissible
                  heuristic) are always cost-optimal; BFS, IDDFS and bidirectional search are length-optimal only.
                  {isGeo && <> On this map every road weight is at least the straight-line distance, so the geographic heuristic is admissible and A* is guaranteed optimal for any pair of districts.</>}
                </Callout>
              </div>

              <Card title="Comparison table" subtitle="Hover a row to highlight it · ★ marks the best value in each column" padded={false}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-sm">
                    <thead className="bg-paper-2 text-left text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-4 py-2.5">#</th>
                        <th className="px-3 py-2.5">Algorithm</th>
                        <th className="px-3 py-2.5">Result</th>
                        <th className="px-3 py-2.5 text-right">{unit ? `Distance (${unit})` : "Path cost"}</th>
                        <th className="px-3 py-2.5 text-right">Links</th>
                        <th className="px-3 py-2.5 text-right">{nounCap}s visited</th>
                        <th className="px-3 py-2.5 text-right">Peak frontier</th>
                        <th className="px-3 py-2.5 text-right">Time (avg)</th>
                        <th className="px-3 py-2.5">Time complexity</th>
                        <th className="px-3 py-2.5">Space complexity</th>
                        <th className="px-3 py-2.5">Optimal route?</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.list.map(({ id, r, t }) => {
                        const info = ALGORITHMS[id];
                        const isFastest = id === stats.fastest.id;
                        const isFewest = id === stats.fewest.id;
                        const isCheapest = !!stats.cheapest && id === stats.cheapest.id;
                        const isShortest = !!stats.shortest && id === stats.shortest.id;
                        const optimalHere = r.found && r.pathCost === stats.minCost;
                        return (
                          <tr
                            key={id}
                            onMouseEnter={() => setHighlight(id)}
                            onMouseLeave={() => setHighlight(null)}
                            onClick={() => (window.location.hash = `#/algo/${id}`)}
                            className={cn("cursor-pointer border-t border-line transition-colors hover:bg-surface-2", highlight === id && "bg-brand-soft/50")}
                          >
                            <td className="tnum px-4 py-2 font-mono text-xs text-muted">{info.number}</td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorFor(id) }} />
                                <div>
                                  <div className="font-medium text-ink">{info.name}</div>
                                  <div className="text-xs text-muted">{info.category === "informed" ? "Informed" : "Uninformed"}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              {r.found ? (
                                <Badge tone="emerald">Found</Badge>
                              ) : r.status === "cutoff" ? (
                                <Badge tone="coral">Cut off (L = {lab.depthLimit})</Badge>
                              ) : (
                                <Badge tone="coral">Not found</Badge>
                              )}
                            </td>
                            <td className={cn("tnum px-3 py-2 text-right font-mono", isCheapest && "rounded bg-emerald-soft font-semibold text-emerald-2")}>
                              {r.found ? `${isCheapest ? "★ " : ""}${formatCost(r.pathCost)}` : "—"}
                            </td>
                            <td className={cn("tnum px-3 py-2 text-right font-mono", isShortest && "rounded bg-emerald-soft font-semibold text-emerald-2")}>
                              {r.found ? `${isShortest ? "★ " : ""}${r.pathLength}` : "—"}
                            </td>
                            <td className={cn("tnum px-3 py-2 text-right", isFewest && "rounded bg-steel-soft font-semibold text-steel-2")}>
                              <div className="flex items-center justify-end gap-2">
                                <HBar value={r.nodesVisited} max={stats.maxVisited} color={colorFor(id)} />
                                <span className="w-12 font-mono">
                                  {isFewest ? "★ " : ""}
                                  {formatInt(r.nodesVisited)}
                                </span>
                              </div>
                            </td>
                            <td className="tnum px-3 py-2 text-right font-mono">{formatInt(r.maxFrontierSize)}</td>
                            <td className={cn("tnum px-3 py-2 text-right font-mono", isFastest && "rounded bg-honey-soft font-semibold text-honey-2")}>
                              {isFastest ? "★ " : ""}
                              {formatMicros(t)}
                            </td>
                            <td className="tnum px-3 py-2 font-mono text-[13px]">{info.timeComplexity}</td>
                            <td className="tnum px-3 py-2 font-mono text-[13px]">{info.spaceComplexity}</td>
                            <td className="px-3 py-2 text-xs">
                              {r.found ? (
                                optimalHere ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-emerald-2">
                                    <Icon.Check width={14} height={14} /> Yes
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-medium text-coral-2">
                                    <Icon.X width={14} height={14} /> No (+{formatCost(r.pathCost - (stats.minCost ?? 0))}{unit ? ` ${unit}` : ""})
                                  </span>
                                )
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                              <div className="text-[11px] text-muted">theory: {info.optimalKey === "yes" ? "always" : info.optimalKey === "unit" ? "unit cost only" : "never"}</div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <BarChart
                  title="Execution time"
                  subtitle="Lower is better · microseconds per run"
                  data={chart((id) => results[id].timeMicros)}
                  format={(v) => formatMicros(v)}
                  tickFormat={(v) => (v === 0 ? "0" : v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)} ms` : `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} µs`)}
                  best="min"
                />
                <BarChart
                  title={`${nounCap}s visited`}
                  subtitle="Number of node expansions · lower is better"
                  data={chart((id) => results[id].result.nodesVisited)}
                  format={(v) => `${formatInt(v)} ${noun}s`}
                  tickFormat={(v) => formatInt(v)}
                  best="min"
                />
                <BarChart
                  title={unit ? `Total route distance (${unit})` : "Total path cost"}
                  subtitle={unit ? "Sum of road distances along the found route · hatched = no route found" : "Sum of edge weights along the found path · hatched = no path found"}
                  data={chart((id) => (results[id].result.found ? results[id].result.pathCost : null))}
                  format={(v) => formatDistance(v, unit)}
                  tickFormat={(v) => formatInt(v)}
                  best="min"
                />
                <BarChart
                  title="Route length (links)"
                  subtitle="Number of road links / edges in the found route · hatched = none"
                  data={chart((id) => (results[id].result.found ? results[id].result.pathLength : null))}
                  format={(v) => `${v} link${v === 1 ? "" : "s"}`}
                  tickFormat={(v) => formatInt(v)}
                  best="min"
                />
              </div>

              <Card title="Routes found" subtitle="Same start and goal for every algorithm — click an algorithm to open its page">
                <ul className="divide-y divide-line">
                  {stats.list.map(({ id, r }) => (
                    <li key={id} className="flex flex-wrap items-center gap-3 py-2.5">
                      <a href={`#/algo/${id}`} className="flex w-56 min-w-[180px] items-center gap-2 text-sm font-medium text-ink hover:text-brand-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorFor(id) }} />
                        {ALGORITHMS[id].name}
                      </a>
                      <div className="min-w-0 flex-1">
                        {r.found ? <PathChips nodes={r.path} labelOf={labelOf} tone={r.pathCost === stats.minCost ? "brand" : "neutral"} /> : <span className="text-sm text-muted">{r.reason}</span>}
                      </div>
                      <span className="tnum text-xs text-muted">{r.found ? `${formatDistance(r.pathCost, unit)} · ${r.pathLength} links` : ""}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card title="Time & space complexity — theory" subtitle="Asymptotic behaviour independent of any particular graph" padded={false}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead className="bg-paper-2 text-left text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Algorithm</th>
                        <th className="px-3 py-2.5">Time</th>
                        <th className="px-3 py-2.5">Space</th>
                        <th className="px-3 py-2.5">Complete</th>
                        <th className="px-3 py-2.5">Optimal</th>
                        <th className="px-3 py-2.5">Measured time</th>
                        <th className="px-3 py-2.5">Measured peak frontier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.list.map(({ id, r, t }) => (
                        <tr key={id} className="border-t border-line">
                          <td className="px-4 py-2 font-medium text-ink">{ALGORITHMS[id].name}</td>
                          <td className="tnum px-3 py-2 font-mono text-[13px]">{ALGORITHMS[id].timeComplexity}</td>
                          <td className="tnum px-3 py-2 font-mono text-[13px]">{ALGORITHMS[id].spaceComplexity}</td>
                          <td className="px-3 py-2 text-xs">{ALGORITHMS[id].complete}</td>
                          <td className="px-3 py-2 text-xs">{ALGORITHMS[id].optimal}</td>
                          <td className="tnum px-3 py-2 font-mono text-[13px]">{formatMicros(t)}</td>
                          <td className="tnum px-3 py-2 font-mono text-[13px]">{formatInt(r.maxFrontierSize)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                <Chip tone="steel">Uninformed</Chip>
                <Chip tone="rust">Informed</Chip>
                <span>
                  Execution time is wall-clock time averaged over {formatInt(results.bfs.runs)}+ untraced runs per algorithm. Compare relative values, not absolute ones — they depend on your machine.
                </span>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AlgorithmId } from "../lib/types";
import { useLab } from "../lib/store";
import { ALGORITHMS } from "../lib/explanations";
import { ALGORITHM_IDS } from "../lib/algorithms/core";
import { heuristicDescription, runAndMeasure, type TimedResult } from "../lib/algorithms";
import { CanvasFrame, Legend, OrderStrip, PlayerControls, StepInfo, StepLog, stepToVisual, usePlayback } from "../components/player";
import { GraphCanvas } from "../components/GraphCanvas";
import { Badge, Button, Callout, Card, Chip, EmptyState, Kpi, NumberField, PathChips, Select, Tabs, buttonClass } from "../components/ui";
import { Icon } from "../components/icons";
import { formatCost, formatDistance, formatInt, formatMicros } from "../lib/format";
import { cn } from "../utils/cn";

type Tab = "overview" | "pseudocode" | "complexity" | "pros";

const KEYWORDS = /\b(if|while|for|each|return|continue|then|to|in|not|and|or|FAILURE|failure|cutoff|found|true|false)\b/;

function CodeBlock({ lines }: { lines: string[] }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-ink p-4 font-mono text-[13px] leading-relaxed text-paper shadow-inner">
      {lines.map((line, i) => {
        const commentIdx = line.indexOf("//");
        const code = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
        const comment = commentIdx >= 0 ? line.slice(commentIdx) : "";
        const parts = code.split(new RegExp(`(${KEYWORDS.source})`));
        return (
          <div key={i} className="whitespace-pre">
            <span className="mr-4 inline-block w-5 text-right text-muted select-none">{i + 1}</span>
            {parts.map((p, j) =>
              KEYWORDS.test(p) ? (
                <span key={j} className="font-semibold text-honey">
                  {p}
                </span>
              ) : (
                <span key={j}>{p}</span>
              ),
            )}
            {comment && <span className="text-muted">{comment}</span>}
          </div>
        );
      })}
    </pre>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h4 className="mb-2 mt-5 font-display text-[18px] text-ink first:mt-0">{children}</h4>;
}

export function AlgorithmPage({ id }: { id: AlgorithmId }) {
  const lab = useLab();
  const info = ALGORITHMS[id];
  const [tab, setTab] = useState<Tab>("overview");
  const [showH, setShowH] = useState(info.usesHeuristic);
  const [showDistances, setShowDistances] = useState(true);
  const ready = lab.graph.nodes.length >= 2 && !!lab.start && !!lab.goal;
  const [timed, setTimed] = useState<TimedResult | null>(null);

  const unit = lab.graph.unit;
  const noun = lab.graph.noun ?? "node";
  const nounCap = noun.charAt(0).toUpperCase() + noun.slice(1);
  const isGeo = !!lab.graph.geo;

  useEffect(() => {
    setTab("overview");
    setShowH(info.usesHeuristic);
  }, [id, info.usesHeuristic]);

  const execute = useCallback(() => {
    if (!lab.start || !lab.goal) return;
    setTimed(runAndMeasure(id, lab.graph, lab.start, lab.goal, lab.depthLimit));
  }, [id, lab.graph, lab.start, lab.goal, lab.depthLimit]);

  useEffect(() => {
    execute();
  }, [execute]);

  const result = timed?.result ?? null;
  const pb = usePlayback(result);
  const step = result ? result.steps[Math.min(pb.index, Math.max(0, result.steps.length - 1))] : null;
  const visual = useMemo(() => (step ? stepToVisual(step) : null), [step]);
  const labelOf = lab.labelOf;
  const tone = info.category === "informed" ? "rust" : "steel";
  const nodeOptions = lab.graph.nodes.map((n) => ({ value: n.id, label: n.label }));
  const idx = ALGORITHM_IDS.indexOf(id);
  const prev = ALGORITHM_IDS[idx - 1];
  const next = ALGORITHM_IDS[idx + 1];

  return (
    <div className="fade-in space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge tone={tone}>{info.category === "informed" ? "Informed Search" : "Uninformed Search"}</Badge>
          <span>
            Algorithm {info.number} of 08 · {info.keyIdea}
          </span>
        </div>
        <h1 className="mt-2 text-[32px] leading-tight sm:text-[38px]">{info.name}</h1>
        <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-ink-2">{info.tagline}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge>Complete: {info.complete}</Badge>
          <Badge tone={info.optimalKey === "yes" ? "emerald" : info.optimalKey === "unit" ? "honey" : "coral"}>Optimal: {info.optimal}</Badge>
          <Badge>Time {info.timeComplexity}</Badge>
          <Badge>Space {info.spaceComplexity}</Badge>
        </div>
      </header>

      {!ready ? (
        <EmptyState
          icon={<Icon.Graph />}
          title="The current graph is not ready to search"
          description="You need at least two nodes with a start and a goal. Load a sample graph or add nodes in the Graph Editor."
          action={
            <a href="#/graph" className={buttonClass("primary")}>
              Open Graph Editor
            </a>
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="min-w-0 space-y-6">
            <Card
              title="Search visualisation"
              subtitle={`${lab.graph.name} · ${lab.graph.nodes.length} ${noun}s · ${lab.graph.edges.length} edges · ${lab.graph.weighted ? (unit ? `weights in ${unit}` : "weighted") : "unweighted"}`}
              actions={<Badge tone="steel">{info.frontierName}</Badge>}
              padded={false}
            >
              <div className="p-4">
                <CanvasFrame className={lab.graph.outline ? "mx-auto max-w-[720px]" : undefined}>
                  <GraphCanvas
                    graph={lab.graph}
                    state={visual}
                    start={lab.start}
                    goal={lab.goal}
                    showWeights={showDistances}
                    showHeuristic={showH && info.usesHeuristic}
                    heuristicOf={lab.heuristicOf}
                  />
                </CanvasFrame>
                {step && <StepInfo step={step} algorithm={id} labelOf={labelOf} />}
                <div className="mt-3">
                  <PlayerControls
                    pb={pb}
                    extra={
                      <div className="flex items-center gap-3">
                        {lab.graph.weighted && (
                          <label className="hidden cursor-pointer items-center gap-1.5 text-xs text-ink-2 sm:flex">
                            <input type="checkbox" checked={showDistances} onChange={(e) => setShowDistances(e.target.checked)} className="accent-[#136f63]" />
                            {unit ? `distances (${unit})` : "weights"}
                          </label>
                        )}
                        {info.usesHeuristic && (
                          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-2">
                            <input type="checkbox" checked={showH} onChange={(e) => setShowH(e.target.checked)} className="accent-[#136f63]" />
                            show h(n)
                          </label>
                        )}
                      </div>
                    }
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <Legend bidirectional={id === "bidirectional"} />
                  <span className="text-xs text-muted">Space play/pause · ← → step · R reset</span>
                </div>
                {result && result.steps.length > 0 && (
                  <div className="mt-3">
                    <div className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">Search order · click a {noun} to jump</div>
                    <OrderStrip steps={result.steps} index={pb.index} onSelect={pb.setIndex} labelOf={labelOf} />
                  </div>
                )}
              </div>
            </Card>

            {result && (
              <Card title="Step-by-step execution" subtitle={`${result.steps.length} recorded steps · click a row to jump to it`}>
                <StepLog steps={result.steps} index={pb.index} onSelect={pb.setIndex} labelOf={labelOf} />
              </Card>
            )}

            <Card padded={false}>
              <div className="px-3 pt-2">
                <Tabs
                  tabs={[
                    { id: "overview", label: "Overview" },
                    { id: "pseudocode", label: "Pseudocode" },
                    { id: "complexity", label: "Complexity" },
                    { id: "pros", label: "Pros & Cons" },
                  ]}
                  value={tab}
                  onChange={setTab}
                />
              </div>
              <div className="p-5 text-[15px] leading-relaxed text-ink-2">
                {tab === "overview" && (
                  <div>
                    <SectionHeading>Definition</SectionHeading>
                    <p>{info.definition}</p>
                    <SectionHeading>Working principle</SectionHeading>
                    <ul className="list-disc space-y-1.5 pl-5">
                      {info.principle.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                    <SectionHeading>Step-by-step procedure</SectionHeading>
                    <ol className="space-y-2">
                      {info.procedure.map((s, i) => (
                        <li key={s} className="flex gap-3">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft font-mono text-xs font-semibold text-brand-2">
                            {i + 1}
                          </span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                {tab === "pseudocode" && <CodeBlock lines={info.pseudocode} />}
                {tab === "complexity" && (
                  <div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        ["Time complexity", info.timeComplexity],
                        ["Space complexity", info.spaceComplexity],
                        ["Complete", info.complete],
                        ["Optimal", info.optimal],
                      ].map(([k, v]) => (
                        <div key={k} className="rounded-lg border border-line bg-surface-2 p-4">
                          <div className="text-xs font-semibold tracking-wide text-muted uppercase">{k}</div>
                          <div className="tnum mt-1 font-display text-[22px] text-ink">{v}</div>
                        </div>
                      ))}
                    </div>
                    <SectionHeading>What this means</SectionHeading>
                    <p>{info.complexityNotes}</p>
                    <SectionHeading>All eight side by side</SectionHeading>
                    <div className="overflow-x-auto rounded-lg border border-line">
                      <table className="w-full text-sm">
                        <thead className="bg-paper-2 text-left text-xs tracking-wide text-muted uppercase">
                          <tr>
                            <th className="px-3 py-2">Algorithm</th>
                            <th className="px-3 py-2">Time</th>
                            <th className="px-3 py-2">Space</th>
                            <th className="px-3 py-2">Optimal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ALGORITHM_IDS.map((aid) => (
                            <tr key={aid} className={cn("border-t border-line", aid === id && "bg-brand-soft/60")}>
                              <td className="px-3 py-1.5 font-medium text-ink">{ALGORITHMS[aid].name}</td>
                              <td className="tnum px-3 py-1.5 font-mono text-[13px]">{ALGORITHMS[aid].timeComplexity}</td>
                              <td className="tnum px-3 py-1.5 font-mono text-[13px]">{ALGORITHMS[aid].spaceComplexity}</td>
                              <td className="px-3 py-1.5 text-xs">{ALGORITHMS[aid].optimal}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                {tab === "pros" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-emerald/30 bg-emerald-soft/50 p-4">
                      <h4 className="mb-3 flex items-center gap-2 font-display text-[18px] text-emerald-2">
                        <Icon.Check /> Advantages
                      </h4>
                      <ul className="space-y-2">
                        {info.advantages.map((a) => (
                          <li key={a} className="flex gap-2 text-sm">
                            <Icon.Check width={16} height={16} className="mt-0.5 shrink-0 text-emerald" />
                            {a}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg border border-coral/30 bg-coral-soft/50 p-4">
                      <h4 className="mb-3 flex items-center gap-2 font-display text-[18px] text-coral-2">
                        <Icon.X /> Disadvantages
                      </h4>
                      <ul className="space-y-2">
                        {info.disadvantages.map((a) => (
                          <li key={a} className="flex gap-2 text-sm">
                            <Icon.X width={16} height={16} className="mt-0.5 shrink-0 text-coral" />
                            {a}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <aside className="space-y-5 xl:sticky xl:top-6 xl:self-start">
            <Card title={`Run ${info.short} on the current graph`}>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Select label={isGeo ? "Starting district" : "Start node"} value={lab.start ?? ""} onChange={lab.setStart} options={nodeOptions} />
                  <Select label={isGeo ? "Destination district" : "Goal node"} value={lab.goal ?? ""} onChange={lab.setGoal} options={nodeOptions} />
                </div>
                {info.usesDepthLimit && (
                  <NumberField
                    label="Depth limit L"
                    value={lab.depthLimit}
                    onChange={lab.setDepthLimit}
                    min={0}
                    max={Math.max(0, lab.graph.nodes.length - 1)}
                    hint={`Nodes at depth L are not expanded. If the goal is deeper you get a cutoff.`}
                  />
                )}
                {!info.usesDepthLimit && info.id === "iddfs" && (
                  <Callout tone="neutral" icon={<Icon.Layers width={16} height={16} />}>
                    IDDFS raises the limit itself (0, 1, 2, … up to {lab.graph.nodes.length - 1}); no depth limit is needed.
                  </Callout>
                )}
                {info.usesHeuristic && (
                  <Callout tone="rust" title="Heuristic h(n)" icon={<Icon.Bolt width={16} height={16} />}>
                    <p>{heuristicDescription(lab.graph)}</p>
                    {isGeo && lab.goal && (
                      <p className="mt-1 font-mono text-xs">
                        e.g. h({lab.labelOf(lab.start ?? "")}) = {lab.heuristicOf(lab.start ?? "")} {unit} to {lab.labelOf(lab.goal)}
                      </p>
                    )}
                  </Callout>
                )}
                <Button size="lg" className="w-full" onClick={execute}>
                  <Icon.Play width={16} height={16} /> Execute {info.short}
                </Button>
                <a href="#/graph" className={buttonClass("ghost", "sm", "w-full")}>
                  <Icon.Edit width={14} height={14} /> Change graph or heuristic
                </a>
              </div>
            </Card>

            {result && lab.start && lab.goal && (
              <Card title="Results" subtitle={`Measured just now on ${lab.graph.name}`}>
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Chip tone="emerald">{isGeo ? "START" : "From"} · {labelOf(lab.start)}</Chip>
                    <Icon.ArrowRight width={14} height={14} className="text-muted" />
                    <Chip tone="coral">{isGeo ? "GOAL" : "To"} · {labelOf(lab.goal)}</Chip>
                  </div>
                  {result.found ? (
                    <Callout tone="emerald" title="Route found" icon={<Icon.Check width={16} height={16} />}>
                      The destination was reached after expanding {formatInt(result.nodesVisited)} {noun}(s).
                    </Callout>
                  ) : (
                    <Callout
                      tone="coral"
                      title={result.status === "cutoff" ? "Cut off — no route within the depth limit" : "No route found"}
                      icon={<Icon.Alert width={16} height={16} />}
                    >
                      {result.reason}
                    </Callout>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <Kpi label={unit ? `Route distance (${unit})` : "Path cost"} value={result.found ? formatCost(result.pathCost) : "—"} sub={unit ? "total road distance" : "sum of edge weights"} />
                    <Kpi label={unit ? "Road links" : "Path length"} value={result.found ? formatInt(result.pathLength) : "—"} sub={unit ? `${result.pathLength + 1} ${noun}s on the route` : "number of edges"} />
                    <Kpi label={`${nounCap}s visited`} value={formatInt(result.nodesVisited)} sub="expansions" icon={<Icon.Eye width={14} height={14} />} />
                    <Kpi label="Peak frontier" value={formatInt(result.maxFrontierSize)} sub="largest queue / stack" />
                    <Kpi label="Exec. time" value={formatMicros(result.timeMicros)} sub={`avg of ${formatInt(result.timingRuns ?? 0)} runs`} icon={<Icon.Timer width={14} height={14} />} />
                    {result.iterations !== undefined ? (
                      <Kpi label="Iterations" value={formatInt(result.iterations)} sub="IDDFS depth limits tried" />
                    ) : (
                      <Kpi label="Steps recorded" value={formatInt(result.steps.length)} sub="for the animation" />
                    )}
                  </div>
                  <div>
                    <div className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">Final route</div>
                    <PathChips nodes={result.path} labelOf={labelOf} tone="brand" />
                    {result.found && (
                      <p className="tnum mt-2 text-xs text-muted">
                        Total distance {formatDistance(result.pathCost, unit)} · {result.pathLength + 1} {noun}s · {result.pathLength} road link(s)
                      </p>
                    )}
                  </div>
                  {result.visitedOrder.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">{nounCap}s explored, in order</div>
                      <div className="flex flex-wrap gap-1">
                        {result.visitedOrder.map((n, i) => (
                          <span key={`${n}-${i}`} className="inline-flex items-center gap-1 rounded-md border border-honey bg-honey-soft px-1.5 py-0.5 font-mono text-xs text-honey-2">
                            <span className="tnum opacity-70">{i + 1}</span>
                            {labelOf(n)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            <Card title="Complexity at a glance" padded={false}>
              <dl className="grid grid-cols-2 gap-px bg-line">
                {[
                  ["Time", info.timeComplexity],
                  ["Space", info.spaceComplexity],
                  ["Complete", info.complete],
                  ["Optimal", info.optimal],
                ].map(([k, v]) => (
                  <div key={k} className="bg-surface p-3">
                    <dt className="text-xs tracking-wide text-muted uppercase">{k}</dt>
                    <dd className="tnum mt-0.5 text-sm font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <div className="flex gap-2">
              {prev ? (
                <a href={`#/algo/${prev}`} className={buttonClass("ghost", "sm", "flex-1")}>
                  ← {ALGORITHMS[prev].short}
                </a>
              ) : (
                <span className="flex-1" />
              )}
              <a href="#/compare" className={buttonClass("secondary", "sm")}>
                <Icon.Chart width={14} height={14} /> Compare all 8
              </a>
              {next ? (
                <a href={`#/algo/${next}`} className={buttonClass("ghost", "sm", "flex-1 justify-end")}>
                  {ALGORITHMS[next].short} →
                </a>
              ) : (
                <span className="flex-1" />
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

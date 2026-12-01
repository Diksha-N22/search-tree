import { useState } from "react";
import { useLab } from "../lib/store";
import { SAMPLE_LIST } from "../lib/samples";
import { GraphCanvas } from "../components/GraphCanvas";
import { Badge, Button, Callout, Card, NumberField, Select, TextField, Toggle, buttonClass, type Tone } from "../components/ui";
import { Icon } from "../components/icons";
import { cn } from "../utils/cn";

type Mode = "select" | "addNode" | "addEdge" | "delete";

const MODES: { id: Mode; label: string; icon: keyof typeof Icon; hint: string }[] = [
  { id: "select", label: "Select / Move", icon: "Pointer", hint: "Drag nodes to reposition them (the straight-line heuristic updates live). Click a node or an edge to inspect it." },
  { id: "addNode", label: "Add node", icon: "Plus", hint: "Click anywhere on the canvas to place a node. It gets the next free letter as its label." },
  { id: "addEdge", label: "Add edge", icon: "Route", hint: "Click the first node, then a second node, to connect them. The weight defaults to the straight-line distance." },
  { id: "delete", label: "Delete", icon: "Trash", hint: "Click a node or an edge to remove it. Removing a node also removes its edges." },
];

export function GraphEditorPage() {
  const lab = useLab();
  const [mode, setMode] = useState<Mode>("select");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [edgeFrom, setEdgeFrom] = useState<string | null>(null);
  const [randomN, setRandomN] = useState(16);
  const [notice, setNotice] = useState<{ tone: Tone; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const flash = (tone: Tone, text: string) => {
    setNotice({ tone, text });
    window.setTimeout(() => setNotice(null), 2600);
  };
  const clearSelection = () => {
    setSelected(null);
    setSelectedEdge(null);
    setEdgeFrom(null);
  };
  const pick = (m: Mode) => {
    setMode(m);
    clearSelection();
  };

  const onBackground = (x: number, y: number) => {
    if (mode === "addNode") {
      const n = lab.addNode(x, y);
      if (n) {
        setSelected(n.id);
        setSelectedEdge(null);
        flash("emerald", `Added node ${n.label} — switch to "Add edge" to connect it.`);
      }
    } else if (mode !== "select") clearSelection();
  };

  const onNode = (id: string) => {
    setSelectedEdge(null);
    if (mode === "addEdge") {
      if (!edgeFrom) {
        setEdgeFrom(id);
        setSelected(id);
        return;
      }
      if (edgeFrom === id) {
        setEdgeFrom(null);
        return;
      }
      const ok = lab.addEdge(edgeFrom, id);
      flash(ok ? "emerald" : "coral", ok ? `Edge ${lab.labelOf(edgeFrom)} — ${lab.labelOf(id)} added.` : "That edge already exists (or would be a self-loop).");
      setEdgeFrom(null);
      setSelected(ok ? null : id);
      return;
    }
    if (mode === "delete") {
      lab.removeNode(id);
      clearSelection();
      flash("coral", `Removed node ${lab.labelOf(id)} and its edges.`);
      return;
    }
    setSelected(id);
  };

  const onEdge = (edgeId: string, from: string, to: string) => {
    if (mode === "delete") {
      lab.removeEdge(edgeId);
      setSelectedEdge(null);
      flash("coral", `Removed edge ${lab.labelOf(from)} — ${lab.labelOf(to)}.`);
      return;
    }
    setSelected(null);
    setSelectedEdge(edgeId);
  };

  const nodeOptions = lab.graph.nodes.map((n) => ({ value: n.id, label: n.label }));
  const selectedNode = selected ? lab.graph.nodes.find((n) => n.id === selected) : null;
  const selectedEdgeObj = selectedEdge ? lab.graph.edges.find((e) => e.id === selectedEdge) : null;
  const hint = MODES.find((m) => m.id === mode)?.hint ?? "";

  return (
    <div className="fade-in space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">Tools</p>
        <h1 className="mt-1 text-[32px] leading-tight sm:text-[38px]">Graph Editor</h1>
        <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-ink-2">
          Build your own graph or start from a sample. Add and remove nodes and edges, assign weights, pick the start and goal, and edit the heuristic values used by
          Greedy and A*. Everything you do here is saved and used by every algorithm page.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="min-w-0 space-y-3">
          <Card padded={false}>
            <div className="flex flex-wrap items-center gap-1 border-b border-line p-2">
              {MODES.map((m) => {
                const Ic = Icon[m.icon];
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => pick(m.id)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
                      active ? "bg-brand text-white shadow-sm" : "text-ink-2 hover:bg-paper-2",
                    )}
                  >
                    <Ic width={16} height={16} /> {m.label}
                  </button>
                );
              })}
              <span className="ml-auto text-xs text-muted">
                {lab.graph.nodes.length} nodes · {lab.graph.edges.length} edges
              </span>
            </div>
            <div className={cn("dot-grid", lab.graph.outline && "mx-auto max-w-[760px]")}>
              <GraphCanvas
                graph={lab.graph}
                start={lab.start}
                goal={lab.goal}
                selectedNode={selected}
                selectedEdge={selectedEdge}
                pendingEdgeFrom={edgeFrom}
                interactive
                showHeuristic={lab.graph.heuristicMode === "manual"}
                heuristicOf={lab.heuristicOf}
                onSelectNode={onNode}
                onClickEdge={(e) => onEdge(e.id, e.from, e.to)}
                onClickBackground={onBackground}
                onMoveNode={(id, x, y) => lab.updateNode(id, { x, y })}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-muted">
              <span className="flex items-center gap-2">
                <Icon.Info width={14} height={14} /> {hint}
                {edgeFrom && <Badge tone="honey">From {lab.labelOf(edgeFrom)} — now click the target node</Badge>}
              </span>
              {notice && <Badge tone={notice.tone}>{notice.text}</Badge>}
            </div>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <Callout tone="neutral" title="Heuristic h(n)" icon={<Icon.Bolt width={16} height={16} />}>
              {lab.graph.heuristicMode === "manual"
                ? "Manual mode: h values come from the table on the right. A* is only guaranteed optimal if no value overestimates the true remaining cost."
                : lab.graph.geo
                  ? "Geographic mode: h is the great-circle (as-the-crow-flies) distance between district headquarters in km, computed from real coordinates. Every road weight is at least that distance, so the heuristic is admissible for any goal district."
                  : "Distance mode: h is the straight-line distance from each node to the goal. Because sample weights are never below the straight-line distance, this heuristic is admissible."}
            </Callout>
            <Callout tone="neutral" title="Weights & direction" icon={<Icon.Layers width={16} height={16} />}>
              {lab.graph.weighted ? "Weighted graph: UCS and A* minimise total cost; BFS, IDDFS and bidirectional search minimise the number of edges." : "Unweighted graph: every edge costs 1, so path length and path cost are identical."}
              {lab.graph.directed ? " Edges are directed — the backward search in bidirectional search follows incoming edges." : " Edges are undirected."}
            </Callout>
          </div>
        </div>

        <aside className="space-y-4">
          <Card title="Sample graphs & generators">
            <div className="space-y-2">
              {SAMPLE_LIST.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    lab.loadSample(s.key);
                    clearSelection();
                    flash("emerald", `Loaded "${s.title}".`);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2 text-left transition-colors hover:border-brand",
                    lab.graph.name === SAMPLE_LIST.find((x) => x.key === s.key)?.title && "border-brand bg-brand-soft/50",
                  )}
                >
                  <span>
                    <span className="block text-sm font-medium text-ink">{s.title}</span>
                    <span className="block text-xs text-muted">{s.blurb}</span>
                  </span>
                  <Icon.ArrowRight width={16} height={16} className="shrink-0 text-muted" />
                </button>
              ))}
              <div className="flex gap-2 pt-1">
                <NumberField value={randomN} onChange={(v) => setRandomN(Number.isFinite(v) ? v : 10)} min={4} max={60} suffix="nodes" />
                <Button variant="secondary" className="shrink-0" onClick={() => { lab.randomize(randomN); clearSelection(); flash("emerald", "Generated a random connected graph."); }}>
                  <Icon.Shuffle width={16} height={16} /> Random
                </Button>
              </div>
              <div className="flex gap-2">
                {confirmClear ? (
                  <>
                    <Button variant="danger" className="flex-1" onClick={() => { lab.clear(); clearSelection(); setConfirmClear(false); flash("coral", "Graph cleared."); }}>
                      Confirm clear
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button variant="ghost" className="w-full" onClick={() => setConfirmClear(true)} disabled={lab.graph.nodes.length === 0}>
                    <Icon.Trash width={16} height={16} /> Clear graph
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card title="Graph properties">
            <div className="space-y-3">
              <TextField label="Name" value={lab.graph.name} onChange={lab.setName} placeholder="Untitled graph" />
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                <Toggle checked={lab.graph.weighted} onChange={lab.setWeighted} label="Weighted edges" hint="Off = every edge costs 1" />
                <Toggle checked={lab.graph.directed} onChange={lab.setDirected} label="Directed edges" hint="Edges can only be traversed forward" />
                <Toggle
                  checked={lab.graph.heuristicMode === "manual"}
                  onChange={(v) => lab.setHeuristicMode(v ? "manual" : "distance")}
                  label="Manual heuristic table"
                  hint={lab.graph.heuristicMode === "manual" ? "Edit h(n) in the node list below" : "Currently straight-line distance to the goal"}
                />
              </div>
            </div>
          </Card>

          <Card title="Search setup">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Select label="Start node" value={lab.start ?? ""} onChange={lab.setStart} options={nodeOptions} disabled={nodeOptions.length === 0} />
                <Select label="Goal node" value={lab.goal ?? ""} onChange={lab.setGoal} options={nodeOptions} disabled={nodeOptions.length === 0} />
              </div>
              <NumberField label="Depth limit for DLS" value={lab.depthLimit} onChange={lab.setDepthLimit} min={0} max={Math.max(0, lab.graph.nodes.length - 1)} hint="Shared by the algorithm pages and the comparison" />
            </div>
          </Card>

          <Card title={`Nodes (${lab.graph.nodes.length})`} subtitle={lab.graph.heuristicMode === "manual" ? "h(n) is editable" : "h(n) = straight-line distance to the goal"}>
            {lab.graph.nodes.length === 0 ? (
              <p className="text-sm text-muted">No nodes yet. Choose “Add node” and click on the canvas.</p>
            ) : (
              <ul className="max-h-[300px] divide-y divide-line overflow-y-auto">
                {lab.graph.nodes.map((n) => (
                  <li key={n.id} className={cn("flex items-center gap-2 py-1.5", selected === n.id && "rounded bg-brand-soft/50")}>
                    <button type="button" className="flex-1 cursor-pointer text-left" onClick={() => { setSelected(n.id); setSelectedEdge(null); }}>
                      <input
                        value={n.label}
                        onChange={(e) => lab.updateNode(n.id, { label: e.target.value })}
                        onClick={(e) => e.stopPropagation()}
                        className="h-7 w-full rounded border border-transparent bg-transparent px-1 text-sm font-medium text-ink hover:border-line-2 focus:border-brand focus:outline-none"
                        aria-label={`Label of node ${n.id}`}
                      />
                    </button>
                    {lab.graph.heuristicMode === "manual" ? (
                      <input
                        type="number"
                        value={lab.graph.heuristics[n.id] ?? 0}
                        onChange={(e) => lab.setHeuristic(n.id, e.target.value === "" ? 0 : Number(e.target.value))}
                        className="tnum h-7 w-16 rounded border border-line-2 bg-surface px-1 text-right font-mono text-xs focus:border-brand focus:outline-none"
                        aria-label={`Heuristic of node ${n.label}`}
                      />
                    ) : (
                      <span className="tnum w-16 text-right font-mono text-xs text-muted">h={lab.heuristicOf(n.id)}</span>
                    )}
                    <button type="button" onClick={() => { lab.removeNode(n.id); clearSelection(); }} className="cursor-pointer rounded p-1 text-muted hover:bg-coral-soft hover:text-coral-2" aria-label={`Remove node ${n.label}`}>
                      <Icon.Trash width={14} height={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title={`Edges (${lab.graph.edges.length})`} subtitle={lab.graph.weighted ? "Weights are editable" : "Unweighted — every edge costs 1"}>
            {lab.graph.edges.length === 0 ? (
              <p className="text-sm text-muted">No edges yet. Choose “Add edge” and click two nodes.</p>
            ) : (
              <ul className="max-h-[300px] divide-y divide-line overflow-y-auto">
                {lab.graph.edges.map((e) => (
                  <li key={e.id} className={cn("flex items-center gap-2 py-1.5", selectedEdge === e.id && "rounded bg-brand-soft/50")}>
                    <button type="button" className="flex-1 cursor-pointer text-left text-sm text-ink" onClick={() => { setSelectedEdge(e.id); setSelected(null); }}>
                      {lab.labelOf(e.from)} <span className="text-muted">{lab.graph.directed ? "→" : "—"}</span> {lab.labelOf(e.to)}
                    </button>
                    {lab.graph.weighted ? (
                      <input
                        type="number"
                        value={e.weight}
                        min={1}
                        onChange={(ev) => lab.updateEdge(e.id, { weight: ev.target.value === "" ? 1 : Number(ev.target.value) })}
                        className="tnum h-7 w-16 rounded border border-line-2 bg-surface px-1 text-right font-mono text-xs focus:border-brand focus:outline-none"
                        aria-label={`Weight of edge ${lab.labelOf(e.from)} ${lab.labelOf(e.to)}`}
                      />
                    ) : (
                      <span className="tnum w-16 text-right font-mono text-xs text-muted">1</span>
                    )}
                    <button type="button" onClick={() => { lab.removeEdge(e.id); setSelectedEdge(null); }} className="cursor-pointer rounded p-1 text-muted hover:bg-coral-soft hover:text-coral-2" aria-label="Remove edge">
                      <Icon.Trash width={14} height={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {selectedNode && (
            <Card title={`Selected node ${selectedNode.label}`}>
              <p className="text-xs text-muted">
                Position ({Math.round(selectedNode.x)}, {Math.round(selectedNode.y)}) · h = {lab.heuristicOf(selectedNode.id)}
                {selectedNode.id === lab.start ? " · START" : ""} {selectedNode.id === lab.goal ? " · GOAL" : ""}
              </p>
              <div className="mt-2 flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => lab.setStart(selectedNode.id)}>
                  <Icon.Flag width={14} height={14} /> Set as start
                </Button>
                <Button variant="secondary" size="sm" onClick={() => lab.setGoal(selectedNode.id)}>
                  <Icon.Flag width={14} height={14} /> Set as goal
                </Button>
                <a href="#/compare" className={buttonClass("primary", "sm")}>
                  Compare
                </a>
              </div>
            </Card>
          )}
          {selectedEdgeObj && !selectedNode && (
            <Card title={`Selected edge ${lab.labelOf(selectedEdgeObj.from)} — ${lab.labelOf(selectedEdgeObj.to)}`}>
              <p className="text-xs text-muted">
                Weight {lab.graph.weighted ? selectedEdgeObj.weight : "1 (unweighted)"} · length {Math.round(Math.hypot(
                  lab.graph.nodes.find((n) => n.id === selectedEdgeObj.from)!.x - lab.graph.nodes.find((n) => n.id === selectedEdgeObj.to)!.x,
                  lab.graph.nodes.find((n) => n.id === selectedEdgeObj.from)!.y - lab.graph.nodes.find((n) => n.id === selectedEdgeObj.to)!.y,
                ))} px
              </p>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

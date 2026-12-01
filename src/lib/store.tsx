import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Graph, GraphEdge, GraphNode, HeuristicMode, NodeId } from "./types";
import { emptyGraph, nextLabel, SAMPLES, createRandomGraph, type SampleKey } from "./samples";
import { heuristicValue } from "./algorithms";

const STORAGE_KEY = "searchlab.v2";

interface Saved {
  graph: Graph;
  start: NodeId | null;
  goal: NodeId | null;
  depthLimit: number;
}

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Saved;
    if (!s || !s.graph || !Array.isArray(s.graph.nodes) || !Array.isArray(s.graph.edges)) return null;
    return s;
  } catch {
    return null;
  }
}

export function defaultEndpoints(g: Graph): { start: NodeId | null; goal: NodeId | null } {
  const ids = g.nodes.map((n) => n.id);
  const start = g.defaultStart && ids.includes(g.defaultStart) ? g.defaultStart : (ids[0] ?? null);
  const goal = g.defaultGoal && ids.includes(g.defaultGoal) ? g.defaultGoal : (ids[ids.length - 1] ?? null);
  return { start, goal };
}

interface LabContextValue {
  graph: Graph;
  start: NodeId | null;
  goal: NodeId | null;
  depthLimit: number;
  labelOf: (id: NodeId) => string;
  heuristicOf: (id: NodeId) => number;
  setName: (name: string) => void;
  setDescription: (d: string) => void;
  setStart: (id: NodeId) => void;
  setGoal: (id: NodeId) => void;
  setDepthLimit: (n: number) => void;
  setDirected: (v: boolean) => void;
  setWeighted: (v: boolean) => void;
  setHeuristicMode: (m: HeuristicMode) => void;
  setHeuristic: (id: NodeId, v: number) => void;
  addNode: (x: number, y: number) => GraphNode | null;
  updateNode: (id: NodeId, patch: Partial<Pick<GraphNode, "label" | "x" | "y">>) => void;
  removeNode: (id: NodeId) => void;
  addEdge: (from: NodeId, to: NodeId, weight?: number) => boolean;
  updateEdge: (id: string, patch: Partial<Pick<GraphEdge, "weight">>) => void;
  removeEdge: (id: string) => void;
  loadSample: (key: SampleKey) => void;
  randomize: (n: number) => void;
  clear: () => void;
}

const LabContext = createContext<LabContextValue | null>(null);

export function LabProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(() => loadSaved());
  const [graph, setGraph] = useState<Graph>(() => saved?.graph ?? SAMPLES.karnataka);
  const [start, setStart] = useState<NodeId | null>(() => saved?.start ?? null);
  const [goal, setGoal] = useState<NodeId | null>(() => saved?.goal ?? null);
  const [depthLimit, setDepthLimitState] = useState<number>(() => saved?.depthLimit ?? 3);

  // Keep endpoints valid whenever the graph changes.
  useEffect(() => {
    const ok = (id: NodeId | null) => !!id && graph.nodes.some((n) => n.id === id);
    if (!ok(start) || !ok(goal)) {
      const d = defaultEndpoints(graph);
      setStart(d.start);
      setGoal(d.goal);
    }
  }, [graph, start, goal]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ graph, start, goal, depthLimit }));
    } catch {
      /* storage unavailable — ignore */
    }
  }, [graph, start, goal, depthLimit]);

  const labelOf = useCallback((id: NodeId) => graph.nodes.find((n) => n.id === id)?.label ?? id, [graph]);
  const heuristicOf = useCallback((id: NodeId) => heuristicValue(graph, goal, id), [graph, goal]);

  const setName = useCallback((name: string) => setGraph((g) => ({ ...g, name })), []);
  const setDescription = useCallback((description: string) => setGraph((g) => ({ ...g, description })), []);
  const setDirected = useCallback((directed: boolean) => setGraph((g) => ({ ...g, directed })), []);
  const setWeighted = useCallback((weighted: boolean) => setGraph((g) => ({ ...g, weighted })), []);
  const updateDepthLimit = useCallback(
    (n: number) => setDepthLimitState(Number.isFinite(n) ? Math.max(0, Math.min(200, Math.floor(n))) : 0),
    [],
  );

  const setHeuristicMode = useCallback(
    (mode: HeuristicMode) =>
      setGraph((g) => {
        if (mode === "manual" && g.heuristicMode !== "manual") {
          // Seed the table with current distance values so the user can tweak from a sane baseline.
          const heuristics: Record<NodeId, number> = {};
          for (const n of g.nodes) heuristics[n.id] = heuristicValue({ ...g, heuristicMode: "distance" }, goal, n.id);
          return { ...g, heuristicMode: "manual", heuristics };
        }
        return { ...g, heuristicMode: mode };
      }),
    [goal],
  );

  const setHeuristic = useCallback(
    (id: NodeId, v: number) =>
      setGraph((g) => ({ ...g, heuristics: { ...g.heuristics, [id]: Number.isFinite(v) ? v : 0 } })),
    [],
  );

  const addNode = useCallback(
    (x: number, y: number): GraphNode | null => {
      let counter = 0;
      while (graph.nodes.some((n) => n.id === `n${counter}`)) counter++;
      const node: GraphNode = { id: `n${counter}`, label: nextLabel(graph), x: Math.round(x), y: Math.round(y) };
      setGraph({ ...graph, nodes: [...graph.nodes, node] });
      if (graph.nodes.length === 0) setStart(node.id);
      if (graph.nodes.length === 1) setGoal(node.id);
      return node;
    },
    [graph],
  );

  const updateNode = useCallback(
    (id: NodeId, patch: Partial<Pick<GraphNode, "label" | "x" | "y">>) =>
      setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
    [],
  );

  const removeNode = useCallback(
    (id: NodeId) => {
      const g = graph;
      const nodes = g.nodes.filter((n) => n.id !== id);
      const edges = g.edges.filter((e) => e.from !== id && e.to !== id);
      const heuristics = { ...g.heuristics };
      delete heuristics[id];
      setGraph({ ...g, nodes, edges, heuristics });
    },
    [graph],
  );

  const addEdge = useCallback(
    (from: NodeId, to: NodeId, weight?: number): boolean => {
      const g = graph;
      if (from === to) return false;
      if (!g.nodes.some((n) => n.id === from) || !g.nodes.some((n) => n.id === to)) return false;
      const dup = g.edges.some(
        (e) =>
          (e.from === from && e.to === to) ||
          (!g.directed && e.from === to && e.to === from) ||
          (g.directed && e.from === to && e.to === from),
      );
      if (dup) return false;
      const a = g.nodes.find((n) => n.id === from)!;
      const b = g.nodes.find((n) => n.id === to)!;
      const px = Math.hypot(a.x - b.x, a.y - b.y);
      // On geographic maps canvas pixels map to kilometres (pxPerKm), so new edges default to km too.
      const w = weight ?? (g.weighted ? Math.max(1, Math.round(g.pxPerKm ? px / g.pxPerKm : px)) : 1);
      const edge: GraphEdge = { id: `${from}|${to}`, from, to, weight: Math.max(1, Math.round(w) || 1) };
      setGraph({ ...g, edges: [...g.edges, edge] });
      return true;
    },
    [graph],
  );

  const updateEdge = useCallback(
    (id: string, patch: Partial<Pick<GraphEdge, "weight">>) =>
      setGraph((g) => ({
        ...g,
        edges: g.edges.map((e) => (e.id === id ? { ...e, ...patch, weight: Math.max(1, Math.round(patch.weight ?? e.weight) || 1) } : e)),
      })),
    [],
  );

  const removeEdge = useCallback((id: string) => setGraph((g) => ({ ...g, edges: g.edges.filter((e) => e.id !== id) })), []);

  const loadSample = useCallback((key: SampleKey) => {
    const g = SAMPLES[key];
    setGraph(g);
    const d = defaultEndpoints(g);
    setStart(d.start);
    setGoal(d.goal);
  }, []);

  const randomize = useCallback((n: number) => {
    const g = createRandomGraph(n);
    setGraph(g);
    const d = defaultEndpoints(g);
    setStart(d.start);
    setGoal(d.goal);
  }, []);

  const clear = useCallback(() => {
    setGraph(emptyGraph());
    setStart(null);
    setGoal(null);
  }, []);

  const value = useMemo<LabContextValue>(
    () => ({
      graph,
      start,
      goal,
      depthLimit,
      labelOf,
      heuristicOf,
      setName,
      setDescription,
      setStart,
      setGoal,
      setDepthLimit: updateDepthLimit,
      setDirected,
      setWeighted,
      setHeuristicMode,
      setHeuristic,
      addNode,
      updateNode,
      removeNode,
      addEdge,
      updateEdge,
      removeEdge,
      loadSample,
      randomize,
      clear,
    }),
    [
      graph, start, goal, depthLimit, labelOf, heuristicOf, setName, setDescription, updateDepthLimit, setDirected,
      setWeighted, setHeuristicMode, setHeuristic, addNode, updateNode, removeNode, addEdge, updateEdge, removeEdge,
      loadSample, randomize, clear,
    ],
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) throw new Error("useLab must be used inside <LabProvider>");
  return ctx;
}

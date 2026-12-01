import type { Graph, GraphEdge, GraphNode, HeuristicMode, NodeId } from "./types";
import { KARNATAKA_GRAPH } from "./karnataka";

export interface GraphSpec {
  name: string;
  description: string;
  directed?: boolean;
  weighted?: boolean;
  heuristicMode?: HeuristicMode;
  nodes: { id: string; label: string; x: number; y: number }[];
  /** [from, to, weight?] — weight defaults to the straight-line distance (rounded up). */
  edges: [string, string, number?][];
  heuristics?: Record<NodeId, number>;
  defaultStart?: NodeId;
  defaultGoal?: NodeId;
  sampleKey?: string;
}

export function buildGraph(spec: GraphSpec): Graph {
  const nodes: GraphNode[] = spec.nodes.map((n) => ({ ...n }));
  const pos = new Map(nodes.map((n) => [n.id, n]));
  const edges: GraphEdge[] = spec.edges.map(([from, to, w]) => {
    const a = pos.get(from)!;
    const b = pos.get(to)!;
    const d = Math.round(Math.hypot(a.x - b.x, a.y - b.y));
    return { id: `${from}|${to}`, from, to, weight: w ?? Math.max(1, d) };
  });
  return {
    name: spec.name,
    description: spec.description,
    directed: !!spec.directed,
    weighted: spec.weighted ?? true,
    heuristicMode: spec.heuristicMode ?? "distance",
    nodes,
    edges,
    heuristics: spec.heuristics ?? {},
    defaultStart: spec.defaultStart,
    defaultGoal: spec.defaultGoal,
    sampleKey: spec.sampleKey,
  };
}

export function emptyGraph(): Graph {
  return {
    name: "Untitled graph",
    description: "",
    directed: false,
    weighted: true,
    heuristicMode: "distance",
    nodes: [],
    edges: [],
    heuristics: {},
  };
}

/* ------------------------------------------------------------------ */
/* Sample 2: "Greedy Trap" — a tiny weighted graph where the cheapest  */
/* route is not the one that looks closest to the goal.                */
/* ------------------------------------------------------------------ */

const TRAP_NODES = [
  { id: "S", label: "S", x: 120, y: 300 },
  { id: "A", label: "A", x: 300, y: 200 },
  { id: "B", label: "B", x: 300, y: 400 },
  { id: "C", label: "C", x: 560, y: 400 },
  { id: "D", label: "D", x: 620, y: 220 },
  { id: "G", label: "G", x: 900, y: 240 },
];
const TRAP_EDGES: [string, string, number][] = [
  ["S", "A", 300],
  ["S", "B", 210],
  ["A", "B", 200],
  ["A", "D", 330],
  ["B", "C", 270],
  ["C", "G", 390],
  ["D", "G", 900],
];

/* ------------------------------------------------------------------ */
/* Sample 3: Grid maze — unweighted, 34 cells, two walls with gaps     */
/* ------------------------------------------------------------------ */

function buildMaze(): Graph {
  const COLS = 8;
  const ROWS = 5;
  const walls = new Set(["2,1", "2,2", "2,3", "5,2", "5,3", "5,4"]);
  const nodes: GraphNode[] = [];
  const at = new Map<string, NodeId>();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (walls.has(`${c},${r}`)) continue;
      const id = `${String.fromCharCode(65 + r)}${c + 1}`;
      at.set(`${c},${r}`, id);
      nodes.push({ id, label: id, x: 70 + c * 122, y: 95 + r * 108 });
    }
  }
  const edges: GraphEdge[] = [];
  const link = (a: string, b: string) => {
    const id = `${a}|${b}`;
    if (!edges.some((e) => e.id === id)) edges.push({ id, from: a, to: b, weight: 1 });
  };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = at.get(`${c},${r}`);
      if (!a) continue;
      const right = at.get(`${c + 1},${r}`);
      const down = at.get(`${c},${r + 1}`);
      if (right) link(a, right);
      if (down) link(a, down);
    }
  }
  return {
    name: "Grid maze (8×5)",
    description: "An unweighted grid with two walls. Every edge costs 1, so path length and path cost coincide.",
    directed: false,
    weighted: false,
    heuristicMode: "distance",
    nodes,
    edges,
    heuristics: {},
    defaultStart: "A1",
    defaultGoal: "E8",
    sampleKey: "maze",
  };
}

export type SampleKey = "karnataka" | "trap" | "maze";

export const SAMPLES: Record<SampleKey, Graph> = {
  karnataka: KARNATAKA_GRAPH,
  trap: buildGraph({
    name: "Greedy Trap",
    description:
      "A tiny weighted graph. The route that looks closest to G (S→A→D→G) costs 1530; the cheapest route (S→B→C→G) costs 870. Greedy takes the bait, UCS and A* do not.",
    heuristicMode: "distance",
    nodes: TRAP_NODES,
    edges: TRAP_EDGES,
    defaultStart: "S",
    defaultGoal: "G",
    sampleKey: "trap",
  }),
  maze: buildMaze(),
};

export const SAMPLE_LIST: { key: SampleKey; title: string; blurb: string }[] = [
  { key: "karnataka", title: "Karnataka districts", blurb: "31 districts · 54 road links · distances in km · geographic heuristic" },
  { key: "trap", title: "Greedy Trap", blurb: "6 nodes · 7 weighted edges · heuristic demo" },
  { key: "maze", title: "Grid maze", blurb: "34 nodes · unweighted · 8×5 grid" },
];

/* ------------------------------------------------------------------ */
/* Random graph generator                                              */
/* ------------------------------------------------------------------ */

export function labelForIndex(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

export function nextLabel(graph: Graph): string {
  const used = new Set(graph.nodes.map((n) => n.label));
  for (let i = 0; i < 1000; i++) {
    const l = labelForIndex(i);
    if (!used.has(l)) return l;
  }
  return `N${graph.nodes.length + 1}`;
}

export function createRandomGraph(count: number): Graph {
  const n = Math.max(4, Math.min(60, Math.floor(count)));
  const nodes: GraphNode[] = [];
  let attempts = 0;
  while (nodes.length < n && attempts < n * 60) {
    attempts++;
    const x = 80 + Math.random() * 840;
    const y = 80 + Math.random() * 460;
    if (nodes.some((p) => Math.hypot(p.x - x, p.y - y) < 68)) continue;
    nodes.push({ id: `n${nodes.length + 1}`, label: labelForIndex(nodes.length), x: Math.round(x), y: Math.round(y) });
  }
  const dist = (a: number, b: number) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
  const edges: GraphEdge[] = [];
  const has = (a: string, b: string) =>
    edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  const add = (a: number, b: number) => {
    if (a === b || has(nodes[a].id, nodes[b].id)) return;
    // Round weights UP to a multiple of 10 so they are never below the straight-line distance
    // → the distance heuristic stays admissible and A* is guaranteed to be optimal.
    edges.push({ id: `${nodes[a].id}|${nodes[b].id}`, from: nodes[a].id, to: nodes[b].id, weight: Math.ceil(dist(a, b) / 10) * 10 });
  };
  for (let i = 1; i < nodes.length; i++) {
    let best = 0;
    for (let j = 1; j < i; j++) if (dist(i, j) < dist(i, best)) best = j;
    add(i, best); // nearest-neighbour chain guarantees connectivity
  }
  for (let i = 0; i < nodes.length; i++) {
    const near = nodes
      .map((_, j) => ({ j, d: dist(i, j) }))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);
    for (const o of near) add(i, o.j);
  }
  return {
    name: `Random graph (${nodes.length} nodes)`,
    description: "Randomly generated connected graph. Weights are straight-line distances rounded up to a multiple of 10.",
    directed: false,
    weighted: true,
    heuristicMode: "distance",
    nodes,
    edges,
    heuristics: {},
    defaultStart: nodes[0]?.id,
    defaultGoal: nodes[nodes.length - 1]?.id,
  };
}

/* ------------------------------------------------------------------ */
/* Tiny example used in the "Learn" section                            */
/* ------------------------------------------------------------------ */

export const TINY_EXAMPLE: Graph = buildGraph({
  name: "Tiny example",
  description: "Six nodes, unit costs, manual heuristic.",
  heuristicMode: "manual",
  nodes: [
    { id: "S", label: "S", x: 80, y: 190 },
    { id: "A", label: "A", x: 250, y: 90 },
    { id: "B", label: "B", x: 250, y: 290 },
    { id: "C", label: "C", x: 430, y: 90 },
    { id: "D", label: "D", x: 430, y: 290 },
    { id: "G", label: "G", x: 600, y: 190 },
  ],
  edges: [
    ["S", "A", 2],
    ["S", "B", 1],
    ["A", "B", 1],
    ["A", "C", 3],
    ["B", "D", 2],
    ["C", "G", 2],
    ["D", "G", 5],
  ],
  heuristics: { S: 5, A: 4, B: 3, C: 2, D: 2, G: 0 },
  defaultStart: "S",
  defaultGoal: "G",
});

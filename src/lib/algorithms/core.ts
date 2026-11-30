import type {
  AlgorithmId,
  Category,
  Graph,
  GraphEdge,
  NodeId,
  Problem,
  SearchResult,
  SearchStatus,
  Step,
} from "../types";

export const ALGORITHM_IDS: AlgorithmId[] = [
  "bfs",
  "dfs",
  "ucs",
  "dls",
  "iddfs",
  "bidirectional",
  "greedy",
  "astar",
];

export const UNINFORMED_IDS: AlgorithmId[] = ["bfs", "dfs", "ucs", "dls", "iddfs", "bidirectional"];
export const INFORMED_IDS: AlgorithmId[] = ["greedy", "astar"];

export function categoryOf(id: AlgorithmId): Category {
  return INFORMED_IDS.includes(id) ? "informed" : "uninformed";
}

export interface Arc {
  to: NodeId;
  weight: number;
}
export type Adjacency = Map<NodeId, Arc[]>;

/** Build an adjacency map. `reverse = true` yields predecessor arcs (used by backward search). */
export function buildAdjacency(graph: Graph, reverse = false): Adjacency {
  const adj: Adjacency = new Map();
  for (const n of graph.nodes) adj.set(n.id, []);
  for (const e of graph.edges) {
    const w = graph.weighted ? e.weight : 1;
    const a = reverse ? e.to : e.from;
    const b = reverse ? e.from : e.to;
    adj.get(a)?.push({ to: b, weight: w });
    if (!graph.directed) adj.get(b)?.push({ to: a, weight: w });
  }
  return adj;
}

export function findEdge(graph: Graph, a: NodeId, b: NodeId): GraphEdge | undefined {
  return graph.edges.find(
    (e) => (e.from === a && e.to === b) || (!graph.directed && e.from === b && e.to === a),
  );
}

export function edgeWeight(graph: Graph, a: NodeId, b: NodeId): number | null {
  const e = findEdge(graph, a, b);
  if (!e) return null;
  return graph.weighted ? e.weight : 1;
}

/** Sum of edge weights along a path. Returns NaN if the path is not actually connected. */
export function computePathCost(graph: Graph, path: NodeId[]): number {
  let cost = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const w = edgeWeight(graph, path[i], path[i + 1]);
    if (w === null) return NaN;
    cost += w;
  }
  return cost;
}

export function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return "∞";
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** Collects animation steps. When `recordSteps` is false, pushing is a no-op (used for timing runs). */
export class Trace {
  steps: Step[] = [];
  private readonly pattern: RegExp | null = null;

  constructor(private readonly problem: Problem) {
    // Node ids appear inside messages; map them to human-readable names (e.g. "uttara_kannada" → "Uttara Kannada").
    const nameOf = problem.nameOf;
    if (nameOf) {
      const ids = problem.graph.nodes
        .map((n) => n.id)
        .filter((id) => nameOf(id) !== id)
        .map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      this.pattern = ids.length ? new RegExp(`\\b(${ids.join("|")})\\b`, "g") : null;
    }
  }

  push(partial: Partial<Step> & Pick<Step, "action" | "message">): void {
    if (!this.problem.recordSteps) return;
    const message =
      this.pattern && this.problem.nameOf ? partial.message.replace(this.pattern, (m) => this.problem.nameOf!(m)) : partial.message;
    this.steps.push({
      current: null,
      visited: [],
      visitedSecondary: [],
      frontier: [],
      nodeLabels: {},
      path: null,
      ...partial,
      message,
    });
  }
}

interface HeapEntry<T> {
  key: number;
  seq: number;
  item: T;
}

/** Binary min-heap priority queue with FIFO tie-breaking. */
export class MinHeap<T> {
  private heap: HeapEntry<T>[] = [];
  private counter = 0;
  get size(): number {
    return this.heap.length;
  }
  push(key: number, item: T): void {
    this.heap.push({ key, seq: this.counter++, item });
    this.up(this.heap.length - 1);
  }
  pop(): { key: number; item: T } | undefined {
    const h = this.heap;
    if (!h.length) return undefined;
    const top = h[0];
    const last = h.pop()!;
    if (h.length) {
      h[0] = last;
      this.down(0);
    }
    return top;
  }
  nodes(): T[] {
    return this.heap.map((e) => e.item);
  }
  private less(a: HeapEntry<T>, b: HeapEntry<T>): boolean {
    return a.key < b.key || (a.key === b.key && a.seq < b.seq);
  }
  private up(i: number): void {
    const h = this.heap;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(h[i], h[parent])) break;
      [h[parent], h[i]] = [h[i], h[parent]];
      i = parent;
    }
  }
  private down(i: number): void {
    const h = this.heap;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < h.length && this.less(h[l], h[m])) m = l;
      if (r < h.length && this.less(h[r], h[m])) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
}

export function reconstructPath(parent: Map<NodeId, NodeId>, node: NodeId): NodeId[] {
  const path: NodeId[] = [node];
  let cur = node;
  while (parent.has(cur)) {
    const p = parent.get(cur)!;
    path.unshift(p);
    cur = p;
  }
  return path;
}

export interface FinishOptions {
  found: boolean;
  status: SearchStatus;
  path: NodeId[];
  nodesVisited: number;
  visitedOrder: NodeId[];
  maxFrontierSize: number;
  reason?: string;
  iterations?: number;
}

export function finish(algorithm: AlgorithmId, problem: Problem, trace: Trace, o: FinishOptions): SearchResult {
  return {
    algorithm,
    found: o.found,
    status: o.status,
    reason: o.reason,
    path: o.path,
    pathCost: o.found ? computePathCost(problem.graph, o.path) : 0,
    pathLength: Math.max(0, o.path.length - 1),
    nodesVisited: o.nodesVisited,
    visitedOrder: o.visitedOrder,
    maxFrontierSize: o.maxFrontierSize,
    steps: trace.steps,
    iterations: o.iterations,
  };
}

/** Shared handler for the degenerate case start === goal. */
export function trivial(algorithm: AlgorithmId, p: Problem, trace: Trace): SearchResult {
  const path = [p.start];
  trace.push({
    action: "start",
    current: p.start,
    visited: [p.start],
    path,
    message: `Begin at ${p.start} — it is already the goal.`,
  });
  trace.push({
    action: "goal",
    current: p.start,
    visited: [p.start],
    path,
    message: "Goal reached with zero cost.",
  });
  return finish(algorithm, p, trace, {
    found: true,
    status: "found",
    path,
    nodesVisited: 0,
    visitedOrder: [],
    maxFrontierSize: 0,
  });
}

/** Unique nodes of a list, preserving order. */
export function unique<T>(list: Iterable<T>): T[] {
  const seen = new Set<T>();
  const out: T[] = [];
  for (const x of list) {
    if (!seen.has(x)) {
      seen.add(x);
      out.push(x);
    }
  }
  return out;
}

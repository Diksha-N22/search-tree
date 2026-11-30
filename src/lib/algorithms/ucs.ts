import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, computePathCost, finish, fmtNum, MinHeap, reconstructPath, Trace, trivial } from "./core";

/**
 * Uniform-Cost Search (UCS) — Dijkstra's algorithm with a goal test.
 * Expands the node with the lowest path cost g(n). Optimal for weighted graphs.
 */
export function ucs(p: Problem): SearchResult {
  const { start, goal } = p;
  const adj = buildAdjacency(p.graph);
  const trace = new Trace(p);
  if (start === goal) return trivial("ucs", p, trace);

  const open = new MinHeap<NodeId>();
  open.push(0, start);
  const g = new Map<NodeId, number>([[start, 0]]);
  const closed = new Set<NodeId>();
  const visitedOrder: NodeId[] = [];
  const parent = new Map<NodeId, NodeId>();
  let maxFrontier = 1;

  const labels = (): Record<string, string> => {
    const r: Record<string, string> = {};
    for (const [n, v] of g) r[n] = `g=${fmtNum(v)}`;
    return r;
  };

  trace.push({
    action: "start",
    current: start,
    frontier: [start],
    nodeLabels: { [start]: "g=0" },
    message: `Begin at ${start} · priority queue ordered by g · g(${start}) = 0`,
  });

  while (open.size) {
    const node = open.pop()!.item;
    if (closed.has(node)) continue; // stale entry
    const gNode = g.get(node)!;
    closed.add(node);
    visitedOrder.push(node);

    if (node === goal) {
      const path = reconstructPath(parent, node);
      trace.push({
        action: "goal",
        current: node,
        visited: [...closed],
        frontier: [],
        nodeLabels: labels(),
        path,
        message: `Pop ${node} (g = ${fmtNum(gNode)}) — goal reached with cost ${fmtNum(gNode)}.`,
      });
      return finish("ucs", p, trace, {
        found: true,
        status: "found",
        path,
        nodesVisited: visitedOrder.length,
        visitedOrder,
        maxFrontierSize: maxFrontier,
      });
    }

    const relaxed: string[] = [];
    for (const { to, weight } of adj.get(node) ?? []) {
      const ng = gNode + weight;
      if (!closed.has(to) && (!g.has(to) || ng < g.get(to)!)) {
        const improved = g.has(to);
        g.set(to, ng);
        parent.set(to, node);
        open.push(ng, to);
        relaxed.push(improved ? `${to} → g=${fmtNum(ng)}` : `${to}(g=${fmtNum(ng)})`);
      }
    }
    const frontier = [...g.keys()].filter((n) => !closed.has(n));
    maxFrontier = Math.max(maxFrontier, frontier.length);
    trace.push({
      action: "expand",
      current: node,
      visited: [...closed],
      frontier,
      nodeLabels: labels(),
      message: relaxed.length
        ? `Expand ${node} (g = ${fmtNum(gNode)}) · relax ${relaxed.join(", ")}`
        : `Expand ${node} (g = ${fmtNum(gNode)}) · no cheaper routes found`,
    });
  }

  trace.push({
    action: "fail",
    current: null,
    visited: [...closed],
    nodeLabels: labels(),
    message: `Priority queue is empty — ${goal} is unreachable from ${start}.`,
  });
  return finish("ucs", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: visitedOrder.length,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${goal} is not reachable from ${start}.`,
  });
}

/** Re-exported for the UI so it can display the cost of a path. */
export { computePathCost };

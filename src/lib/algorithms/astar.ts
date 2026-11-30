import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, computePathCost, finish, fmtNum, MinHeap, reconstructPath, Trace, trivial } from "./core";

/**
 * A* Search
 * Expands the node with the lowest estimated total cost f(n) = g(n) + h(n).
 * Optimal when h is admissible (never overestimates) — UCS with h = 0.
 */
export function astar(p: Problem): SearchResult {
  const { start, goal, heuristic } = p;
  const adj = buildAdjacency(p.graph);
  const trace = new Trace(p);
  if (start === goal) return trivial("astar", p, trace);

  const open = new MinHeap<NodeId>();
  const g = new Map<NodeId, number>([[start, 0]]);
  const f = new Map<NodeId, number>();
  const h = new Map<NodeId, number>();
  const h0 = heuristic(start);
  h.set(start, h0);
  f.set(start, h0);
  open.push(h0, start);
  const closed = new Set<NodeId>();
  const visitedOrder: NodeId[] = [];
  const parent = new Map<NodeId, NodeId>();
  let maxFrontier = 1;

  // Frontier nodes show f = g + h, expanded nodes show their final g.
  const labels = (): Record<string, string> => {
    const r: Record<string, string> = {};
    for (const [n, gv] of g) {
      r[n] = closed.has(n) ? `g=${fmtNum(gv)}` : `f=${fmtNum(f.get(n) ?? gv)}`;
    }
    return r;
  };

  trace.push({
    action: "start",
    current: start,
    frontier: [start],
    nodeLabels: { [start]: `f=${fmtNum(h0)}` },
    message: `Begin at ${start} · f = g + h = 0 + ${fmtNum(h0)} = ${fmtNum(h0)}`,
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
        frontier: [...g.keys()].filter((n) => !closed.has(n)),
        nodeLabels: labels(),
        path,
        message: `Pop ${node} (g = ${fmtNum(gNode)}) — goal reached with optimal cost ${fmtNum(computePathCost(p.graph, path))}.`,
      });
      return finish("astar", p, trace, {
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
        const hv = heuristic(to);
        const nf = ng + hv;
        g.set(to, ng);
        h.set(to, hv);
        f.set(to, nf);
        parent.set(to, node);
        open.push(nf, to);
        relaxed.push(`${to}(f=${fmtNum(nf)})`);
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
        ? `Expand ${node} (g = ${fmtNum(gNode)}) · update ${relaxed.join(", ")}`
        : `Expand ${node} (g = ${fmtNum(gNode)}) · no better routes`,
    });
  }

  trace.push({
    action: "fail",
    current: null,
    visited: [...closed],
    nodeLabels: labels(),
    message: `Priority queue is empty — ${goal} is unreachable from ${start}.`,
  });
  return finish("astar", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: visitedOrder.length,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${goal} is not reachable from ${start}.`,
  });
}

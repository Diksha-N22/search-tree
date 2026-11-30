import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, computePathCost, finish, fmtNum, MinHeap, reconstructPath, Trace, trivial } from "./core";

/**
 * Greedy Best-First Search
 * Expands the node that looks closest to the goal according to the heuristic h(n).
 * Fast in practice but neither optimal nor guaranteed to find the cheapest path.
 */
export function greedy(p: Problem): SearchResult {
  const { start, goal, heuristic } = p;
  const adj = buildAdjacency(p.graph);
  const trace = new Trace(p);
  if (start === goal) return trivial("greedy", p, trace);

  const open = new MinHeap<NodeId>();
  const h = new Map<NodeId, number>([[start, heuristic(start)]]);
  open.push(h.get(start)!, start);
  const inOpen = new Set<NodeId>([start]);
  const visited = new Set<NodeId>();
  const visitedOrder: NodeId[] = [];
  const parent = new Map<NodeId, NodeId>();
  let maxFrontier = 1;

  const labels = (): Record<string, string> => {
    const r: Record<string, string> = {};
    for (const [n, v] of h) r[n] = `h=${fmtNum(v)}`;
    return r;
  };

  trace.push({
    action: "start",
    current: start,
    frontier: [start],
    nodeLabels: labels(),
    message: `Begin at ${start} · priority queue ordered by h · h(${start}) = ${fmtNum(h.get(start)!)}`,
  });

  while (open.size) {
    const node = open.pop()!.item;
    if (visited.has(node)) continue;
    visited.add(node);
    visitedOrder.push(node);

    if (node === goal) {
      const path = reconstructPath(parent, node);
      trace.push({
        action: "goal",
        current: node,
        visited: [...visited],
        frontier: [...inOpen].filter((n) => !visited.has(n)),
        nodeLabels: labels(),
        path,
        message: `Pop ${node} — goal reached. Path cost ${fmtNum(computePathCost(p.graph, path))} (not guaranteed to be the cheapest).`,
      });
      return finish("greedy", p, trace, {
        found: true,
        status: "found",
        path,
        nodesVisited: visitedOrder.length,
        visitedOrder,
        maxFrontierSize: maxFrontier,
      });
    }

    const added: string[] = [];
    for (const { to } of adj.get(node) ?? []) {
      if (visited.has(to) || inOpen.has(to)) continue;
      inOpen.add(to);
      parent.set(to, node);
      const hv = heuristic(to);
      h.set(to, hv);
      open.push(hv, to);
      added.push(`${to}(h=${fmtNum(hv)})`);
    }
    const frontier = [...inOpen].filter((n) => !visited.has(n));
    maxFrontier = Math.max(maxFrontier, frontier.length);
    trace.push({
      action: "expand",
      current: node,
      visited: [...visited],
      frontier,
      nodeLabels: labels(),
      message: added.length
        ? `Expand ${node} (h = ${fmtNum(h.get(node)!)}) · add ${added.join(", ")}`
        : `Expand ${node} (h = ${fmtNum(h.get(node)!)}) · no new neighbours`,
    });
  }

  trace.push({
    action: "fail",
    current: null,
    visited: [...visited],
    nodeLabels: labels(),
    message: `Priority queue is empty — ${goal} is unreachable from ${start}.`,
  });
  return finish("greedy", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: visitedOrder.length,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${goal} is not reachable from ${start}.`,
  });
}

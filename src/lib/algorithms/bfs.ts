import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, finish, reconstructPath, Trace, trivial } from "./core";

/**
 * Breadth-First Search (BFS)
 * Expands the shallowest unexpanded node first using a FIFO queue.
 * Finds the path with the fewest edges; ignores edge weights.
 */
export function bfs(p: Problem): SearchResult {
  const { start, goal } = p;
  const adj = buildAdjacency(p.graph);
  const trace = new Trace(p);
  if (start === goal) return trivial("bfs", p, trace);

  const queue: NodeId[] = [start];
  const seen = new Set<NodeId>([start]);
  const visited = new Set<NodeId>();
  const visitedOrder: NodeId[] = [];
  const parent = new Map<NodeId, NodeId>();
  const depth = new Map<NodeId, number>([[start, 0]]);
  let maxFrontier = 1;

  const labels = (): Record<string, string> => {
    const r: Record<string, string> = {};
    for (const [n, d] of depth) r[n] = `d=${d}`;
    return r;
  };

  trace.push({
    action: "start",
    current: start,
    frontier: [start],
    nodeLabels: labels(),
    message: `Begin at ${start} · queue ← [${start}]`,
  });

  while (queue.length) {
    const node = queue.shift()!;
    visited.add(node);
    visitedOrder.push(node);
    const d = depth.get(node)!;

    if (node === goal) {
      const path = reconstructPath(parent, node);
      trace.push({
        action: "goal",
        current: node,
        visited: [...visited],
        frontier: [...queue],
        nodeLabels: labels(),
        path,
        message: `Dequeue ${node} — it is the goal. Path uses ${path.length - 1} edge(s).`,
      });
      return finish("bfs", p, trace, {
        found: true,
        status: "found",
        path,
        nodesVisited: visitedOrder.length,
        visitedOrder,
        maxFrontierSize: maxFrontier,
      });
    }

    const added: NodeId[] = [];
    for (const { to } of adj.get(node) ?? []) {
      if (!seen.has(to)) {
        seen.add(to);
        parent.set(to, node);
        depth.set(to, d + 1);
        queue.push(to);
        added.push(to);
      }
    }
    maxFrontier = Math.max(maxFrontier, queue.length);
    trace.push({
      action: "expand",
      current: node,
      depth: d,
      visited: [...visited],
      frontier: [...queue],
      nodeLabels: labels(),
      message: added.length
        ? `Expand ${node} (depth ${d}) · enqueue ${added.join(", ")}`
        : `Expand ${node} (depth ${d}) · nothing new to enqueue`,
    });
  }

  trace.push({
    action: "fail",
    current: null,
    visited: [...visited],
    nodeLabels: labels(),
    message: `Queue is empty — ${goal} is unreachable from ${start}.`,
  });
  return finish("bfs", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: visitedOrder.length,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${goal} is not reachable from ${start}.`,
  });
}

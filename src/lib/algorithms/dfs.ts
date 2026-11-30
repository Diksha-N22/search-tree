import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, finish, reconstructPath, Trace, trivial, unique } from "./core";

/**
 * Depth-First Search (DFS) — graph-search version with a visited set.
 * Expands the deepest unexpanded node first using a LIFO stack.
 * Not optimal; returns the first path it stumbles on.
 */
export function dfs(p: Problem): SearchResult {
  const { start, goal } = p;
  const adj = buildAdjacency(p.graph);
  const trace = new Trace(p);
  if (start === goal) return trivial("dfs", p, trace);

  const stack: NodeId[] = [start];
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
  // Frontier = unexpanded entries on the stack, top of stack first.
  const frontierNow = (): NodeId[] => unique(stack.filter((n) => !visited.has(n)).reverse());

  trace.push({
    action: "start",
    current: start,
    frontier: [start],
    nodeLabels: labels(),
    message: `Begin at ${start} · stack ← [${start}]`,
  });

  while (stack.length) {
    const node = stack.pop()!;
    if (visited.has(node)) continue; // stale duplicate
    visited.add(node);
    visitedOrder.push(node);
    const d = depth.get(node)!;

    if (node === goal) {
      const path = reconstructPath(parent, node);
      trace.push({
        action: "goal",
        current: node,
        depth: d,
        visited: [...visited],
        frontier: frontierNow(),
        nodeLabels: labels(),
        path,
        message: `Pop ${node} — it is the goal. Path uses ${path.length - 1} edge(s).`,
      });
      return finish("dfs", p, trace, {
        found: true,
        status: "found",
        path,
        nodesVisited: visitedOrder.length,
        visitedOrder,
        maxFrontierSize: maxFrontier,
      });
    }

    const nbs = (adj.get(node) ?? []).map((a) => a.to).filter((n) => !visited.has(n));
    // Push in reverse so the first neighbour sits on top of the stack.
    for (let i = nbs.length - 1; i >= 0; i--) {
      parent.set(nbs[i], node);
      depth.set(nbs[i], d + 1);
      stack.push(nbs[i]);
    }
    maxFrontier = Math.max(maxFrontier, frontierNow().length);
    trace.push({
      action: "expand",
      current: node,
      depth: d,
      visited: [...visited],
      frontier: frontierNow(),
      nodeLabels: labels(),
      message: nbs.length
        ? `Expand ${node} (depth ${d}) · push ${nbs[0]}${nbs.length > 1 ? ` then ${nbs.slice(1).join(", ")}` : ""} and go deeper`
        : `Expand ${node} (depth ${d}) · dead end, backtrack`,
    });
  }

  trace.push({
    action: "fail",
    current: null,
    visited: [...visited],
    nodeLabels: labels(),
    message: `Stack is empty — ${goal} is unreachable from ${start}.`,
  });
  return finish("dfs", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: visitedOrder.length,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${goal} is not reachable from ${start}.`,
  });
}

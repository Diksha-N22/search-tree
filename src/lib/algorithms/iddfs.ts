import type { NodeId, Problem, SearchResult } from "../types";
import { finish, Trace, trivial } from "./core";
import { runDLS } from "./dls";

/**
 * Iterative Deepening DFS (IDDFS)
 * Runs depth-limited search with limits 0, 1, 2, … until the goal is found
 * (or the whole reachable graph has been explored). Combines DFS memory use
 * with BFS completeness and (unit-cost) optimality.
 */
export function iddfs(p: Problem): SearchResult {
  const trace = new Trace(p);
  if (p.start === p.goal) return trivial("iddfs", p, trace);

  const maxLimit = Math.max(0, p.graph.nodes.length - 1);
  const seen = new Set<NodeId>();
  const visitedOrder: NodeId[] = [];
  let totalVisited = 0;
  let maxFrontier = 0;
  let iterations = 0;

  for (let limit = 0; limit <= maxLimit; limit++) {
    iterations++;
    trace.push({
      action: "iterate",
      current: p.start,
      frontier: [p.start],
      iteration: limit,
      message: `Iteration ${limit}: run depth-limited search with limit ${limit}.`,
    });
    const r = runDLS(p, limit, trace, limit);
    totalVisited += r.nodesVisited;
    maxFrontier = Math.max(maxFrontier, r.maxFrontier);
    for (const n of r.visitedOrder) {
      if (!seen.has(n)) {
        seen.add(n);
        visitedOrder.push(n);
      }
    }
    if (r.outcome === "found") {
      return finish("iddfs", p, trace, {
        found: true,
        status: "found",
        path: r.path,
        nodesVisited: totalVisited,
        visitedOrder,
        maxFrontierSize: maxFrontier,
        iterations,
      });
    }
    if (r.outcome === "failure") {
      trace.push({
        action: "fail",
        current: null,
        message: `No cutoff at limit ${limit} — the whole reachable graph was explored. ${p.goal} is unreachable.`,
      });
      return finish("iddfs", p, trace, {
        found: false,
        status: "not_found",
        path: [],
        nodesVisited: totalVisited,
        visitedOrder,
        maxFrontierSize: maxFrontier,
        reason: `${p.goal} is not reachable from ${p.start}.`,
        iterations,
      });
    }
  }

  trace.push({ action: "fail", current: null, message: `Exhausted all depth limits up to ${maxLimit}.` });
  return finish("iddfs", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: totalVisited,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${p.goal} is not reachable from ${p.start}.`,
    iterations,
  });
}

import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, finish, Trace, trivial, unique } from "./core";

export type DlsOutcome = "found" | "cutoff" | "failure";

export interface DlsRun {
  outcome: DlsOutcome;
  path: NodeId[];
  nodesVisited: number;
  visitedOrder: NodeId[];
  maxFrontier: number;
}

/**
 * Core depth-limited DFS used by both DLS and IDDFS.
 * Records every step into `trace` and tags them with `iteration` when called from IDDFS.
 */
export function runDLS(p: Problem, limit: number, trace: Trace, iteration?: number): DlsRun {
  const { start, goal } = p;
  const adj = buildAdjacency(p.graph);
  const visited = new Set<NodeId>();
  const visitedOrder: NodeId[] = [];
  const parent = new Map<NodeId, NodeId>();
  const depth = new Map<NodeId, number>();
  const pending: NodeId[] = []; // unexplored alternatives (the DFS "frontier")
  let nodesVisited = 0;
  let maxFrontier = 1;
  let cutoffOccurred = false;
  let found: NodeId[] | null = null;

  const labels = (): Record<string, string> => {
    const r: Record<string, string> = {};
    for (const [n, d] of depth) r[n] = `d=${d}`;
    return r;
  };
  const frontierNow = (): NodeId[] => unique(pending.filter((n) => !visited.has(n)).reverse());

  function recurse(node: NodeId, d: number): void {
    visited.add(node);
    depth.set(node, d);
    visitedOrder.push(node);
    nodesVisited++;

    if (node === goal) {
      found = reconstruct(parent, node);
      trace.push({
        action: "goal",
        current: node,
        depth: d,
        iteration,
        visited: [...visited],
        frontier: frontierNow(),
        nodeLabels: labels(),
        path: found,
        message: `Reach ${node} at depth ${d} — it is the goal.`,
      });
      return;
    }

    const nbs = (adj.get(node) ?? []).map((a) => a.to).filter((n) => !visited.has(n));

    if (d >= limit) {
      if (nbs.length) cutoffOccurred = true;
      trace.push({
        action: nbs.length ? "cutoff" : "expand",
        current: node,
        depth: d,
        iteration,
        visited: [...visited],
        frontier: frontierNow(),
        nodeLabels: labels(),
        message: nbs.length
          ? `${node} (depth ${d}) is cut off — depth limit ${limit} reached`
          : `Expand ${node} (depth ${d}) · no unvisited neighbours`,
      });
      return;
    }

    const mark = pending.length;
    for (let i = nbs.length - 1; i >= 0; i--) {
      parent.set(nbs[i], node);
      pending.push(nbs[i]);
    }
    maxFrontier = Math.max(maxFrontier, frontierNow().length);
    trace.push({
      action: "expand",
      current: node,
      depth: d,
      iteration,
      visited: [...visited],
      frontier: frontierNow(),
      nodeLabels: labels(),
      message: nbs.length
        ? `Expand ${node} (depth ${d}) · go deeper into ${nbs[0]}${nbs.length > 1 ? ` (then ${nbs.slice(1).join(", ")})` : ""}`
        : `Expand ${node} (depth ${d}) · dead end, backtrack`,
    });
    for (const nb of nbs) {
      if (found) break;
      recurse(nb, d + 1);
    }
    pending.length = mark;
  }

  recurse(start, 0);
  return {
    outcome: found ? "found" : cutoffOccurred ? "cutoff" : "failure",
    path: found ?? [],
    nodesVisited,
    visitedOrder,
    maxFrontier,
  };
}

function reconstruct(parent: Map<NodeId, NodeId>, node: NodeId): NodeId[] {
  const path: NodeId[] = [node];
  let cur = node;
  while (parent.has(cur)) {
    const p = parent.get(cur)!;
    path.unshift(p);
    cur = p;
  }
  return path;
}

/**
 * Depth-Limited Search (DLS)
 * DFS with a maximum depth. Returns "cutoff" when the goal may lie beyond the limit.
 */
export function dls(p: Problem): SearchResult {
  const trace = new Trace(p);
  if (p.start === p.goal) return trivial("dls", p, trace);
  const limit = Math.max(0, Math.floor(p.depthLimit));

  trace.push({
    action: "start",
    current: p.start,
    frontier: [p.start],
    message: `Depth-Limited DFS with limit L = ${limit}.`,
  });

  const r = runDLS(p, limit, trace);
  if (r.outcome === "found") {
    return finish("dls", p, trace, {
      found: true,
      status: "found",
      path: r.path,
      nodesVisited: r.nodesVisited,
      visitedOrder: r.visitedOrder,
      maxFrontierSize: r.maxFrontier,
    });
  }
  if (r.outcome === "cutoff") {
    trace.push({
      action: "fail",
      current: null,
      message: `Cut off — ${p.goal} was not reached within depth limit ${limit}. Increase the limit and run again.`,
    });
    return finish("dls", p, trace, {
      found: false,
      status: "cutoff",
      path: [],
      nodesVisited: r.nodesVisited,
      visitedOrder: r.visitedOrder,
      maxFrontierSize: r.maxFrontier,
      reason: `Search was cut off at depth limit ${limit}. The goal may exist deeper in the graph.`,
    });
  }
  trace.push({
    action: "fail",
    current: null,
    message: `Every node within depth ${limit} was explored with no cutoff — ${p.goal} is unreachable.`,
  });
  return finish("dls", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited: r.nodesVisited,
    visitedOrder: r.visitedOrder,
    maxFrontierSize: r.maxFrontier,
    reason: `${p.goal} is not reachable from ${p.start}.`,
  });
}

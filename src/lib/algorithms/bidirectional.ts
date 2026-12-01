import type { NodeId, Problem, SearchResult } from "../types";
import { buildAdjacency, computePathCost, finish, reconstructPath, Trace, trivial } from "./core";

interface Side {
  frontier: NodeId[];
  visited: Set<NodeId>;
  parent: Map<NodeId, NodeId>;
  depth: Map<NodeId, number>;
}

/**
 * Bidirectional Search
 * Two simultaneous breadth-first searches: forward from the start and
 * backward from the goal (using predecessor edges). Stops when they meet.
 * Explores O(b^(d/2)) nodes instead of O(b^d).
 */
export function bidirectional(p: Problem): SearchResult {
  const { start, goal, graph } = p;
  const fwdAdj = buildAdjacency(graph, false);
  const bwdAdj = buildAdjacency(graph, true);
  const trace = new Trace(p);
  if (start === goal) return trivial("bidirectional", p, trace);

  const forward: Side = { frontier: [start], visited: new Set([start]), parent: new Map(), depth: new Map([[start, 0]]) };
  const backward: Side = { frontier: [goal], visited: new Set([goal]), parent: new Map(), depth: new Map([[goal, 0]]) };
  const visitedOrder: NodeId[] = [];
  let nodesVisited = 0;
  let maxFrontier = 2;

  const labels = (): Record<string, string> => {
    const r: Record<string, string> = {};
    for (const [n, d] of forward.depth) r[n] = `→${d}`;
    for (const [n, d] of backward.depth) r[n] = r[n] ? `${r[n]}/←${d}` : `←${d}`;
    return r;
  };

  trace.push({
    action: "start",
    current: null,
    frontier: [start],
    frontierSecondary: [goal],
    message: `Two searches: forward from ${start} (→) and backward from ${goal} (←).`,
  });

  let meet: NodeId | null = null;
  while (forward.frontier.length && backward.frontier.length) {
    // Expand the side with the smaller frontier (keeps both sides balanced).
    const dir = forward.frontier.length <= backward.frontier.length ? "forward" : "backward";
    const side = dir === "forward" ? forward : backward;
    const other = dir === "forward" ? backward : forward;
    const adj = dir === "forward" ? fwdAdj : bwdAdj;

    const node = side.frontier.shift()!;
    nodesVisited++;
    visitedOrder.push(node);

    if (other.visited.has(node)) {
      meet = node;
      break;
    }

    const added: NodeId[] = [];
    for (const { to } of adj.get(node) ?? []) {
      if (!side.visited.has(to)) {
        side.visited.add(to);
        side.parent.set(to, node);
        side.depth.set(to, side.depth.get(node)! + 1);
        side.frontier.push(to);
        added.push(to);
      }
    }
    maxFrontier = Math.max(maxFrontier, forward.frontier.length + backward.frontier.length);
    trace.push({
      action: "expand",
      current: node,
      direction: dir,
      visited: [...forward.visited],
      visitedSecondary: [...backward.visited],
      frontier: [...side.frontier],
      frontierSecondary: [...other.frontier],
      nodeLabels: labels(),
      message: added.length
        ? `Expand ${node} (${dir}) · enqueue ${added.join(", ")}`
        : `Expand ${node} (${dir}) · nothing new to enqueue`,
    });
    for (const to of added) {
      if (other.visited.has(to)) {
        meet = to;
        break;
      }
    }
    if (meet) break;
  }

  if (meet) {
    const fwdPart = reconstructPath(forward.parent, meet); // start … meet
    const bwdPart = reconstructPath(backward.parent, meet); // goal … meet
    const path = [...fwdPart, ...bwdPart.reverse().slice(1)]; // start … meet … goal
    trace.push({
      action: "goal",
      current: meet,
      visited: [...forward.visited],
      visitedSecondary: [...backward.visited],
      frontier: [...forward.frontier],
      frontierSecondary: [...backward.frontier],
      nodeLabels: labels(),
      path,
      message: `Frontiers met at ${meet}. Path = forward part + reversed backward part (cost ${computePathCost(graph, path)}).`,
    });
    return finish("bidirectional", p, trace, {
      found: true,
      status: "found",
      path,
      nodesVisited,
      visitedOrder,
      maxFrontierSize: maxFrontier,
    });
  }

  trace.push({
    action: "fail",
    current: null,
    visited: [...forward.visited],
    visitedSecondary: [...backward.visited],
    message: `A frontier ran empty — the searches never met. ${goal} is unreachable from ${start}.`,
  });
  return finish("bidirectional", p, trace, {
    found: false,
    status: "not_found",
    path: [],
    nodesVisited,
    visitedOrder,
    maxFrontierSize: maxFrontier,
    reason: `${goal} is not reachable from ${start}.`,
  });
}

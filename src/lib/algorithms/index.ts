import type { AlgorithmId, Graph, NodeId, Problem, SearchResult } from "../types";
import { haversineKm } from "../geo";
import { astar } from "./astar";
import { bfs } from "./bfs";
import { bidirectional } from "./bidirectional";
import { dfs } from "./dfs";
import { dls } from "./dls";
import { greedy } from "./greedy";
import { iddfs } from "./iddfs";
import { ucs } from "./ucs";

export { ALGORITHM_IDS, UNINFORMED_IDS, INFORMED_IDS, categoryOf } from "./core";

export const algorithmRunners: Record<AlgorithmId, (p: Problem) => SearchResult> = {
  bfs,
  dfs,
  ucs,
  dls,
  iddfs,
  bidirectional,
  greedy,
  astar,
};

/** Heuristic used by Greedy and A*: manual table or straight-line (Euclidean) distance to the goal. */
/**
 * Heuristic used by Greedy and A*.
 *  - manual table, or
 *  - great-circle distance in km between real coordinates (geographic maps), or
 *  - straight-line distance between canvas positions (abstract graphs).
 */
export function heuristicValue(graph: Graph, goal: NodeId | null, n: NodeId): number {
  if (!goal || n === goal) return 0;
  if (graph.heuristicMode === "manual") return graph.heuristics[n] ?? 0;
  if (graph.geo) {
    const a = graph.geo[n];
    const b = graph.geo[goal];
    return a && b ? Math.round(haversineKm(a, b)) : 0;
  }
  const a = graph.nodes.find((x) => x.id === n);
  const b = graph.nodes.find((x) => x.id === goal);
  if (!a || !b) return 0;
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
}

export function heuristicDescription(graph: Graph): string {
  if (graph.heuristicMode === "manual") return "Manual table, editable in the Graph Editor.";
  if (graph.geo) {
    return `Straight-line (great-circle) distance between district headquarters in ${graph.unit ?? "km"}, computed from real latitude/longitude.`;
  }
  return "Straight-line distance to the goal computed from node positions.";
}

export function makeProblem(
  graph: Graph,
  start: NodeId,
  goal: NodeId,
  depthLimit: number,
  recordSteps: boolean,
): Problem {
  // Lookup maps so the heuristic and naming are O(1) per call during timing runs.
  const pos = new Map(graph.nodes.map((n) => [n.id, n]));
  const names = new Map(graph.nodes.map((n) => [n.id, n.label]));
  const gx = pos.get(goal)?.x ?? 0;
  const gy = pos.get(goal)?.y ?? 0;
  let heuristic: (n: NodeId) => number;
  if (graph.heuristicMode === "manual") {
    heuristic = (n) => (n === goal ? 0 : (graph.heuristics[n] ?? 0));
  } else if (graph.geo) {
    const gGoal = graph.geo[goal];
    heuristic = (n) => {
      if (n === goal || !gGoal) return 0;
      const g = graph.geo![n];
      return g ? Math.round(haversineKm(g, gGoal)) : 0;
    };
  } else {
    heuristic = (n) => {
      if (n === goal) return 0;
      const p = pos.get(n);
      return p ? Math.round(Math.hypot(p.x - gx, p.y - gy)) : 0;
    };
  }
  const nameOf = (id: NodeId) => names.get(id) ?? id;
  return { graph, start, goal, depthLimit, recordSteps, heuristic, nameOf };
}

export function runAlgorithm(id: AlgorithmId, problem: Problem): SearchResult {
  return algorithmRunners[id](problem);
}

export interface TimedResult {
  result: SearchResult;
  timeMicros: number;
  runs: number;
}

/**
 * Runs an algorithm once with step tracing (for visualisation) and then measures the
 * average execution time over many untraced runs. Nothing here is hardcoded — every
 * number comes from actually executing the algorithm on the given graph.
 */
export function runAndMeasure(
  id: AlgorithmId,
  graph: Graph,
  start: NodeId,
  goal: NodeId,
  depthLimit: number,
  minMillis = 6,
): TimedResult {
  const traced = makeProblem(graph, start, goal, depthLimit, true);
  const result = runAlgorithm(id, traced);

  const timed = makeProblem(graph, start, goal, depthLimit, false);
  runAlgorithm(id, timed); // warm-up
  const t0 = performance.now();
  let runs = 0;
  let elapsed = 0;
  do {
    runAlgorithm(id, timed);
    runs++;
    elapsed = performance.now() - t0;
  } while (elapsed < minMillis && runs < 20000);
  const timeMicros = (elapsed / runs) * 1000;
  return {
    result: { ...result, timeMicros, timingRuns: runs },
    timeMicros,
    runs,
  };
}

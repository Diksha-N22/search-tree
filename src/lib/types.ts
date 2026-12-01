export type NodeId = string;

/** Where a map-style node's name label is drawn relative to the node. */
export type LabelPos = "b" | "r" | "l" | "a" | "br" | "bl";

export interface GraphNode {
  id: NodeId;
  label: string;
  x: number;
  y: number;
  /** Short code drawn inside map-style nodes (e.g. "BU" for Bengaluru Urban). */
  code?: string;
  /** Label placement hint for map-style nodes. */
  labelPos?: LabelPos;
}

export interface GraphEdge {
  id: string;
  from: NodeId;
  to: NodeId;
  weight: number;
}

export type HeuristicMode = "distance" | "manual";

export interface GraphGeo {
  lat: number;
  lon: number;
}

export interface MapLabel {
  x: number;
  y: number;
  text: string;
  rotate?: number;
}

export interface Graph {
  name: string;
  description: string;
  directed: boolean;
  weighted: boolean;
  heuristicMode: HeuristicMode;
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Manual heuristic values (only used when heuristicMode === "manual"). */
  heuristics: Record<NodeId, number>;
  defaultStart?: NodeId;
  defaultGoal?: NodeId;
  /** Unit of edge weights / costs, e.g. "km". */
  unit?: string;
  /** Noun for nodes in UI copy, e.g. "district". */
  noun?: string;
  /** Key of the sample this graph was created from. */
  sampleKey?: string;
  /** Real geographic coordinates (lat/lon) per node → great-circle heuristic in km. */
  geo?: Record<NodeId, GraphGeo>;
  /** Stylised backdrop outline in canvas coordinates. */
  outline?: { x: number; y: number }[];
  outlineLabel?: string;
  /** Decorative map labels (neighbouring states, sea …). */
  mapLabels?: MapLabel[];
  /** Canvas pixels per km — used to default new edge weights on geographic maps. */
  pxPerKm?: number;
}

export type AlgorithmId =
  | "bfs"
  | "dfs"
  | "ucs"
  | "dls"
  | "iddfs"
  | "bidirectional"
  | "greedy"
  | "astar";

export type Category = "uninformed" | "informed";

export type StepAction = "start" | "iterate" | "expand" | "goal" | "cutoff" | "fail";

export interface Step {
  action: StepAction;
  /** Node expanded / examined in this step. */
  current: NodeId | null;
  /** Nodes expanded so far (forward search for bidirectional). */
  visited: NodeId[];
  /** Nodes expanded by the backward search (bidirectional only). */
  visitedSecondary: NodeId[];
  /** Nodes discovered but not yet expanded. */
  frontier: NodeId[];
  /** Backward frontier (bidirectional only). */
  frontierSecondary?: NodeId[];
  /** Small annotations drawn under nodes (g, h, f or depth). */
  nodeLabels: Record<NodeId, string>;
  depth?: number;
  iteration?: number;
  direction?: "forward" | "backward";
  message: string;
  /** Final path, only set on the "goal" step. */
  path: NodeId[] | null;
}

export type SearchStatus = "found" | "not_found" | "cutoff";

export interface SearchResult {
  algorithm: AlgorithmId;
  found: boolean;
  status: SearchStatus;
  reason?: string;
  path: NodeId[];
  /** Sum of edge weights along the path. */
  pathCost: number;
  /** Number of edges in the path (distinct from cost). */
  pathLength: number;
  /** Number of node expansions (cumulative, including IDDFS re-expansions). */
  nodesVisited: number;
  visitedOrder: NodeId[];
  /** Largest frontier observed – an empirical proxy for memory use. */
  maxFrontierSize: number;
  steps: Step[];
  iterations?: number;
  /** Average execution time in microseconds (filled by runAndMeasure). */
  timeMicros?: number;
  timingRuns?: number;
}

export interface Problem {
  graph: Graph;
  start: NodeId;
  goal: NodeId;
  heuristic: (n: NodeId) => number;
  depthLimit: number;
  recordSteps: boolean;
  /** Human-readable name for a node id, used in recorded step messages. */
  nameOf?: (id: NodeId) => string;
}

export interface VisualState {
  visited: Set<NodeId>;
  visitedSecondary: Set<NodeId>;
  frontier: Set<NodeId>;
  current: NodeId | null;
  path: NodeId[] | null;
  nodeLabels: Record<NodeId, string>;
}

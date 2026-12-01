import type { AlgorithmId, Category } from "./types";
import { ALGORITHM_IDS } from "./algorithms/core";

export interface AlgorithmInfo {
  id: AlgorithmId;
  name: string;
  short: string;
  number: string;
  category: Category;
  tagline: string;
  keyIdea: string;
  definition: string;
  principle: string[];
  procedure: string[];
  pseudocode: string[];
  timeComplexity: string;
  spaceComplexity: string;
  complete: string;
  optimal: string;
  /** "yes" = always optimal, "unit" = only for unit-cost edges, "no" = never guaranteed */
  optimalKey: "yes" | "unit" | "no";
  complexityNotes: string;
  advantages: string[];
  disadvantages: string[];
  plainEnglish: string;
  howItWorks: string[];
  applications: string[];
  differences: { with: string; text: string }[];
  frontierName: string;
  usesHeuristic: boolean;
  usesDepthLimit: boolean;
}

const LIST: AlgorithmInfo[] = [
  {
    id: "bfs",
    name: "Breadth-First Search",
    short: "BFS",
    number: "01",
    category: "uninformed",
    tagline: "Explores level by level and returns the path with the fewest edges.",
    keyIdea: "Shallowest node first, using a FIFO queue.",
    definition:
      "Breadth-First Search is an uninformed strategy that always expands the shallowest unexpanded node. The frontier is kept in a first-in, first-out queue, so every node at depth d is expanded before any node at depth d + 1.",
    principle: [
      "The frontier is a FIFO queue: new nodes join at the back and the oldest node is expanded next.",
      "A node is marked as discovered the moment it is enqueued, so each node enters the queue at most once.",
      "Because nodes are expanded in order of depth, the first time the goal is reached the path to it has the minimum number of edges.",
      "Edge weights are ignored — a path with fewer edges is preferred even if its total cost is higher.",
    ],
    procedure: [
      "Put the start node in the queue and mark it discovered.",
      "Remove the node at the front of the queue (the oldest one).",
      "If it is the goal, follow parent pointers back to the start to recover the path.",
      "Otherwise enqueue every undiscovered neighbour, recording the current node as its parent.",
      "Repeat until the goal is found or the queue becomes empty (goal unreachable).",
    ],
    pseudocode: [
      "BFS(graph, start, goal):",
      "    if start == goal: return [start]",
      "    queue  ← [start]",
      "    visited ← {start}",
      "    parent ← { }",
      "    while queue is not empty:",
      "        node ← queue.dequeue()          // oldest first",
      "        if node == goal:",
      "            return reconstruct(node, parent)",
      "        for each neighbour n of node:   // in edge order",
      "            if n not in visited:",
      "                visited.add(n)",
      "                parent[n] ← node",
      "                queue.enqueue(n)",
      "    return FAILURE",
    ],
    timeComplexity: "O(b^d)",
    spaceComplexity: "O(b^d)",
    complete: "Yes",
    optimal: "Yes, for unit-cost edges",
    optimalKey: "unit",
    complexityNotes:
      "b = branching factor, d = depth of the shallowest goal. Every generated node is kept in memory, which makes BFS the most memory-hungry uninformed algorithm.",
    advantages: [
      "Finds the shortest path in number of edges.",
      "Complete — always finds a goal if one is reachable.",
      "Simple to implement and easy to reason about.",
      "Ideal for unweighted graphs and small-diameter problems.",
    ],
    disadvantages: [
      "Memory grows exponentially with depth.",
      "Ignores edge weights, so it is not cost-optimal.",
      "Slow when the goal lies deep in a wide graph.",
      "The whole frontier must be stored at once.",
    ],
    plainEnglish:
      "Drop a stone in a pond and the ripples spread one ring at a time. BFS searches the same way: first everything one step away, then two steps, then three, until it touches the goal. That is why the route it returns has the fewest steps.",
    howItWorks: [
      "Start with only the source node in a queue.",
      "Take the node that has been waiting longest.",
      "Add all of its not-yet-seen neighbours to the back of the queue.",
      "Repeat until the node you take out is the goal.",
      "Walk backwards through the stored parents to read the path.",
    ],
    applications: [
      "Degrees of separation between two people in a social network.",
      "Web crawlers that visit pages layer by layer.",
      "Fewest-moves solutions for mazes and unweighted grid puzzles.",
      "Broadcasting with the minimum number of hops in a network.",
    ],
    differences: [
      { with: "DFS", text: "BFS finds the fewest-edge path but needs exponential memory; DFS uses linear memory but can return a very long path." },
      { with: "UCS", text: "UCS is BFS generalised to weighted edges — BFS is exactly UCS with every weight equal to 1." },
      { with: "IDDFS", text: "IDDFS gives the same guarantees with linear memory, at the price of repeating work." },
    ],
    frontierName: "Queue (FIFO)",
    usesHeuristic: false,
    usesDepthLimit: false,
  },
  {
    id: "dfs",
    name: "Depth-First Search",
    short: "DFS",
    number: "02",
    category: "uninformed",
    tagline: "Dives down one branch as deep as possible before backtracking.",
    keyIdea: "Deepest node first, using a LIFO stack.",
    definition:
      "Depth-First Search always expands the deepest unexpanded node. The frontier is a stack: the most recently discovered node is expanded next, so the search rushes down one path to its end and only then backtracks.",
    principle: [
      "The frontier is a LIFO stack — the last node discovered is the next one expanded.",
      "Neighbours are pushed in reverse order so that the first neighbour is explored first.",
      "A visited set stops the search from revisiting nodes (graph search), which prevents infinite loops.",
      "The first path found may be much longer than necessary; nothing about DFS prefers short or cheap routes.",
    ],
    procedure: [
      "Push the start node onto the stack.",
      "Pop the top node; skip it if it was already expanded.",
      "If it is the goal, follow parent pointers back to the start.",
      "Otherwise push every unvisited neighbour (last neighbour first) and record parents.",
      "Repeat until the goal is found or the stack is empty.",
    ],
    pseudocode: [
      "DFS(graph, start, goal):",
      "    if start == goal: return [start]",
      "    stack  ← [start]",
      "    visited ← { }",
      "    parent ← { }",
      "    while stack is not empty:",
      "        node ← stack.pop()            // newest first",
      "        if node in visited: continue",
      "        visited.add(node)",
      "        if node == goal:",
      "            return reconstruct(node, parent)",
      "        for each neighbour n of node (reversed):",
      "            if n not in visited:",
      "                parent[n] ← node",
      "                stack.push(n)",
      "    return FAILURE",
    ],
    timeComplexity: "O(b^m)",
    spaceComplexity: "O(b·m)",
    complete: "Yes on finite graphs (with a visited set)",
    optimal: "No",
    optimalKey: "no",
    complexityNotes:
      "m = maximum depth of the search space. DFS stores only a single path plus the siblings along it, so memory is linear — its main advantage over BFS.",
    advantages: [
      "Very memory-efficient: only the current path and its siblings are stored.",
      "Quick to find some solution when many deep solutions exist.",
      "Natural fit for recursive problems and tree-structured spaces.",
      "Useful for exploring structure: cycles, connectivity, topological order.",
    ],
    disadvantages: [
      "Not optimal — the path found can be far longer than the shortest.",
      "Can get lost going down an infinite path without a visited set or a limit.",
      "No guarantee about solution quality or depth.",
      "Result depends heavily on neighbour order.",
    ],
    plainEnglish:
      "Walk through a maze by always taking the next unexplored corridor and never turning back until you hit a dead end. You use almost no memory — you only remember the way back — but the route you eventually find is rarely the shortest.",
    howItWorks: [
      "Put the start node on a stack.",
      "Take the top node off the stack.",
      "If it is the goal, stop.",
      "Otherwise push its unseen neighbours (last one first, so the first is explored next).",
      "When a dead end is reached, backtracking happens automatically by popping the next alternative.",
    ],
    applications: [
      "Detecting cycles and resolving dependencies (build systems, package managers).",
      "Topological sorting of directed graphs.",
      "Solving constraint puzzles such as Sudoku.",
      "Generating and solving mazes; exploring file systems.",
    ],
    differences: [
      { with: "BFS", text: "DFS uses far less memory but does not find the shortest path; BFS does, at exponential memory cost." },
      { with: "DLS", text: "DLS is DFS with a maximum depth, which stops it from running away down an endless branch." },
      { with: "IDDFS", text: "IDDFS calls DFS repeatedly with growing limits to recover BFS-like guarantees." },
    ],
    frontierName: "Stack (LIFO)",
    usesHeuristic: false,
    usesDepthLimit: false,
  },
  {
    id: "ucs",
    name: "Uniform-Cost Search",
    short: "UCS",
    number: "03",
    category: "uninformed",
    tagline: "Always expands the cheapest path so far — optimal on weighted graphs.",
    keyIdea: "Lowest path cost g(n) first, using a priority queue.",
    definition:
      "Uniform-Cost Search expands the node with the lowest path cost g(n) — the total cost from the start to that node. It is Dijkstra's algorithm with a goal test, and it is the uninformed algorithm to use when edges have different costs.",
    principle: [
      "The frontier is a priority queue ordered by g(n), the accumulated cost from the start.",
      "A node is only expanded when it is popped with its lowest possible cost, so the first time the goal is popped its cost is optimal.",
      "When a cheaper route to a node is found, its g value and parent are updated (edge relaxation).",
      "Stale queue entries are skipped using a closed set; the goal test happens on expansion, not on generation.",
    ],
    procedure: [
      "Put the start in the priority queue with g = 0.",
      "Pop the node with the smallest g; skip it if it was already expanded.",
      "If it is the goal, reconstruct the path — its cost is the minimum.",
      "For each neighbour, compute g(node) + cost(node, neighbour).",
      "If that is better than the best known g for the neighbour, update g and the parent and enqueue it.",
      "Repeat until the goal is popped or the queue is empty.",
    ],
    pseudocode: [
      "UCS(graph, start, goal):",
      "    open ← priority queue ordered by g",
      "    open.push(start, g = 0)",
      "    closed ← { }",
      "    while open is not empty:",
      "        node ← open.pop_min()",
      "        if node in closed: continue",
      "        closed.add(node)",
      "        if node == goal: return path",
      "        for each neighbour n with edge cost c:",
      "            if n ∉ closed and g(node) + c < g(n):",
      "                g(n) ← g(node) + c",
      "                parent[n] ← node",
      "                open.push(n, g(n))",
      "    return FAILURE",
    ],
    timeComplexity: "O(b^(1 + ⌊C*/ε⌋))",
    spaceComplexity: "O(b^(1 + ⌊C*/ε⌋))",
    complete: "Yes (if edge costs ≥ ε > 0)",
    optimal: "Yes",
    optimalKey: "yes",
    complexityNotes:
      "C* = cost of the optimal solution, ε = smallest edge cost. With unit costs this is exactly O(b^d), i.e. BFS. The exponent depends on cost rather than depth.",
    advantages: [
      "Optimal for weighted and unweighted graphs alike.",
      "Complete whenever edge costs are positive.",
      "No heuristic information required.",
      "The foundation of route planning (Dijkstra).",
    ],
    disadvantages: [
      "Explores in every direction, including away from the goal.",
      "Stores all generated nodes in memory.",
      "Slower than informed search when a good heuristic exists.",
      "Struggles with very large cost ranges.",
    ],
    plainEnglish:
      "UCS is like planning a trip by always continuing from the place that was cheapest to reach so far. It keeps a running total for every town and only commits to a town when it is sure no cheaper way to get there exists. When it finally reaches the destination, the bill is the smallest possible.",
    howItWorks: [
      "Give the start a cost of 0 and put it in a priority queue.",
      "Take out the node with the smallest total cost.",
      "For each road out of it, add the road cost to get a new total for the neighbour.",
      "If that total beats the neighbour's best known total, record it and remember where you came from.",
      "The first time you take out the destination, its total is the minimum cost.",
    ],
    applications: [
      "Road-network routing and navigation (Dijkstra's algorithm).",
      "Network routing protocols such as OSPF.",
      "Robot motion planning over terrain with different traversal costs.",
      "Finding the cheapest fare or tariff that adds up over several legs.",
    ],
    differences: [
      { with: "BFS", text: "BFS minimises the number of edges; UCS minimises total cost. With unit weights they behave identically." },
      { with: "A*", text: "A* is UCS with an added heuristic h — A* with h = 0 is exactly UCS." },
      { with: "Greedy", text: "Greedy orders the queue by estimated distance to the goal (h); UCS orders it by cost already paid (g)." },
    ],
    frontierName: "Priority queue by g",
    usesHeuristic: false,
    usesDepthLimit: false,
  },
  {
    id: "dls",
    name: "Depth-Limited Search",
    short: "DLS",
    number: "04",
    category: "uninformed",
    tagline: "DFS with a maximum depth — stops infinite descents.",
    keyIdea: "DFS, but nodes at depth L are treated as having no children.",
    definition:
      "Depth-Limited Search is Depth-First Search with a cutoff depth L. Nodes at depth L are treated as if they had no children, which bounds the search and prevents it from wandering down endless paths.",
    principle: [
      "Identical to DFS, except recursion stops once depth L is reached.",
      "A node at depth L that still has unexplored neighbours causes a cutoff.",
      "The result distinguishes a true failure (goal unreachable) from a cutoff (goal may be deeper than L).",
      "If L is smaller than the goal's depth the search returns no path — raising the limit may succeed.",
    ],
    procedure: [
      "Choose a depth limit L.",
      "Run DFS from the start, but never expand nodes at depth L.",
      "If the goal is found, return the path.",
      "If any node was cut off, report cutoff (the answer is unknown).",
      "If nothing was cut off, the reachable graph was fully explored — report failure.",
    ],
    pseudocode: [
      "DLS(start, goal, limit):",
      "    return RECURSE(start, 0, limit)",
      "",
      "RECURSE(node, depth, limit):",
      "    if node == goal: return found",
      "    if depth == limit: return cutoff",
      "    cutoff_occurred ← false",
      "    for each unvisited neighbour n of node:",
      "        result ← RECURSE(n, depth + 1, limit)",
      "        if result == found: return found",
      "        if result == cutoff: cutoff_occurred ← true",
      "    return cutoff_occurred ? cutoff : failure",
    ],
    timeComplexity: "O(b^L)",
    spaceComplexity: "O(b·L)",
    complete: "No (unless L ≥ depth of goal)",
    optimal: "No",
    optimalKey: "no",
    complexityNotes:
      "L = depth limit. DLS is complete only if L is at least the depth of the shallowest goal, and even then DFS ordering means the path found may be longer than necessary.",
    advantages: [
      "Linear memory use, like DFS.",
      "Cannot get trapped in infinite paths.",
      "Cheap to run with a small limit.",
      "Useful when the answer is known to be shallow.",
    ],
    disadvantages: [
      "Incomplete: fails if the goal lies deeper than L.",
      "Not optimal.",
      "Choosing L is a guess — too small fails, too large wastes work.",
      "Reports 'cutoff' rather than an answer when the limit is hit.",
    ],
    plainEnglish:
      "DLS is the maze walker who is only willing to take L steps. If the exit is further away than L, they come back saying 'I was cut off' — not 'there is no exit'. That difference matters: a cutoff means you should try again with a bigger limit.",
    howItWorks: [
      "Pick the maximum number of steps you are willing to take.",
      "Walk depth-first as in DFS.",
      "When you reach the step limit, stop and report a cutoff.",
      "If you explored everything within the limit and never had to stop, the goal really is unreachable.",
    ],
    applications: [
      "Game engines that look a fixed number of moves ahead.",
      "Searching huge or infinite spaces where plain DFS would never return.",
      "Bounded model checking and bug finding.",
      "Time-boxed planning and scheduling.",
    ],
    differences: [
      { with: "DFS", text: "DFS may descend forever; DLS caps the depth and reports a cutoff." },
      { with: "IDDFS", text: "IDDFS removes the guesswork by trying every limit in turn." },
      { with: "BFS", text: "BFS is complete and shortest-edge optimal but uses far more memory." },
    ],
    frontierName: "Stack (depth ≤ L)",
    usesHeuristic: false,
    usesDepthLimit: true,
  },
  {
    id: "iddfs",
    name: "Iterative Deepening DFS",
    short: "IDDFS",
    number: "05",
    category: "uninformed",
    tagline: "Repeated DLS with growing limits — BFS guarantees, DFS memory.",
    keyIdea: "Run DLS with limits 0, 1, 2, … until the goal is found.",
    definition:
      "Iterative Deepening Depth-First Search runs depth-limited search repeatedly with depth limits 0, 1, 2, and so on, until the goal is found. It combines the modest memory of DFS with the completeness and (unit-cost) optimality of BFS.",
    principle: [
      "Iteration k explores every node within distance k of the start.",
      "Because the limit grows one step at a time, the goal is found at the smallest possible depth — the first path found has the fewest edges.",
      "Repeating shallow iterations is cheap: most nodes live at the deepest level, so the overhead is only a factor of about b/(b−1).",
      "If an iteration finishes with no cutoff, the whole reachable graph was explored: the goal is unreachable.",
    ],
    procedure: [
      "Set the limit L = 0.",
      "Run depth-limited search with limit L.",
      "If it finds the goal, return the path.",
      "If it finished with no cutoff, the goal is unreachable — stop.",
      "Otherwise increment L by one and repeat.",
    ],
    pseudocode: [
      "IDDFS(start, goal):",
      "    for limit = 0 to ∞:",
      "        result ← DLS(start, goal, limit)",
      "        if result ≠ cutoff:",
      "            return result",
      "",
      "// DLS returns one of: found, cutoff, failure",
    ],
    timeComplexity: "O(b^d)",
    spaceComplexity: "O(b·d)",
    complete: "Yes",
    optimal: "Yes, for unit-cost edges",
    optimalKey: "unit",
    complexityNotes:
      "d = depth of the shallowest goal. The repeated work adds only a small constant factor: for b = 10 the total node expansions are only about 11% more than BFS, while memory drops from O(b^d) to O(b·d).",
    advantages: [
      "Complete and finds the fewest-edge path.",
      "Linear memory, like DFS.",
      "No need to guess the depth limit in advance.",
      "Naturally time-bounded — useful for real-time search.",
    ],
    disadvantages: [
      "Re-explores the upper levels of the tree in every iteration.",
      "Not cost-optimal when edges have different costs.",
      "Cannot be used directly when the goal is reached only after a cutoff.",
      "Slightly more bookkeeping than plain DFS.",
    ],
    plainEnglish:
      "Instead of guessing how deep the goal is, IDDFS searches to depth 1, then depth 2, then 3, and so on. It may retrace its steps in the shallow layers, but because most of the work sits at the deepest layer, the repeated effort is surprisingly small.",
    howItWorks: [
      "Run DLS with limit 0.",
      "Run DLS with limit 1.",
      "Keep increasing the limit by one after each cutoff.",
      "Stop as soon as an iteration finds the goal.",
      "Stop with failure when an iteration completes without any cutoff.",
    ],
    applications: [
      "Game-playing engines that search moves with a time budget.",
      "Time-limited planning and scheduling.",
      "Puzzle solvers where memory is scarce.",
      "Basis of IDA*, used for the fifteen puzzle and Rubik's cube.",
    ],
    differences: [
      { with: "BFS", text: "Same completeness and fewest-edge optimality, but linear instead of exponential memory." },
      { with: "DLS", text: "DLS needs a hand-picked limit; IDDFS tries every limit automatically." },
      { with: "UCS", text: "IDDFS minimises depth; UCS minimises cost, so they differ on weighted graphs." },
    ],
    frontierName: "Stack (iteration L)",
    usesHeuristic: false,
    usesDepthLimit: false,
  },
  {
    id: "bidirectional",
    name: "Bidirectional Search",
    short: "Bi",
    number: "06",
    category: "uninformed",
    tagline: "Search from both ends at once and meet in the middle.",
    keyIdea: "Forward search from the start + backward search from the goal.",
    definition:
      "Bidirectional Search runs two simultaneous searches — one forward from the start node and one backward from the goal — and stops as soon as their frontiers intersect. The final path is the forward part joined to the reversed backward part.",
    principle: [
      "Two frontiers grow at the same time: one outward from the start, one outward from the goal.",
      "The backward search uses predecessor edges (incoming edges in a directed graph).",
      "Each round the side with the smaller frontier is expanded, which keeps the two searches balanced.",
      "Two searches of depth d/2 explore about 2·b^(d/2) nodes — far fewer than the b^d of a one-way search.",
    ],
    procedure: [
      "Initialise a forward queue with the start and a backward queue with the goal.",
      "Expand one node from the smaller queue.",
      "If the node, or any of its neighbours, was already reached by the other search, stop.",
      "Otherwise add its unvisited neighbours to that side's queue.",
      "Join the forward path to the start with the reversed backward path to the goal.",
    ],
    pseudocode: [
      "BIDIRECTIONAL(start, goal):",
      "    queue_f ← [start];  queue_b ← [goal]",
      "    visited_f ← {start}; visited_b ← {goal}",
      "    while queue_f and queue_b are not empty:",
      "        side ← the queue with fewer nodes",
      "        node ← side.dequeue()",
      "        if node ∈ visited(other side):",
      "            return join(node)",
      "        for each neighbour n of node (in side's direction):",
      "            if n not visited by side:",
      "                mark n, set parent, enqueue n",
      "                if n ∈ visited(other side): return join(n)",
      "    return FAILURE",
    ],
    timeComplexity: "O(b^(d/2))",
    spaceComplexity: "O(b^(d/2))",
    complete: "Yes",
    optimal: "Yes, with BFS on both sides (unit costs)",
    optimalKey: "unit",
    complexityNotes:
      "d = total depth of the path. Each search only needs to cover half the distance, so both time and memory grow with the square root of the uninformed single-search cost.",
    advantages: [
      "Can be dramatically faster than a one-way search.",
      "Also halves the memory requirement in terms of depth.",
      "Complete; finds the shortest edge-path with BFS on both sides.",
      "Conceptually simple once BFS is understood.",
    ],
    disadvantages: [
      "Needs a way to step backwards (predecessors of the goal).",
      "Extra bookkeeping to check for an intersection each round.",
      "Balanced expansion is needed to get the b^(d/2) bound.",
      "Optimality needs care on weighted graphs (use UCS on both sides).",
    ],
    plainEnglish:
      "If two people walk towards each other from opposite ends of a maze, leaving a trail of breadcrumbs, they meet roughly halfway through — long before either would have walked the whole maze alone. The route is the first person's trail plus the second person's trail in reverse.",
    howItWorks: [
      "Start a breadth-first search from the start.",
      "At the same time, start one from the goal that walks edges backwards.",
      "Always grow whichever search currently has the smaller frontier.",
      "As soon as one search reaches a node the other search has seen, stop.",
      "Stitch the two halves together to form the full path.",
    ],
    applications: [
      "Vehicle navigation between two known locations.",
      "Finding how two people are connected in a social network.",
      "Public-transit journey planners.",
      "Circuit routing and VLSI path design.",
    ],
    differences: [
      { with: "BFS", text: "BFS explores b^d nodes from one end; bidirectional search explores about 2·b^(d/2) from both ends." },
      { with: "DFS", text: "DFS needs no goal predecessors but gives no optimality; bidirectional search needs them and does (unit costs)." },
      { with: "A*", text: "A* speeds search with a heuristic; bidirectional search speeds it by attacking from both ends. The two can be combined." },
    ],
    frontierName: "Two queues (forward / backward)",
    usesHeuristic: false,
    usesDepthLimit: false,
  },
  {
    id: "greedy",
    name: "Greedy Best-First Search",
    short: "Greedy",
    number: "07",
    category: "informed",
    tagline: "Always heads towards the node that looks closest to the goal.",
    keyIdea: "Lowest heuristic value h(n) first.",
    definition:
      "Greedy Best-First Search is an informed strategy that expands the node that appears closest to the goal according to a heuristic function h(n). It ignores the cost already paid and trusts the estimate completely, which makes it fast but unreliable.",
    principle: [
      "The frontier is a priority queue ordered by h(n) — the estimated cost from each node to the goal.",
      "g(n), the cost of reaching a node, is never considered.",
      "Nodes already expanded are never reopened; the first neighbour with the best h wins.",
      "The result is usually a cheap-ish path found quickly, but not the cheapest path.",
    ],
    procedure: [
      "Put the start in the priority queue with priority h(start).",
      "Pop the node with the smallest h.",
      "If it is the goal, reconstruct the path.",
      "Otherwise add every neighbour that is neither expanded nor queued, with priority h(neighbour).",
      "Repeat until the goal is popped or the queue is empty.",
    ],
    pseudocode: [
      "GREEDY(start, goal):",
      "    open ← priority queue ordered by h(n)",
      "    open.push(start, h(start))",
      "    visited ← { }",
      "    while open is not empty:",
      "        node ← open.pop_min()",
      "        if node in visited: continue",
      "        visited.add(node)",
      "        if node == goal: return path",
      "        for each neighbour n of node:",
      "            if n ∉ visited and n ∉ open:",
      "                parent[n] ← node",
      "                open.push(n, h(n))",
      "    return FAILURE",
    ],
    timeComplexity: "O(b^m) worst case",
    spaceComplexity: "O(b^m) worst case",
    complete: "Yes on finite graphs (with a visited set)",
    optimal: "No",
    optimalKey: "no",
    complexityNotes:
      "m = maximum depth. A good heuristic usually makes the search far faster than the worst case, but there is no guarantee — it depends entirely on how honest h(n) is.",
    advantages: [
      "Usually expands far fewer nodes than uninformed search.",
      "Simple to implement once a heuristic exists.",
      "Good when a reasonable path quickly is more valuable than a perfect one.",
      "Foundation for beam search and other bounded-width strategies.",
    ],
    disadvantages: [
      "Not optimal — can be lured into expensive routes.",
      "Vulnerable to misleading heuristics (local minima).",
      "Sensitive to the scale and accuracy of h(n).",
      "No performance guarantee.",
    ],
    plainEnglish:
      "Greedy search always drives towards whichever town looks nearest to the destination on the map — without ever asking how expensive the road to that town was. It gets there quickly most of the time, but a toll motorway near the goal can make the final bill much larger than necessary.",
    howItWorks: [
      "Score every node by how far it seems to be from the goal (the heuristic).",
      "Always expand the node with the best score.",
      "Never reconsider the cost of the path taken so far.",
      "Stop when the goal is the node with the best score.",
    ],
    applications: [
      "Game AI chasing a target with limited computation.",
      "Quick approximate route guidance.",
      "Robot local steering towards a target pose.",
      "Candidate ranking in beam search and speech recognition decoders.",
    ],
    differences: [
      { with: "A*", text: "A* orders nodes by f = g + h and is optimal; Greedy uses only h and is not." },
      { with: "UCS", text: "UCS looks backwards at cost paid; Greedy looks forward at estimated cost remaining." },
      { with: "DFS", text: "Both can be non-optimal, but Greedy is guided towards the goal instead of wandering." },
    ],
    frontierName: "Priority queue by h",
    usesHeuristic: true,
    usesDepthLimit: false,
  },
  {
    id: "astar",
    name: "A* Search Algorithm",
    short: "A*",
    number: "08",
    category: "informed",
    tagline: "Balances cost already paid with estimated cost remaining.",
    keyIdea: "Lowest f(n) = g(n) + h(n) first.",
    definition:
      "A* Search expands the node with the lowest estimated total cost f(n) = g(n) + h(n), where g(n) is the cost of the path from the start and h(n) is the heuristic estimate to the goal. With an admissible heuristic it is both complete and optimal.",
    principle: [
      "g(n) looks backwards — the exact cost of reaching n.",
      "h(n) looks forwards — an optimistic estimate of the remaining cost.",
      "f(n) = g(n) + h(n) estimates the total cost of a path through n; the lowest f is expanded first.",
      "If h never overestimates (admissible), the first time the goal is popped its cost is optimal.",
      "With h = 0 A* becomes Uniform-Cost Search; the better h is, the fewer nodes A* expands.",
    ],
    procedure: [
      "Give the start g = 0 and priority f = h(start).",
      "Pop the open node with the smallest f; skip it if already expanded.",
      "If it is the goal, reconstruct the optimal path.",
      "For each neighbour compute tentative g = g(node) + cost(node, neighbour).",
      "If it improves the neighbour's g, update g, parent and priority f = g + h, and enqueue.",
      "Repeat until the goal is popped or the queue is empty.",
    ],
    pseudocode: [
      "A*(graph, start, goal):",
      "    open ← priority queue ordered by f(n) = g(n) + h(n)",
      "    g[start] ← 0;  open.push(start, h(start))",
      "    closed ← { }",
      "    while open is not empty:",
      "        node ← open.pop_min()",
      "        if node in closed: continue",
      "        closed.add(node)",
      "        if node == goal: return path",
      "        for each neighbour n with edge cost c:",
      "            if n ∉ closed and g(node) + c < g(n):",
      "                g(n) ← g(node) + c",
      "                parent[n] ← node",
      "                open.push(n, g(n) + h(n))",
      "    return FAILURE",
    ],
    timeComplexity: "O(b^d) worst case; far less with a good h",
    spaceComplexity: "O(b^d)",
    complete: "Yes",
    optimal: "Yes, with an admissible heuristic",
    optimalKey: "yes",
    complexityNotes:
      "d = depth of the optimal path. The exponent is effectively reduced by the quality of the heuristic: an accurate h prunes large parts of the space, but A* still keeps all generated nodes in memory.",
    advantages: [
      "Optimal with an admissible heuristic.",
      "Complete and usually far more efficient than UCS.",
      "Naturally extends UCS and Dijkstra.",
      "The standard algorithm for pathfinding in games and maps.",
    ],
    disadvantages: [
      "Memory-heavy: stores all generated nodes.",
      "Requires a good heuristic — a poor h makes it behave like UCS.",
      "An inadmissible h can silently break optimality.",
      "Heuristic design is problem-specific.",
    ],
    plainEnglish:
      "A* is the traveller who weighs two things for every town: what the journey there has cost so far, and how far the map says is still to go. By always continuing from the town with the best combined score, it avoids both the wandering of UCS and the impulsiveness of Greedy — and still ends up with the cheapest route.",
    howItWorks: [
      "For every node keep g (cost so far) and h (estimated cost left).",
      "Add them to get f, the estimated total through that node.",
      "Always expand the open node with the smallest f.",
      "If a cheaper way to reach a node is discovered, lower its g and requeue it.",
      "Stop when the goal is expanded — its g is the optimal cost.",
    ],
    applications: [
      "GPS navigation and route planning.",
      "Grid-based pathfinding in video games.",
      "Robot motion planning.",
      "Solving puzzles such as the 8- and 15-puzzle.",
    ],
    differences: [
      { with: "Greedy", text: "Greedy uses only h and may return a costly path; A* adds g, which restores optimality." },
      { with: "UCS", text: "UCS is A* with h = 0. The heuristic is what lets A* expand fewer nodes." },
      { with: "IDDFS", text: "IDDFS minimises depth with linear memory; A* minimises cost but needs exponential memory." },
    ],
    frontierName: "Priority queue by f = g + h",
    usesHeuristic: true,
    usesDepthLimit: false,
  },
];

export const ALGORITHMS: Record<AlgorithmId, AlgorithmInfo> = Object.fromEntries(
  LIST.map((a) => [a.id, a]),
) as Record<AlgorithmId, AlgorithmInfo>;

export const ALGORITHM_LIST: AlgorithmInfo[] = ALGORITHM_IDS.map((id) => ALGORITHMS[id]);

export const CATEGORY_META: Record<Category, { title: string; blurb: string; tone: "steel" | "rust" }> = {
  uninformed: {
    title: "Uninformed (Blind) Search",
    blurb: "No idea where the goal is — these strategies explore systematically using only the graph structure.",
    tone: "steel",
  },
  informed: {
    title: "Informed (Heuristic) Search",
    blurb: "Uses a heuristic h(n) to estimate the distance to the goal and steer the search towards it.",
    tone: "rust",
  },
};

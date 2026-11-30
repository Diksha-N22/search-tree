import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Graph, GraphEdge, LabelPos, NodeId, VisualState } from "../lib/types";
import { cn } from "../utils/cn";

export const NODE_RADIUS = 21;
/** Radius of map-style nodes (districts) — smaller so dense regions stay readable. */
export const MAP_NODE_RADIUS = 13.5;
const HALO = "#faf8f2";

export const COLORS = {
  edge: "#bdb6a8",
  path: "#136f63",
  ringNone: "#b5ae9f",
  ringFrontier: "#e9a93b",
  ringVisited: "#c98a1c",
  ringSecondary: "#3b9a94",
  ringPath: "#0e564c",
  ringCurrent: "#1c1e24",
  fillBase: "#ffffff",
  fillFrontier: "#fbefd6",
  fillVisited: "#f2bb4f",
  fillSecondary: "#9fd6d1",
  fillCurrent: "#e3a327",
  fillPath: "#136f63",
  fillStart: "#2f9e6e",
  fillGoal: "#e25d4a",
  startText: "#1d6b48",
  goalText: "#b0402c",
  outlineFill: "#f1ead7",
  outlineStroke: "#b3a88f",
};

export interface GraphCanvasProps {
  graph: Graph;
  state?: VisualState | null;
  start?: NodeId | null;
  goal?: NodeId | null;
  selectedNode?: NodeId | null;
  selectedEdge?: string | null;
  pendingEdgeFrom?: NodeId | null;
  interactive?: boolean;
  showWeights?: boolean;
  showHeuristic?: boolean;
  heuristicOf?: (id: NodeId) => number;
  onSelectNode?: (id: NodeId) => void;
  onClickEdge?: (edge: GraphEdge) => void;
  onClickBackground?: (x: number, y: number) => void;
  onMoveNode?: (id: NodeId, x: number, y: number) => void;
  className?: string;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Pt {
  x: number;
  y: number;
}

function boundsOf(graph: Graph): Box {
  const pts: Pt[] = [...graph.nodes.map((n) => ({ x: n.x, y: n.y })), ...(graph.outline ?? []), ...(graph.mapLabels ?? [])];
  if (!pts.length) return { x: 0, y: 0, w: 1000, h: 600 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const pad = graph.outline ? 48 : 72;
  const w = maxX - minX + pad * 2;
  let h = maxY - minY + pad * 2;
  let y = minY - pad;
  // Keep the canvas from getting extremely flat so nodes stay readable.
  if (!graph.outline && h < w * 0.5) {
    const extra = (w * 0.5 - h) / 2;
    h += extra * 2;
    y -= extra;
  }
  return { x: minX - pad, y, w, h };
}

/** Closed smooth path through the midpoints of a polygon (rounded silhouette). */
function smoothPath(pts: Pt[]): string {
  if (pts.length < 3) return "";
  const n = pts.length;
  const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${m0.x.toFixed(1)} ${m0.y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += ` Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
  }
  return d + " Z";
}

function labelAnchor(pos: LabelPos | undefined, r: number, hasValue: boolean): { x: number; y: number; anchor: "start" | "middle" | "end" } {
  switch (pos) {
    case "r":
      return { x: r + 7, y: 4, anchor: "start" };
    case "l":
      return { x: -(r + 7), y: 4, anchor: "end" };
    case "a":
      return { x: 0, y: -(r + (hasValue ? 23 : 9)), anchor: "middle" };
    case "br":
      return { x: r * 0.7 + 4, y: r + 12, anchor: "start" };
    case "bl":
      return { x: -(r * 0.7 + 6), y: r + 12, anchor: "end" };
    case "b":
    default:
      return { x: 0, y: r + 15, anchor: "middle" };
  }
}

export function GraphCanvas({
  graph,
  state,
  start,
  goal,
  selectedNode,
  selectedEdge,
  pendingEdgeFrom,
  interactive = false,
  showWeights = true,
  showHeuristic = false,
  heuristicOf,
  onSelectNode,
  onClickEdge,
  onClickBackground,
  onMoveNode,
  className,
}: GraphCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const vb = useMemo(() => boundsOf(graph), [graph]);
  const [drag, setDrag] = useState<{ id: NodeId; moved: boolean } | null>(null);
  const pos = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const mapMode = graph.nodes.some((n) => n.code);
  const outlinePath = useMemo(() => (graph.outline ? smoothPath(graph.outline) : ""), [graph.outline]);
  const unit = graph.unit ?? "";

  const pathEdges = useMemo(() => {
    const s = new Set<string>();
    const p = state?.path;
    if (p) for (let i = 0; i + 1 < p.length; i++) s.add(`${p[i]}|${p[i + 1]}`);
    return s;
  }, [state]);

  const toLocal = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return {
      x: vb.x + ((clientX - r.left) / Math.max(1, r.width)) * vb.w,
      y: vb.y + ((clientY - r.top) / Math.max(1, r.height)) * vb.h,
    };
  };

  const radiusOf = (id: NodeId) => (pos.get(id)?.code ? MAP_NODE_RADIUS : NODE_RADIUS);

  const onNodePointerDown = (e: ReactPointerEvent<SVGGElement>, id: NodeId) => {
    e.stopPropagation();
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id, moved: false });
  };

  const onNodePointerMove = (e: ReactPointerEvent<SVGGElement>, id: NodeId) => {
    if (!drag || drag.id !== id || !onMoveNode) return;
    const p = toLocal(e.clientX, e.clientY);
    if (!drag.moved) setDrag({ id, moved: true });
    const r = radiusOf(id);
    const x = Math.min(vb.x + vb.w - r, Math.max(vb.x + r, p.x));
    const y = Math.min(vb.y + vb.h - r, Math.max(vb.y + r, p.y));
    onMoveNode(id, x, y);
  };

  const onNodePointerUp = (e: ReactPointerEvent<SVGGElement>, id: NodeId) => {
    if (!interactive) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (drag && !drag.moved) onSelectNode?.(id);
    setDrag(null);
  };

  const nodeStyle = (id: NodeId) => {
    const inPath = !!state?.path?.includes(id);
    const isCurrent = !!state && state.current === id && !inPath;
    const isFrontier = !inPath && !!state?.frontier.has(id);
    const isVisited = !inPath && !!state?.visited.has(id);
    const isSecondary = !inPath && !isVisited && !!state?.visitedSecondary.has(id);
    const isStart = start === id;
    const isGoal = goal === id;
    let fill: string = COLORS.fillBase;
    let ring: string = COLORS.ringNone;
    let dashed = false;
    if (isFrontier) {
      fill = COLORS.fillFrontier;
      ring = COLORS.ringFrontier;
      dashed = true;
    }
    if (isSecondary) {
      fill = COLORS.fillSecondary;
      ring = COLORS.ringSecondary;
    }
    if (isVisited) {
      fill = COLORS.fillVisited;
      ring = COLORS.ringVisited;
    }
    if (isCurrent) {
      fill = COLORS.fillCurrent;
      ring = COLORS.ringCurrent;
    }
    if (isStart) fill = COLORS.fillStart;
    if (isGoal) fill = COLORS.fillGoal;
    if (inPath) {
      ring = COLORS.ringPath;
      fill = isStart ? COLORS.fillStart : isGoal ? COLORS.fillGoal : COLORS.fillPath;
    } else if (isStart && !isVisited && !isFrontier && !isSecondary && !isCurrent) ring = COLORS.startText;
    else if (isGoal && !isVisited && !isFrontier && !isSecondary && !isCurrent) ring = COLORS.goalText;
    const whiteText = fill === COLORS.fillStart || fill === COLORS.fillGoal || fill === COLORS.fillPath;
    return { fill, ring, dashed, text: whiteText ? "#ffffff" : "#1c1e24", inPath, isCurrent, isFrontier, isVisited, isSecondary };
  };

  const describe = (id: NodeId) => {
    const s = nodeStyle(id);
    const parts: string[] = [];
    if (s.inPath) parts.push("on the final route");
    else if (s.isCurrent) parts.push("being expanded");
    else if (s.isVisited) parts.push("visited");
    else if (s.isSecondary) parts.push("visited (backward search)");
    else if (s.isFrontier) parts.push("in frontier");
    else parts.push("unvisited");
    if (heuristicOf && showHeuristic) parts.push(`h = ${heuristicOf(id)}${unit ? ` ${unit}` : ""}`);
    return parts.join(" · ");
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      className={cn("block w-full select-none", className)}
      style={{ aspectRatio: `${vb.w} / ${vb.h}`, touchAction: interactive ? "none" : "auto" }}
      onClick={(e) => {
        if (interactive && onClickBackground && e.target === e.currentTarget) {
          const p = toLocal(e.clientX, e.clientY);
          onClickBackground(p.x, p.y);
        }
      }}
    >
      <defs>
        <marker id="gc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={COLORS.edge} />
        </marker>
        <marker id="gc-arrow-path" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={COLORS.path} />
        </marker>
      </defs>

      {/* Stylised state backdrop (geographic maps only) */}
      {graph.outline && outlinePath && (
        <g className="pointer-events-none">
          <path d={outlinePath} fill="rgba(28,30,36,0.10)" transform="translate(4 6)" />
          <path d={outlinePath} fill={COLORS.outlineFill} stroke={COLORS.outlineStroke} strokeWidth={2.5} strokeLinejoin="round" />
          {graph.mapLabels?.map((m, i) => (
            <text
              key={i}
              x={m.x}
              y={m.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={10.5}
              fontWeight={600}
              letterSpacing={1.2}
              fill="#8f8772"
              transform={m.rotate ? `rotate(${m.rotate} ${m.x} ${m.y})` : undefined}
              style={{ paintOrder: "stroke", stroke: HALO, strokeWidth: 3 }}
            >
              {m.text}
            </text>
          ))}
          {graph.outlineLabel && (
            <text x={vb.x + 14} y={vb.y + 22} fontSize={10.5} fontWeight={700} letterSpacing={1.6} fill="#8f8772">
              {graph.outlineLabel}
            </text>
          )}
        </g>
      )}

      {graph.edges.map((edge) => {
        const a = pos.get(edge.from);
        const b = pos.get(edge.to);
        if (!a || !b) return null;
        const inPath = pathEdges.has(`${edge.from}|${edge.to}`);
        const selected = selectedEdge === edge.id;
        const pending = !!pendingEdgeFrom && (edge.from === pendingEdgeFrom || edge.to === pendingEdgeFrom);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        let x1 = a.x;
        let y1 = a.y;
        let x2 = b.x;
        let y2 = b.y;
        if (graph.directed) {
          const d = len || 1;
          const ux = (x2 - x1) / d;
          const uy = (y2 - y1) / d;
          const ra = radiusOf(edge.from);
          const rb = radiusOf(edge.to);
          x1 += ux * (ra + 2);
          y1 += uy * (ra + 2);
          x2 -= ux * (rb + 11);
          y2 -= uy * (rb + 11);
        }
        const stroke = inPath || selected ? COLORS.path : COLORS.edge;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        // On dense maps, only label the longer edges so numbers do not pile up (hover shows all).
        const showLabel = showWeights && graph.weighted && (!mapMode || len >= 70);
        return (
          <g key={edge.id}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={stroke}
              strokeWidth={inPath ? (mapMode ? 5 : 6) : selected ? 4.5 : mapMode ? 2.25 : 3}
              strokeDasharray={selected ? "7 4" : undefined}
              opacity={pending ? 1 : 0.95}
              markerEnd={graph.directed ? `url(#${inPath || selected ? "gc-arrow-path" : "gc-arrow"})` : undefined}
              style={{ transition: "stroke .2s" }}
            >
              <title>
                {a.label} — {b.label}
                {graph.weighted ? ` · ${edge.weight}${unit ? ` ${unit}` : ""}` : ""}
              </title>
            </line>
            {showLabel && (
              <text
                x={mx}
                y={my}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={mapMode ? 10.5 : 13}
                fontWeight={inPath ? 700 : 600}
                fill={inPath ? COLORS.path : "#4a4e57"}
                className="pointer-events-none font-mono tnum"
                style={{ paintOrder: "stroke", stroke: HALO, strokeWidth: mapMode ? 4 : 5 }}
              >
                {edge.weight}
              </text>
            )}
          </g>
        );
      })}

      {interactive &&
        graph.edges.map((edge) => {
          const a = pos.get(edge.from);
          const b = pos.get(edge.to);
          if (!a || !b) return null;
          return (
            <line
              key={`hit-${edge.id}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="transparent"
              strokeWidth={20}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onClickEdge?.(edge);
              }}
            >
              <title>
                {a.label} — {b.label}
                {graph.weighted ? ` · ${edge.weight}${unit ? ` ${unit}` : ""}` : ""}
              </title>
            </line>
          );
        })}

      {graph.nodes.map((n) => {
        const s = nodeStyle(n.id);
        const selected = selectedNode === n.id;
        const pending = pendingEdgeFrom === n.id;
        const valueLabel = state?.nodeLabels[n.id] ?? (showHeuristic && heuristicOf ? `h=${heuristicOf(n.id)}` : "");
        const isStart = start === n.id;
        const isGoal = goal === n.id;
        const role = isStart ? "START" : isGoal ? "GOAL" : null;
        const roleColor = isStart ? COLORS.startText : COLORS.goalText;
        return (
          <g
            key={n.id}
            transform={`translate(${n.x} ${n.y})`}
            className={interactive ? "cursor-pointer" : "cursor-default"}
            onPointerDown={(e) => onNodePointerDown(e, n.id)}
            onPointerMove={(e) => onNodePointerMove(e, n.id)}
            onPointerUp={(e) => onNodePointerUp(e, n.id)}
            onPointerCancel={() => setDrag(null)}
          >
            <title>{`${n.label} · ${describe(n.id)}`}</title>
            {n.code ? (
              <>
                {s.isCurrent && <circle r={MAP_NODE_RADIUS + 6} fill="none" stroke={COLORS.ringFrontier} strokeWidth={3} className="pulse-ring" />}
                <circle
                  r={MAP_NODE_RADIUS}
                  fill={s.fill}
                  stroke={pending ? "#1c1e24" : s.ring}
                  strokeWidth={s.inPath ? 4 : 3}
                  strokeDasharray={s.dashed ? "5 4" : undefined}
                  style={{ transition: "fill .25s, stroke .25s" }}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  dy={0.5}
                  fontSize={12}
                  fontWeight={700}
                  letterSpacing={0.4}
                  fill={s.text}
                  className="pointer-events-none font-sans"
                >
                  {n.code}
                </text>
                {valueLabel && (
                  <text
                    y={-(MAP_NODE_RADIUS + 7)}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={600}
                    fill={s.inPath ? COLORS.ringPath : "#3b3f47"}
                    className="pointer-events-none font-mono tnum"
                    style={{ paintOrder: "stroke", stroke: HALO, strokeWidth: 4 }}
                  >
                    {valueLabel}
                  </text>
                )}
                {(() => {
                  const an = labelAnchor(n.labelPos, MAP_NODE_RADIUS, !!valueLabel);
                  return (
                    <text
                      x={an.x}
                      y={an.y}
                      textAnchor={an.anchor}
                      fontSize={11.5}
                      fontWeight={role ? 800 : 600}
                      fill={role ? roleColor : "#3b3f47"}
                      className="pointer-events-none font-sans"
                      style={{ paintOrder: "stroke", stroke: HALO, strokeWidth: 4 }}
                    >
                      {role ? `${role} · ${n.label}` : n.label}
                    </text>
                  );
                })()}
                {selected && (
                  <circle r={MAP_NODE_RADIUS + 8} fill="none" stroke={COLORS.path} strokeWidth={2} strokeDasharray="4 4" className="pointer-events-none" />
                )}
              </>
            ) : (
              <>
                {s.isCurrent && <circle r={NODE_RADIUS + 6} fill="none" stroke={COLORS.ringFrontier} strokeWidth={3} className="pulse-ring" />}
                <circle
                  r={NODE_RADIUS}
                  fill={s.fill}
                  stroke={pending ? "#1c1e24" : s.ring}
                  strokeWidth={s.inPath ? 4 : 3.5}
                  strokeDasharray={s.dashed ? "5 4" : undefined}
                  style={{ transition: "fill .25s, stroke .25s" }}
                />
                {role && (
                  <text
                    y={-NODE_RADIUS - 13}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    letterSpacing={1.6}
                    fill={roleColor}
                    className="pointer-events-none font-sans"
                  >
                    {role}
                  </text>
                )}
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  dy={1}
                  fontSize={n.label.length > 6 ? 12 : 14.5}
                  fontWeight={650}
                  fill={s.text}
                  className="pointer-events-none font-sans"
                >
                  {n.label}
                </text>
                {valueLabel && (
                  <text
                    y={NODE_RADIUS + 18}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    fill={s.inPath ? COLORS.ringPath : "#454a53"}
                    className="pointer-events-none font-mono tnum"
                    style={{ paintOrder: "stroke", stroke: HALO, strokeWidth: 4 }}
                  >
                    {valueLabel}
                  </text>
                )}
                {selected && (
                  <circle r={NODE_RADIUS + 10} fill="none" stroke={COLORS.path} strokeWidth={2} strokeDasharray="4 4" className="pointer-events-none" />
                )}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

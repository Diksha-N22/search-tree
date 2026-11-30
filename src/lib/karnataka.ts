import type { Graph, GraphEdge, GraphGeo, GraphNode, LabelPos, MapLabel, NodeId } from "./types";
import { haversineKm, makeProjector } from "./geo";

export interface District {
  id: NodeId;
  name: string;
  hq: string;
  lat: number;
  lon: number;
  code: string;
  labelPos: LabelPos;
  note?: string;
}

export interface Road {
  from: NodeId;
  to: NodeId;
  km: number;
}

/**
 * The 31 districts of Karnataka (alphabetical, as officially listed).
 * Coordinates are the district headquarters; Bengaluru Rural is placed at the
 * geographic centre of its district because its HQ (Bengaluru city) is shared
 * with Bengaluru Urban.
 */
export const KARNATAKA_DISTRICTS: District[] = [
  { id: "bengaluru_urban", name: "Bengaluru Urban", hq: "Bengaluru", lat: 12.97, lon: 77.59, code: "BU", labelPos: "br" },
  { id: "bengaluru_rural", name: "Bengaluru Rural", hq: "Bengaluru", lat: 13.25, lon: 77.52, code: "BR", labelPos: "bl", note: "placed at the district centre" },
  { id: "ramanagara", name: "Ramanagara", hq: "Ramanagara", lat: 12.72, lon: 77.28, code: "RM", labelPos: "l" },
  { id: "mysuru", name: "Mysuru", hq: "Mysuru", lat: 12.3, lon: 76.64, code: "MY", labelPos: "bl" },
  { id: "mandya", name: "Mandya", hq: "Mandya", lat: 12.52, lon: 76.89, code: "MD", labelPos: "r" },
  { id: "hassan", name: "Hassan", hq: "Hassan", lat: 13.0, lon: 76.1, code: "HS", labelPos: "a" },
  { id: "kodagu", name: "Kodagu", hq: "Madikeri", lat: 12.42, lon: 75.74, code: "KD", labelPos: "b" },
  { id: "chamarajanagar", name: "Chamarajanagar", hq: "Chamarajanagar", lat: 11.93, lon: 76.94, code: "CJ", labelPos: "b" },
  { id: "tumakuru", name: "Tumakuru", hq: "Tumakuru", lat: 13.34, lon: 77.1, code: "TU", labelPos: "l" },
  { id: "chikkaballapur", name: "Chikkaballapur", hq: "Chikkaballapur", lat: 13.44, lon: 77.73, code: "CB", labelPos: "a" },
  { id: "kolar", name: "Kolar", hq: "Kolar", lat: 13.14, lon: 78.13, code: "KL", labelPos: "r" },
  { id: "chitradurga", name: "Chitradurga", hq: "Chitradurga", lat: 14.23, lon: 76.4, code: "CT", labelPos: "r" },
  { id: "davanagere", name: "Davanagere", hq: "Davanagere", lat: 14.46, lon: 75.92, code: "DV", labelPos: "l" },
  { id: "shivamogga", name: "Shivamogga", hq: "Shivamogga", lat: 13.93, lon: 75.57, code: "SH", labelPos: "r" },
  { id: "udupi", name: "Udupi", hq: "Udupi", lat: 13.34, lon: 74.74, code: "UP", labelPos: "l" },
  { id: "dakshina_kannada", name: "Dakshina Kannada", hq: "Mangaluru", lat: 12.91, lon: 74.86, code: "DK", labelPos: "l" },
  { id: "uttara_kannada", name: "Uttara Kannada", hq: "Karwar", lat: 14.81, lon: 74.1, code: "UK", labelPos: "r" },
  { id: "belagavi", name: "Belagavi", hq: "Belagavi", lat: 15.85, lon: 74.5, code: "BG", labelPos: "l" },
  { id: "dharwad", name: "Dharwad", hq: "Dharwad", lat: 15.46, lon: 75.01, code: "DH", labelPos: "a" },
  { id: "gadag", name: "Gadag", hq: "Gadag", lat: 15.43, lon: 75.63, code: "GD", labelPos: "r" },
  { id: "haveri", name: "Haveri", hq: "Haveri", lat: 14.79, lon: 75.14, code: "HV", labelPos: "r" },
  { id: "vijayapura", name: "Vijayapura", hq: "Vijayapura", lat: 16.83, lon: 75.71, code: "VP", labelPos: "r" },
  { id: "bagalkote", name: "Bagalkote", hq: "Bagalkote", lat: 16.18, lon: 75.69, code: "BK", labelPos: "r" },
  { id: "kalaburagi", name: "Kalaburagi", hq: "Kalaburagi", lat: 17.35, lon: 76.85, code: "KG", labelPos: "l" },
  { id: "bidar", name: "Bidar", hq: "Bidar", lat: 17.91, lon: 77.51, code: "BD", labelPos: "r" },
  { id: "yadgir", name: "Yadgir", hq: "Yadgir", lat: 16.77, lon: 77.14, code: "YG", labelPos: "r" },
  { id: "raichur", name: "Raichur", hq: "Raichur", lat: 16.21, lon: 77.35, code: "RC", labelPos: "r" },
  { id: "koppal", name: "Koppal", hq: "Koppal", lat: 15.34, lon: 76.15, code: "KP", labelPos: "r" },
  { id: "ballari", name: "Ballari", hq: "Ballari", lat: 15.14, lon: 76.92, code: "BL", labelPos: "r" },
  { id: "vijayanagara", name: "Vijayanagara", hq: "Hosapete", lat: 15.27, lon: 76.39, code: "VJ", labelPos: "b" },
  { id: "chikkamagaluru", name: "Chikkamagaluru", hq: "Chikkamagaluru", lat: 13.32, lon: 75.78, code: "CM", labelPos: "b" },
];

/**
 * Approximate road distances (km) between neighbouring district headquarters,
 * following the major state / national highway corridors. Values are rounded
 * estimates for teaching purposes; the graph builder guarantees they are never
 * below the straight-line distance so the geographic heuristic stays admissible.
 */
export const KARNATAKA_ROADS: Road[] = [
  { from: "bengaluru_urban", to: "ramanagara", km: 55 },
  { from: "bengaluru_urban", to: "mandya", km: 100 },
  { from: "bengaluru_urban", to: "chamarajanagar", km: 165 },
  { from: "bengaluru_urban", to: "tumakuru", km: 72 },
  { from: "bengaluru_urban", to: "chikkaballapur", km: 60 },
  { from: "bengaluru_urban", to: "kolar", km: 70 },
  { from: "bengaluru_urban", to: "bengaluru_rural", km: 35 },
  { from: "bengaluru_rural", to: "tumakuru", km: 65 },
  { from: "bengaluru_rural", to: "chikkaballapur", km: 60 },
  { from: "ramanagara", to: "mandya", km: 52 },
  { from: "mandya", to: "mysuru", km: 45 },
  { from: "mandya", to: "chamarajanagar", km: 72 },
  { from: "mandya", to: "hassan", km: 115 },
  { from: "mysuru", to: "hassan", km: 130 },
  { from: "mysuru", to: "kodagu", km: 120 },
  { from: "mysuru", to: "chamarajanagar", km: 65 },
  { from: "hassan", to: "kodagu", km: 110 },
  { from: "hassan", to: "chikkamagaluru", km: 60 },
  { from: "hassan", to: "tumakuru", km: 175 },
  { from: "hassan", to: "shivamogga", km: 125 },
  { from: "hassan", to: "dakshina_kannada", km: 165 },
  { from: "kodagu", to: "dakshina_kannada", km: 135 },
  { from: "tumakuru", to: "chitradurga", km: 140 },
  { from: "chikkaballapur", to: "kolar", km: 70 },
  { from: "chitradurga", to: "davanagere", km: 130 },
  { from: "chitradurga", to: "vijayanagara", km: 150 },
  { from: "davanagere", to: "haveri", km: 100 },
  { from: "davanagere", to: "shivamogga", km: 100 },
  { from: "davanagere", to: "vijayanagara", km: 135 },
  { from: "shivamogga", to: "chikkamagaluru", km: 90 },
  { from: "shivamogga", to: "udupi", km: 150 },
  { from: "shivamogga", to: "uttara_kannada", km: 240 },
  { from: "shivamogga", to: "haveri", km: 130 },
  { from: "udupi", to: "dakshina_kannada", km: 60 },
  { from: "udupi", to: "uttara_kannada", km: 240 },
  { from: "dharwad", to: "uttara_kannada", km: 165 },
  { from: "dharwad", to: "belagavi", km: 80 },
  { from: "dharwad", to: "haveri", km: 105 },
  { from: "dharwad", to: "gadag", km: 80 },
  { from: "belagavi", to: "uttara_kannada", km: 170 },
  { from: "belagavi", to: "bagalkote", km: 150 },
  { from: "gadag", to: "haveri", km: 100 },
  { from: "gadag", to: "koppal", km: 90 },
  { from: "gadag", to: "vijayanagara", km: 110 },
  { from: "gadag", to: "bagalkote", km: 95 },
  { from: "bagalkote", to: "vijayapura", km: 110 },
  { from: "vijayapura", to: "kalaburagi", km: 165 },
  { from: "kalaburagi", to: "yadgir", km: 90 },
  { from: "kalaburagi", to: "bidar", km: 120 },
  { from: "yadgir", to: "raichur", km: 90 },
  { from: "raichur", to: "ballari", km: 160 },
  { from: "raichur", to: "koppal", km: 170 },
  { from: "koppal", to: "vijayanagara", km: 80 },
  { from: "ballari", to: "vijayanagara", km: 80 },
];

/** Stylised, approximate boundary of Karnataka (lat, lon), clockwise from the north-west. */
const OUTLINE_LATLON: [number, number][] = [
  [16.55, 74.45], [16.85, 74.95], [17.0, 75.25], [16.95, 75.45], [17.15, 75.7], [17.35, 75.95],
  [17.55, 76.35], [17.75, 76.7], [18.0, 77.05], [18.15, 77.35], [18.05, 77.75], [17.85, 78.05],
  [17.55, 78.0], [17.3, 77.85], [17.0, 77.75], [16.6, 77.9], [16.25, 77.9], [16.0, 77.65],
  [15.8, 77.5], [15.5, 77.65], [15.2, 77.7], [14.9, 77.5], [14.6, 77.1], [14.3, 76.85],
  [13.95, 77.1], [13.8, 77.55], [13.7, 78.15], [13.2, 78.4], [12.95, 78.45], [12.65, 78.25],
  [12.4, 77.9], [12.2, 77.6], [11.95, 77.35], [11.75, 77.1], [11.65, 76.85], [11.75, 76.45],
  [11.85, 76.1], [12.0, 76.0], [12.1, 75.85], [12.25, 75.6], [12.45, 75.1], [12.55, 74.95],
  [12.9, 74.8], [13.3, 74.75], [13.6, 74.65], [13.95, 74.5], [14.3, 74.45], [14.5, 74.35],
  [14.65, 74.25], [14.82, 74.08], [14.95, 74.05], [15.2, 74.25], [15.55, 74.35], [15.7, 74.5],
  [16.0, 74.3], [16.2, 74.45],
];

const NEIGHBOURS: { lat: number; lon: number; text: string; rotate?: number }[] = [
  { lat: 15.3, lon: 73.9, text: "GOA" },
  { lat: 17.35, lon: 74.95, text: "MAHARASHTRA" },
  { lat: 17.6, lon: 78.55, text: "TELANGANA" },
  { lat: 15.4, lon: 78.3, text: "ANDHRA PRADESH", rotate: 90 },
  { lat: 12.1, lon: 78.15, text: "TAMIL NADU" },
  { lat: 11.6, lon: 75.5, text: "KERALA" },
  { lat: 13.7, lon: 73.95, text: "Arabian Sea", rotate: -72 },
];

const project = makeProjector({ latTop: 18.5, lonLeft: 73.4, scale: 1.3, refLat: 15 });

export const KARNATAKA_GRAPH_NAME = "Karnataka districts";

export const KARNATAKA_DISTRICT_NAMES: string[] = KARNATAKA_DISTRICTS.map((d) => d.name);

export const KARNATAKA_DISTRICT_OPTIONS = KARNATAKA_DISTRICTS.map((d) => ({ value: d.id, label: d.name }));

export const KARNATAKA_GRAPH: Graph = (() => {
  const geo: Record<NodeId, GraphGeo> = {};
  const nodes: GraphNode[] = KARNATAKA_DISTRICTS.map((d) => {
    geo[d.id] = { lat: d.lat, lon: d.lon };
    const p = project(d.lat, d.lon);
    return { id: d.id, label: d.name, code: d.code, labelPos: d.labelPos, x: Math.round(p.x), y: Math.round(p.y) };
  });
  const edges: GraphEdge[] = KARNATAKA_ROADS.map((r) => {
    const straight = Math.ceil(haversineKm(geo[r.from], geo[r.to]));
    // A road can never be shorter than the straight line — keep the estimate physically consistent.
    const weight = Math.max(r.km, straight);
    return { id: `${r.from}|${r.to}`, from: r.from, to: r.to, weight };
  });
  const outline = OUTLINE_LATLON.map(([lat, lon]) => {
    const p = project(lat, lon);
    return { x: Math.round(p.x), y: Math.round(p.y) };
  });
  const mapLabels: MapLabel[] = NEIGHBOURS.map((n) => {
    const p = project(n.lat, n.lon);
    return { x: Math.round(p.x), y: Math.round(p.y), text: n.text, rotate: n.rotate };
  });
  return {
    name: KARNATAKA_GRAPH_NAME,
    description:
      "All 31 districts of Karnataka connected by major road corridors. Edge weights are approximate road distances in km; " +
      "Greedy and A* use the great-circle distance between district headquarters as the heuristic.",
    directed: false,
    weighted: true,
    heuristicMode: "distance",
    nodes,
    edges,
    heuristics: {},
    defaultStart: "bengaluru_urban",
    defaultGoal: "belagavi",
    unit: "km",
    noun: "district",
    sampleKey: "karnataka",
    geo,
    outline,
    outlineLabel: "KARNATAKA · 31 DISTRICTS",
    mapLabels,
    pxPerKm: 1.3,
  };
})();

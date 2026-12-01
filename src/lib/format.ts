export function formatInt(v: number): string {
  return Number.isFinite(v) ? v.toLocaleString("en-US") : "—";
}

export function formatMicros(v?: number): string {
  if (v === undefined || !Number.isFinite(v)) return "—";
  return v >= 1000 ? `${(v / 1000).toFixed(2)} ms` : `${v.toFixed(1)} µs`;
}

export function formatCost(v: number): string {
  return Number.isInteger(v) ? formatInt(v) : v.toFixed(1);
}

/** Cost with its unit, e.g. "525 km" when the graph is geographic. */
export function formatDistance(v: number, unit?: string): string {
  return unit ? `${formatCost(v)} ${unit}` : formatCost(v);
}

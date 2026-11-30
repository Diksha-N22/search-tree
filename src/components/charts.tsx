import { useState } from "react";
import { cn } from "../utils/cn";

export interface BarDatum {
  key: string;
  label: string;
  value: number | null;
  color: string;
  detail?: string;
}

function niceMax(m: number): number {
  if (m <= 0) return 1;
  const exp = Math.floor(Math.log10(m));
  const f = m / 10 ** exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * 10 ** exp;
}

export function BarChart({
  title,
  subtitle,
  data,
  format,
  tickFormat,
  best,
  height = 250,
}: {
  title: string;
  subtitle?: string;
  data: BarDatum[];
  format: (v: number) => string;
  tickFormat?: (v: number) => string;
  best?: "min" | "max";
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = height;
  const padL = 62;
  const padR = 16;
  const padT = 30;
  const padB = 52;
  const maxV = niceMax(Math.max(0, ...data.map((d) => d.value ?? 0)));
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.min(44, slot * 0.62);
  const yOf = (v: number) => padT + plotH - (v / maxV) * plotH;
  const valid = data.filter((d) => d.value !== null);
  let bestIdx: number | null = null;
  if (best && valid.length > 1) {
    const target = best === "min" ? Math.min(...valid.map((d) => d.value!)) : Math.max(...valid.map((d) => d.value!));
    bestIdx = data.findIndex((d) => d.value === target);
  }
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxV);
  const tf = tickFormat ?? format;
  const hovered = hover !== null ? data[hover] : null;

  return (
    <figure className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <figcaption>
        <div className="font-display text-[18px] text-ink">{title}</div>
        {subtitle && <div className="text-xs text-muted">{subtitle}</div>}
      </figcaption>
      <div className="relative mt-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" style={{ aspectRatio: `${W} / ${H}` }}>
          <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#cbc3b3" strokeWidth="2" />
            </pattern>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={yOf(t)} y2={yOf(t)} stroke="#e3ddd1" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={padL - 8} y={yOf(t)} textAnchor="end" dominantBaseline="central" fontSize={11} fill="#61656e" className="tnum">
                {tf(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = padL + slot * i + slot / 2;
            const v = d.value;
            const isBest = bestIdx === i;
            const isHover = hover === i;
            const baseY = padT + plotH;
            const barH = v === null ? 0 : Math.max(2, baseY - yOf(v));
            return (
              <g key={d.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={padL + slot * i} y={padT} width={slot} height={plotH} fill="transparent" />
                {v === null ? (
                  <rect x={cx - barW / 2} y={baseY - 10} width={barW} height={10} fill="url(#hatch)" stroke="#cbc3b3" strokeDasharray="3 3" />
                ) : (
                  <rect
                    x={cx - barW / 2}
                    y={yOf(v)}
                    width={barW}
                    height={barH}
                    rx={4}
                    fill={d.color}
                    opacity={hover !== null && !isHover && !isBest ? 0.55 : 1}
                    style={{ transition: "opacity .15s" }}
                  />
                )}
                {isBest && (
                  <text x={cx} y={(v === null ? baseY - 10 : yOf(v)) - 8} textAnchor="middle" fontSize={13} fill="#a06a0c">
                    ★
                  </text>
                )}
                {(isHover || isBest) && v !== null && (
                  <text x={cx} y={yOf(v) - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="#1c1e24" className="tnum">
                    {format(v)}
                  </text>
                )}
                <text
                  x={cx}
                  y={H - 30}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={isHover || isBest ? 700 : 500}
                  fill={isHover || isBest ? "#1c1e24" : "#454a53"}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
        {hovered && (
          <div
            className="pointer-events-none absolute z-10 max-w-[220px] rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop"
            style={{ left: `${((padL + slot * (hover ?? 0) + slot / 2) / W) * 100}%`, top: `${(padT / H) * 100}%`, transform: "translate(-50%, 0)" }}
          >
            <div className="font-semibold text-ink">{hovered.detail ?? hovered.label}</div>
            <div className="tnum mt-0.5 text-ink-2">
              {hovered.value === null ? "no path found" : format(hovered.value)}
            </div>
          </div>
        )}
      </div>
    </figure>
  );
}

export function HBar({ value, max, color, className }: { value: number; max: number; color: string; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={cn("h-2 w-24 overflow-hidden rounded-full bg-paper-2", className)}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Sparkline({ values, color, width = 120, height = 28 }: { values: number[]; color: string; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${height - (v / max) * (height - 4) - 2}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

import { cn } from "../utils/cn";
import type { AlgorithmInfo } from "../lib/explanations";
import { Badge } from "./ui";
import { Icon } from "./icons";

export function AlgorithmCard({ info }: { info: AlgorithmInfo }) {
  const tone = info.category === "informed" ? "rust" : "steel";
  return (
    <a
      href={`#/algo/${info.id}`}
      className="group relative flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-pop"
    >
      <span className={cn("absolute inset-y-0 left-0 w-1 rounded-r", tone === "rust" ? "bg-rust" : "bg-steel")} />
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-xs text-muted">{info.number}</span>
        <Badge tone={tone}>{info.category === "informed" ? "Informed" : "Uninformed"}</Badge>
      </div>
      <h3 className="mt-2 font-display text-[20px] leading-tight text-ink">{info.name}</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-2">{info.tagline}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <Badge>Time {info.timeComplexity}</Badge>
        <Badge>Space {info.spaceComplexity}</Badge>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-sm">
        <span className="flex min-w-0 items-center gap-1.5 text-muted">
          {info.optimalKey === "yes" ? (
            <Icon.Check width={16} height={16} className="shrink-0 text-emerald" />
          ) : info.optimalKey === "unit" ? (
            <span className="shrink-0 text-xs font-bold text-honey-2">≈</span>
          ) : (
            <Icon.X width={16} height={16} className="shrink-0 text-coral" />
          )}
          <span className="truncate">{info.optimal}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-2 opacity-80 transition-opacity group-hover:opacity-100">
          Open <Icon.ArrowRight width={14} height={14} />
        </span>
      </div>
    </a>
  );
}

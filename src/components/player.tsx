import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AlgorithmId, Graph, NodeId, SearchResult, Step, VisualState } from "../lib/types";
export type { AlgorithmId };
import { ALGORITHMS } from "../lib/explanations";
import { categoryOf } from "../lib/algorithms/core";
import { COLORS, GraphCanvas } from "./GraphCanvas";
import { Icon } from "./icons";
import { Badge, Button, Chip, LegendDot, Toggle } from "./ui";
import { cn } from "../utils/cn";

export const SPEEDS = [
  { label: "Slow", ms: 1000 },
  { label: "Normal", ms: 600 },
  { label: "Fast", ms: 300 },
];

export interface Playback {
  index: number;
  setIndex: (i: number) => void;
  playing: boolean;
  setPlaying: (v: boolean) => void;
  toggle: () => void;
  next: () => void;
  back: () => void;
  reset: () => void;
  end: () => void;
  speedIdx: number;
  setSpeedIdx: (i: number) => void;
  atEnd: boolean;
  count: number;
}

export function usePlayback(result: SearchResult | null, autoLoop = false, autoplay = true): Playback {
  const count = result?.steps.length ?? 0;
  const last = Math.max(0, count - 1);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [speedIdx, setSpeedIdx] = useState(1);

  useEffect(() => {
    setIndex(0);
    setPlaying(autoplay);
  }, [result, autoplay]);

  useEffect(() => {
    if (!playing || count === 0) return;
    if (index >= last) {
      if (autoLoop) {
        const t = setTimeout(() => setIndex(0), 1800);
        return () => clearTimeout(t);
      }
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndex((i) => (i >= last ? i : i + 1)), SPEEDS[speedIdx].ms);
    return () => clearTimeout(t);
  }, [playing, index, last, speedIdx, autoLoop, count]);

  return useMemo<Playback>(
    () => ({
      index,
      setIndex,
      playing,
      setPlaying,
      toggle: () => {
        if (playing) setPlaying(false);
        else if (index >= last) {
          setIndex(0);
          setPlaying(true);
        } else setPlaying(true);
      },
      next: () => {
        setPlaying(false);
        setIndex((i) => Math.min(i + 1, last));
      },
      back: () => {
        setPlaying(false);
        setIndex((i) => Math.max(i - 1, 0));
      },
      reset: () => {
        setPlaying(false);
        setIndex(0);
      },
      end: () => {
        setPlaying(false);
        setIndex(last);
      },
      speedIdx,
      setSpeedIdx,
      atEnd: count === 0 || index >= last,
      count,
    }),
    [index, playing, speedIdx, last, count],
  );
}

export function stepToVisual(step: Step): VisualState {
  return {
    visited: new Set(step.visited),
    visitedSecondary: new Set(step.visitedSecondary),
    frontier: new Set(step.frontier),
    current: step.current,
    path: step.path,
    nodeLabels: step.nodeLabels,
  };
}

export function CanvasFrame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("dot-grid overflow-hidden rounded-lg border border-line", className)}>{children}</div>;
}

export function PlayerControls({ pb, extra }: { pb: Playback; extra?: ReactNode }) {
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      pb.toggle();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      pb.next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      pb.back();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      pb.reset();
    } else if (e.key === "End") {
      e.preventDefault();
      pb.end();
    }
  };
  const empty = pb.count === 0;
  return (
    <div
      tabIndex={0}
      onKeyDown={onKey}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Button variant="ghost" size="sm" onClick={pb.reset} disabled={empty || pb.index === 0} title="Reset (R)" aria-label="Reset">
        <Icon.Reset width={16} height={16} />
      </Button>
      <Button variant="ghost" size="sm" onClick={pb.back} disabled={empty || pb.index === 0} title="Step back (←)" aria-label="Step back">
        <Icon.StepBack width={16} height={16} />
      </Button>
      <Button
        size="sm"
        onClick={pb.toggle}
        disabled={empty}
        className={cn("w-[92px]", pb.playing ? "bg-brand-2" : "")}
        title="Play / pause (Space)"
      >
        {pb.playing ? <Icon.Pause width={15} height={15} /> : <Icon.Play width={15} height={15} />}
        {pb.playing ? "Pause" : pb.atEnd ? "Replay" : "Play"}
      </Button>
      <Button variant="ghost" size="sm" onClick={pb.next} disabled={empty || pb.atEnd} title="Step forward (→)" aria-label="Step forward">
        <Icon.StepForward width={16} height={16} />
      </Button>
      <Button variant="ghost" size="sm" onClick={pb.end} disabled={empty || pb.atEnd} title="Skip to final path (End)" aria-label="Skip to end">
        <Icon.SkipEnd width={16} height={16} />
      </Button>
      <div className="mx-1 hidden h-6 w-px bg-line sm:block" />
      <div className="flex items-center rounded-md bg-paper-2 p-0.5" role="group" aria-label="Speed">
        {SPEEDS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            onClick={() => pb.setSpeedIdx(i)}
            className={cn(
              "h-6 cursor-pointer rounded px-2 text-[11px] font-medium transition-colors",
              pb.speedIdx === i ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-3">
        {extra}
        <span className="tnum text-xs text-muted">
          {empty ? "no steps" : (
            <>
              Step <span className="font-semibold text-ink">{pb.index + 1}</span> / {pb.count}
            </>
          )}
        </span>
      </div>
    </div>
  );
}

export function StepInfo({ step, algorithm, labelOf }: { step: Step; algorithm: AlgorithmId; labelOf: (id: NodeId) => string }) {
  const info = ALGORITHMS[algorithm];
  const show = (list: NodeId[] | undefined, max = 12) => {
    if (!list) return null;
    const visible = list.slice(0, max);
    return (
      <span className="flex flex-wrap items-center gap-1">
        {visible.length === 0 && <span className="text-muted">empty</span>}
        {visible.map((n, i) => (
          <Chip key={`${n}-${i}`} tone={step.direction && i === 0 && step.current === n ? "brand" : "neutral"} className="h-6 px-1.5 text-xs">
            {labelOf(n)}
          </Chip>
        ))}
        {list.length > max && <span className="text-muted">+{list.length - max} more</span>}
      </span>
    );
  };
  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {step.action === "start" && <Badge tone="steel">Start</Badge>}
        {step.action === "iterate" && <Badge tone="honey">Iteration {step.iteration}</Badge>}
        {step.action === "expand" && <Badge tone="honey">Expand</Badge>}
        {step.action === "goal" && <Badge tone="emerald">Goal</Badge>}
        {step.action === "cutoff" && <Badge tone="coral">Cutoff</Badge>}
        {step.action === "fail" && <Badge tone="coral">Stop</Badge>}
        {step.depth !== undefined && step.action !== "iterate" && <Badge>depth {step.depth}</Badge>}
        {step.iteration !== undefined && step.action !== "iterate" && <Badge>L = {step.iteration}</Badge>}
        {step.direction && (
          <Badge tone={step.direction === "forward" ? "steel" : "emerald"}>{step.direction} search</Badge>
        )}
        <p className="min-w-0 flex-1 text-sm text-ink">{step.message}</p>
      </div>
      <div className="flex flex-wrap items-start gap-2 text-xs">
        <span className="mt-1 shrink-0 font-semibold tracking-wide text-muted uppercase">{info.frontierName}</span>
        {show(step.frontier)}
        {step.frontierSecondary && (
          <>
            <span className="mt-1 shrink-0 font-semibold tracking-wide text-muted uppercase">backward</span>
            {show(step.frontierSecondary)}
          </>
        )}
      </div>
    </div>
  );
}

export function Legend({ bidirectional }: { bidirectional?: boolean }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
      <LegendDot color={COLORS.fillStart} label="Start" />
      <LegendDot color={COLORS.fillGoal} label="Goal" />
      <LegendDot color={COLORS.fillFrontier} label="Frontier" dashed />
      <LegendDot color={COLORS.fillVisited} label="Visited" />
      {bidirectional && <LegendDot color={COLORS.fillSecondary} label="Visited (backward)" />}
      <LegendDot color={COLORS.fillCurrent} label="Current" />
      <LegendDot color={COLORS.fillPath} label="Final path" />
    </div>
  );
}

export function OrderStrip({ steps, index, onSelect, labelOf }: { steps: Step[]; index: number; onSelect: (i: number) => void; labelOf: (id: NodeId) => string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {steps.map((s, i) => {
        if (s.action === "iterate") {
          return (
            <span key={i} className="mx-1 font-mono text-[11px] text-muted">
              L={s.iteration}
            </span>
          );
        }
        if (!s.current || !(s.action === "expand" || s.action === "goal" || s.action === "cutoff")) return null;
        const tone =
          i === index
            ? "border-ink bg-ink text-white"
            : s.action === "goal"
              ? "border-brand bg-brand-soft text-brand-2"
              : s.action === "cutoff"
                ? "border-coral bg-coral-soft text-coral-2"
                : i < index
                  ? "border-honey bg-honey-soft text-honey-2"
                  : "border-line-2 bg-surface text-ink-2";
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(i)}
            title={`Step ${i + 1}: ${s.message}`}
            className={cn(
              "h-7 min-w-7 cursor-pointer rounded-md border px-1.5 font-mono text-xs font-medium transition-colors hover:border-ink",
              tone,
            )}
          >
            {labelOf(s.current)}
          </button>
        );
      })}
    </div>
  );
}

export function StepLog({ steps, index, onSelect, labelOf }: { steps: Step[]; index: number; onSelect: (i: number) => void; labelOf: (id: NodeId) => string }) {
  const currentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest" });
  }, [index]);
  const icon = (a: Step["action"]) =>
    a === "start" ? "▶" : a === "iterate" ? "↻" : a === "goal" ? "★" : a === "cutoff" ? "✂" : a === "fail" ? "■" : "•";
  return (
    <div className="max-h-[360px] overflow-y-auto rounded-lg border border-line bg-surface-2 text-sm">
      {steps.map((s, i) => (
        <div
          key={i}
          ref={i === index ? currentRef : undefined}
          onClick={() => onSelect(i)}
          className={cn(
            "flex cursor-pointer gap-3 border-b border-line px-3 py-2 transition-colors last:border-b-0",
            i === index ? "bg-honey-soft" : "hover:bg-paper-2",
          )}
        >
          <span className="tnum w-8 shrink-0 pt-0.5 text-right font-mono text-xs text-muted">{i + 1}</span>
          <span
            className={cn(
              "w-5 shrink-0 pt-0.5 text-center text-xs",
              s.action === "goal" ? "text-brand" : s.action === "cutoff" || s.action === "fail" ? "text-coral" : "text-muted",
            )}
          >
            {icon(s.action)}
          </span>
          <span className="min-w-0 flex-1 text-ink-2">
            {s.message}
            {s.iteration !== undefined && s.action !== "iterate" && (
              <span className="ml-2 font-mono text-[11px] text-muted">iter {s.iteration}</span>
            )}
          </span>
          {s.current && <span className="hidden shrink-0 font-mono text-xs text-muted sm:block">{labelOf(s.current)}</span>}
        </div>
      ))}
    </div>
  );
}

export function SearchPlayer({
  graph,
  result,
  heuristicOf,
  autoLoop = false,
  hideControls = false,
  labelOf,
  className,
  start,
  goal,
}: {
  graph: Graph;
  result: SearchResult;
  heuristicOf?: (id: NodeId) => number;
  autoLoop?: boolean;
  hideControls?: boolean;
  labelOf: (id: NodeId) => string;
  className?: string;
  start?: NodeId | null;
  goal?: NodeId | null;
}) {
  const pb = usePlayback(result, autoLoop, true);
  const informed = categoryOf(result.algorithm) === "informed";
  const [showH, setShowH] = useState(informed);
  const steps = result.steps;
  const step = steps[Math.min(pb.index, Math.max(0, steps.length - 1))];
  const visual = useMemo(() => (step ? stepToVisual(step) : null), [step]);
  const bidirectional = result.algorithm === "bidirectional";

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <CanvasFrame className={graph.outline ? "mx-auto max-w-[720px]" : undefined}>
        <GraphCanvas
          graph={graph}
          state={visual}
          start={start ?? graph.defaultStart ?? null}
          goal={goal ?? graph.defaultGoal ?? null}
          showHeuristic={informed && showH}
          heuristicOf={heuristicOf}
        />
      </CanvasFrame>
      {step && (
        <div className="min-h-[52px]">
          <StepInfo step={step} algorithm={result.algorithm} labelOf={labelOf} />
        </div>
      )}
      {!hideControls && (
        <PlayerControls
          pb={pb}
          extra={
            informed && heuristicOf ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-2">
                <input type="checkbox" checked={showH} onChange={(e) => setShowH(e.target.checked)} className="accent-[#136f63]" />
                show h(n)
              </label>
            ) : undefined
          }
        />
      )}
      <Legend bidirectional={bidirectional} />
      {!hideControls && steps.length > 0 && <OrderStrip steps={steps} index={pb.index} onSelect={pb.setIndex} labelOf={labelOf} />}
    </div>
  );
}

export { Toggle };

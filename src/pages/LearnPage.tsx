import { useMemo } from "react";
import type { AlgorithmId } from "../lib/types";
import { ALGORITHMS, ALGORITHM_LIST } from "../lib/explanations";
import { ALGORITHM_IDS, INFORMED_IDS, UNINFORMED_IDS } from "../lib/algorithms/core";
import { makeProblem, runAlgorithm, heuristicValue } from "../lib/algorithms";
import { TINY_EXAMPLE } from "../lib/samples";
import { SearchPlayer } from "../components/player";
import { Badge, buttonClass } from "../components/ui";
import { Icon } from "../components/icons";
import { cn } from "../utils/cn";

const SECTION = "mt-9 first:mt-0";

function Heading({ children }: { children: string }) {
  return <h2 className="mb-3 font-display text-[24px] text-ink">{children}</h2>;
}

export function LearnPage({ id }: { id: AlgorithmId | null }) {
  const current: AlgorithmId = id ?? "bfs";
  const info = ALGORITHMS[current];
  const example = useMemo(() => runAlgorithm(current, makeProblem(TINY_EXAMPLE, "S", "G", 3, true)), [current]);
  const idx = ALGORITHM_IDS.indexOf(current);
  const prev = ALGORITHM_IDS[idx - 1];
  const next = ALGORITHM_IDS[idx + 1];

  return (
    <div className="fade-in grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="mb-2 flex items-center gap-2 px-2 text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
          <Icon.Book width={14} height={14} /> Learn Search Algorithms
        </div>
        {(
          [
            { title: "Uninformed", ids: UNINFORMED_IDS, dot: "bg-steel" },
            { title: "Informed", ids: INFORMED_IDS, dot: "bg-rust" },
          ] as const
        ).map((g) => (
          <div key={g.title} className="mb-3">
            <div className="mb-1 flex items-center gap-2 px-2 text-xs font-medium text-muted">
              <span className={cn("h-2 w-2 rounded-full", g.dot)} /> {g.title}
            </div>
            {g.ids.map((aid) => (
              <a
                key={aid}
                href={`#/learn/${aid}`}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
                  aid === current ? "bg-surface font-semibold text-brand-2 shadow-sm" : "text-ink-2 hover:bg-paper-2 hover:text-ink",
                )}
              >
                <span className="w-5 font-mono text-[11px] text-muted">{ALGORITHMS[aid].number}</span>
                <span className="flex-1 truncate">{ALGORITHMS[aid].short}</span>
              </a>
            ))}
          </div>
        ))}
        <div className="mt-4 rounded-lg border border-line bg-surface p-3 text-xs text-muted">
          Beginner-friendly explanations for all {ALGORITHM_LIST.length} algorithms, each with a live example computed by the real algorithm.
        </div>
      </aside>

      <article className="max-w-3xl space-y-0">
        <header>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Badge tone={info.category === "informed" ? "rust" : "steel"}>{info.category === "informed" ? "Informed" : "Uninformed"}</Badge>
            <span>
              Lesson {info.number} of 08 · {info.frontierName}
            </span>
          </div>
          <h1 className="mt-2 text-[32px] leading-tight sm:text-[38px]">{info.name}</h1>
          <p className="mt-2 text-[16px] text-ink-2">{info.tagline}</p>
        </header>

        <section className={SECTION}>
          <Heading>In plain English</Heading>
          <blockquote className="border-l-4 border-brand bg-brand-soft/50 px-5 py-4 font-display text-[19px] leading-relaxed text-ink">{info.plainEnglish}</blockquote>
        </section>

        <section className={SECTION}>
          <Heading>How it works, step by step</Heading>
          <ol className="space-y-2.5">
            {info.howItWorks.map((s, i) => (
              <li key={s} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand font-mono text-xs font-semibold text-white">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={SECTION}>
          <Heading>A tiny example</Heading>
          <p className="mb-3 text-sm text-ink-2">
            The graph below (S → G, manual heuristic shown under each node{info.id === "dls" ? ", depth limit 3" : ""}) is searched by the real {info.short} implementation — press play to
            watch it explore.
          </p>
          <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
            <SearchPlayer
              graph={TINY_EXAMPLE}
              result={example}
              heuristicOf={(n) => heuristicValue(TINY_EXAMPLE, "G", n)}
              labelOf={(n) => n}
              start="S"
              goal="G"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Result:</span>
            {example.found ? (
              <>
                <span className="font-mono text-ink">{example.path.join(" → ")}</span>
                <Badge tone="honey">cost {example.pathCost}</Badge>
                <Badge tone="steel">{example.pathLength} edges</Badge>
                <Badge tone="neutral">{example.nodesVisited} nodes visited</Badge>
              </>
            ) : (
              <Badge tone="coral">{example.reason}</Badge>
            )}
          </div>
        </section>

        <section className={SECTION}>
          <Heading>Where it is used in the real world</Heading>
          <div className="grid gap-3 sm:grid-cols-2">
            {info.applications.map((a) => (
              <div key={a} className="flex gap-3 rounded-lg border border-line bg-surface p-4">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-steel-soft text-steel-2">
                  <Icon.Bolt width={16} height={16} />
                </span>
                <p className="text-sm leading-relaxed text-ink-2">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={SECTION}>
          <Heading>Strengths &amp; weaknesses</Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-emerald/30 bg-emerald-soft/50 p-4">
              <h3 className="mb-2 flex items-center gap-2 font-display text-[17px] text-emerald-2">
                <Icon.Check width={16} height={16} /> Strengths
              </h3>
              <ul className="space-y-1.5 text-sm text-ink-2">
                {info.advantages.map((a) => (
                  <li key={a} className="flex gap-2">
                    <Icon.Check width={14} height={14} className="mt-1 shrink-0 text-emerald" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-coral/30 bg-coral-soft/50 p-4">
              <h3 className="mb-2 flex items-center gap-2 font-display text-[17px] text-coral-2">
                <Icon.X width={16} height={16} /> Weaknesses
              </h3>
              <ul className="space-y-1.5 text-sm text-ink-2">
                {info.disadvantages.map((a) => (
                  <li key={a} className="flex gap-2">
                    <Icon.X width={14} height={14} className="mt-1 shrink-0 text-coral" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className={SECTION}>
          <Heading>Time &amp; space complexity</Heading>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ["Time", info.timeComplexity],
              ["Space", info.spaceComplexity],
              ["Complete", info.complete],
              ["Optimal", info.optimal],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-surface p-3">
                <div className="text-xs font-semibold tracking-wide text-muted uppercase">{k}</div>
                <div className="mt-1 text-sm font-semibold text-ink">{v}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-ink-2">{info.complexityNotes}</p>
        </section>

        <section className={SECTION}>
          <Heading>How it differs from other algorithms</Heading>
          <ul className="space-y-3">
            {info.differences.map((d) => (
              <li key={d.with} className="rounded-lg border border-line bg-surface p-4">
                <div className="mb-1 text-xs font-semibold tracking-wide text-brand uppercase">{info.short} vs {d.with}</div>
                <p className="text-sm leading-relaxed text-ink-2">{d.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-9 flex items-center justify-between gap-3 border-t border-line pt-5">
          {prev ? (
            <a href={`#/learn/${prev}`} className={buttonClass("ghost")}>
              ← {ALGORITHMS[prev].short}
            </a>
          ) : (
            <span />
          )}
          <a href={`#/algo/${current}`} className={buttonClass("secondary")}>
            <Icon.Graph width={16} height={16} /> Run {info.short} on the current graph
          </a>
          {next ? (
            <a href={`#/learn/${next}`} className={buttonClass("ghost")}>
              {ALGORITHMS[next].short} →
            </a>
          ) : (
            <span />
          )}
        </section>
      </article>
    </div>
  );
}

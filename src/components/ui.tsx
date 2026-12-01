import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import { Icon } from "./icons";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
export type Tone = "brand" | "honey" | "coral" | "emerald" | "steel" | "rust" | "neutral" | "muted";

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-all duration-150 select-none cursor-pointer",
    "disabled:cursor-not-allowed disabled:opacity-45 active:enabled:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
    variant === "primary" && "bg-brand text-white shadow-sm hover:bg-brand-2",
    variant === "secondary" && "border border-line-2 bg-surface text-ink hover:bg-surface-2",
    variant === "ghost" && "text-ink-2 hover:bg-paper-2 hover:text-ink",
    variant === "danger" && "bg-coral-soft text-coral-2 hover:bg-[#f6d2ca]",
    size === "sm" && "h-8 px-3 text-[13px]",
    size === "md" && "h-10 px-4 text-sm",
    size === "lg" && "h-12 px-6 text-base",
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({
  className,
  children,
  title,
  subtitle,
  actions,
  padded = true,
}: {
  className?: string;
  children: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  padded?: boolean;
}) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface shadow-card", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="min-w-0">
            {title && <h3 className="truncate font-display text-[18px] text-ink">{title}</h3>}
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(padded && "p-5")}>{children}</div>
    </section>
  );
}

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        tone === "brand" && "bg-brand-soft text-brand-2",
        tone === "honey" && "bg-honey-soft text-honey-2",
        tone === "coral" && "bg-coral-soft text-coral-2",
        tone === "emerald" && "bg-emerald-soft text-emerald-2",
        tone === "steel" && "bg-steel-soft text-steel-2",
        tone === "rust" && "bg-rust-soft text-rust-2",
        tone === "neutral" && "bg-paper-2 text-ink-2",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  hint,
  disabled,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-xs font-semibold tracking-wide text-muted uppercase">{label}</span>}
      <div className="relative">
        <select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "h-10 w-full appearance-none rounded-lg border border-line-2 bg-surface pl-3 pr-9 text-sm text-ink transition-colors",
            "focus:border-brand focus:outline-none disabled:opacity-50 cursor-pointer",
          )}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Icon.ChevronDown className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
      </div>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  hint,
  suffix,
}: {
  label?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  suffix?: string;
}) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-xs font-semibold tracking-wide text-muted uppercase">{label}</span>}
      <div className="relative">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
          className={cn(
            "h-10 w-full rounded-lg border border-line-2 bg-surface px-3 text-sm text-ink tnum",
            "focus:border-brand focus:outline-none",
            suffix && "pr-10",
          )}
        />
        {suffix && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">{suffix}</span>}
      </div>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-xs font-semibold tracking-wide text-muted uppercase">{label}</span>}
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-line-2 bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
      />
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2 text-left transition-colors hover:bg-paper-2"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-brand" : "bg-line-2")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-5.5" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

export function SectionTitle({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-1 text-xs font-semibold tracking-[0.14em] text-brand uppercase">{eyebrow}</p>}
        <h2 className="font-display text-[26px] text-ink sm:text-[30px]">{title}</h2>
        {description && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Kpi({ label, value, sub, tone = "neutral", icon }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; icon?: ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-line bg-surface p-4", tone === "emerald" && "border-emerald/40 bg-emerald-soft/60", tone === "coral" && "border-coral/40 bg-coral-soft/60")}>
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
        {icon && <span className="text-brand">{icon}</span>}
        {label}
      </div>
      <div className="tnum mt-1 font-display text-[26px] leading-tight text-ink">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Callout({ tone = "brand", title, children, icon, className }: { tone?: Tone; title?: ReactNode; children?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex gap-3 rounded-lg border px-4 py-3 text-sm",
        tone === "brand" && "border-brand/30 bg-brand-soft text-brand-2",
        tone === "honey" && "border-honey/40 bg-honey-soft text-honey-2",
        tone === "coral" && "border-coral/40 bg-coral-soft text-coral-2",
        tone === "emerald" && "border-emerald/40 bg-emerald-soft text-emerald-2",
        tone === "neutral" && "border-line bg-paper-2 text-ink-2",
        className,
      )}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        {title && <div className="font-semibold">{title}</div>}
        {children && <div className={cn("leading-relaxed opacity-90", title ? "mt-1" : null)}>{children}</div>}
      </div>
    </div>
  );
}

export function Chip({ children, tone = "neutral", className, title }: { children: ReactNode; tone?: Tone; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-7 items-center rounded-md border px-2 font-mono text-[13px] font-medium whitespace-nowrap",
        tone === "neutral" && "border-line-2 bg-surface text-ink",
        tone === "brand" && "border-brand bg-brand text-white",
        tone === "steel" && "border-steel-soft bg-steel-soft text-steel-2",
        tone === "rust" && "border-rust-soft bg-rust-soft text-rust-2",
        tone === "honey" && "border-honey bg-honey-soft text-honey-2",
        tone === "muted" && "border-line bg-paper-2 text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PathChips({ nodes, labelOf, tone = "neutral" }: { nodes: string[]; labelOf: (id: string) => string; tone?: Tone }) {
  if (!nodes.length) return <span className="text-sm text-muted">—</span>;
  return (
    <span className="flex flex-wrap items-center gap-1">
      {nodes.map((n, i) => (
        <span key={`${n}-${i}`} className="flex items-center gap-1">
          {i > 0 && <Icon.ArrowRight width={12} height={12} className="text-line-2" />}
          <Chip tone={tone} className={cn("h-6 px-1.5 text-xs", (i === 0 || i === nodes.length - 1) && "font-bold")}>
            {labelOf(n)}
          </Chip>
        </span>
      ))}
    </span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={cn(
            "-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            value === t.id ? "border-brand text-brand-2" : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-2 bg-surface px-6 py-12 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">{icon}</div>}
      <h3 className="font-display text-xl text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LegendDot({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
      <span
        className="inline-block h-3.5 w-3.5 rounded-full border-2 bg-white"
        style={{ borderColor: color, background: dashed ? "#fbefd6" : color, borderStyle: dashed ? "dashed" : "solid" }}
      />
      {label}
    </span>
  );
}

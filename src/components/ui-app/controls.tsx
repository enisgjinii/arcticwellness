"use client";

import { motion } from "framer-motion";
import { useId, type ReactNode } from "react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export function SectionLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h3 className="text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase">{children}</h3>
      {aside}
    </div>
  );
}

interface Opt<T extends string> {
  id: T;
  name: string;
  tagline?: string;
}

/** Stacked option cards (products). */
export function OptionCards<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Opt<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const gid = useId();
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1.5">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "relative rounded-2xl px-3.5 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              on ? "text-foreground" : "text-foreground/80 hover:bg-white/50",
            )}
          >
            {on && (
              <motion.span
                layoutId={`card-${gid}`}
                className="absolute inset-0 rounded-2xl bg-white shadow-[0_1px_2px_rgba(20,18,14,0.08),0_6px_18px_-8px_rgba(20,18,14,0.25)] ring-1 ring-black/5"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative flex items-baseline justify-between gap-3">
              <span className="text-[14px] font-medium tracking-[-0.01em]">{o.name}</span>
              {o.tagline && <span className="text-right text-[11.5px] leading-tight text-muted-foreground">{o.tagline}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Apple-style sliding segmented control. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  icons,
}: {
  options: Opt<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  icons?: Partial<Record<T, ReactNode>>;
}) {
  const gid = useId();
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-black/[0.06] p-1">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-[12.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {on && (
              <motion.span
                layoutId={`seg-${gid}`}
                className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(20,18,14,0.16)]"
                transition={{ type: "spring", stiffness: 520, damping: 42 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {icons?.[o.id]}
              {o.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Swatches<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { id: T; name: string; swatch: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-2">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className="group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                "relative block size-11 rounded-full ring-offset-2 ring-offset-[#f3f0ea] transition-all",
                on ? "scale-100 ring-2 ring-foreground" : "ring-1 ring-black/10 group-hover:scale-105",
              )}
              style={{ background: `linear-gradient(135deg, ${o.swatch}, color-mix(in srgb, ${o.swatch} 72%, black))` }}
            />
            <span className={cn("text-center text-[11.5px] leading-tight", on ? "font-medium text-foreground" : "text-muted-foreground")}>
              {o.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit = "m",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="grid gap-2.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-foreground/85">{label}</span>
        <span className="text-[13px] font-medium tabular-nums">
          {value.toFixed(1)} <span className="text-muted-foreground">{unit}</span>
        </span>
      </div>
      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : (v as number))}
        className="py-1"
      />
    </div>
  );
}

"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BathSection, FinishSection, LightingSection, PlacementSection, SaunaSection, SpaceSection } from "./ConfigSections";
import { SummaryContent } from "./Summary";

const TABS = [
  { id: "sauna", name: "Sauna" },
  { id: "bath", name: "Ice bath" },
  { id: "finish", name: "Finish" },
  { id: "light", name: "Lighting" },
  { id: "space", name: "Space" },
  { id: "summary", name: "Summary" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Mobile: bottom sheet with tabbed configuration. Peek shows tabs + CTA, open reveals controls. */
export function MobileSheet() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("sauna");
  const set = useStore((s) => s.set);

  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 32, delay: 0.1 }}
      className="glass pointer-events-auto absolute inset-x-0 bottom-0 z-20 rounded-t-[28px] pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      aria-label="Configuration"
    >
      <motion.button
        type="button"
        aria-label={open ? "Collapse controls" : "Expand controls"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onPanEnd={(_, info) => {
          if (info.offset.y < -24) setOpen(true);
          else if (info.offset.y > 24) setOpen(false);
        }}
        className="flex h-6 w-full touch-none items-center justify-center"
      >
        <span className="h-1 w-9 rounded-full bg-black/20" />
      </motion.button>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2" role="tablist" aria-label="Configuration sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setOpen(true);
            }}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              tab === t.id && open ? "bg-[#1f2022] text-[#f6f2ea]" : "bg-black/[0.06] text-foreground/80",
            )}
          >
            {t.name}
          </button>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="scroll-thin max-h-[min(42dvh,320px)] overflow-y-auto px-5 pt-2 pb-3">
              {tab === "sauna" && <SaunaSection />}
              {tab === "bath" && <BathSection />}
              {tab === "finish" && <FinishSection />}
              {tab === "light" && <LightingSection />}
              {tab === "space" && (
                <div className="grid gap-6">
                  <SpaceSection />
                  <PlacementSection />
                </div>
              )}
              {tab === "summary" && <SummaryContent />}
            </div>
          </motion.div>
        ) : (
          <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-4 pt-1">
            <button
              type="button"
              onClick={() => set({ enquiryOpen: true })}
              className="h-11 w-full rounded-full bg-[#1f2022] text-[14px] font-medium text-[#f6f2ea] active:scale-[0.985]"
            >
              Request My Custom Design
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="flex items-center justify-center gap-2 pt-2 text-[10px] tracking-[0.12em] text-muted-foreground/80 uppercase">
        <span>Interactive Concept by ANEN Builds</span>
        <button type="button" onClick={() => set({ aboutOpen: true })} className="rounded-full border border-black/10 px-1.5 py-px tracking-[0.08em] uppercase">
          About
        </button>
      </p>
    </motion.div>
  );
}

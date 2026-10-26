"use client";

import { AnimatePresence, motion } from "framer-motion";
import { PanelLeftClose, SlidersHorizontal } from "lucide-react";
import { useStore } from "@/lib/store";
import { BathSection, FinishSection, LightingSection, PlacementSection, SaunaSection, SpaceSection } from "./ConfigSections";

/** Desktop: floating left configuration panel. */
export function ConfigPanel() {
  const open = useStore((s) => s.panelOpen);
  const set = useStore((s) => s.set);
  return (
    <div className="pointer-events-none absolute top-4 bottom-4 left-4 flex w-[344px] max-w-[calc(100%-2rem)] items-start">
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.aside
            key="panel"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: "spring", stiffness: 280, damping: 32 }}
            className="glass pointer-events-auto flex max-h-full w-full flex-col overflow-hidden rounded-[28px]"
            aria-label="Configuration"
          >
            <header className="flex items-start justify-between px-6 pt-5 pb-3">
              <div>
                <p className="text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase">Arctic Wellness · Concept</p>
                <h1 className="font-display mt-1 text-[28px] leading-[1.05]">Space Designer</h1>
              </div>
              <button
                type="button"
                aria-label="Collapse configuration panel"
                onClick={() => set({ panelOpen: false })}
                className="mt-0.5 flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PanelLeftClose className="size-4" />
              </button>
            </header>
            <div className="scroll-thin grid gap-6 overflow-y-auto px-6 pt-2 pb-6">
              <SaunaSection />
              <BathSection />
              <FinishSection />
              <LightingSection />
              <SpaceSection />
              <PlacementSection />
            </div>
          </motion.aside>
        ) : (
          <motion.button
            key="tab"
            type="button"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            onClick={() => set({ panelOpen: true })}
            className="glass pointer-events-auto flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SlidersHorizontal className="size-4" />
            Configure
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "@/lib/store";

export function Toast() {
  const toast = useStore((s) => s.toast);
  const set = useStore((s) => s.set);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => set({ toast: null }), 2600);
    return () => clearTimeout(t);
  }, [toast, set]);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[max(4.25rem,calc(env(safe-area-inset-top)+3.5rem))] z-40 flex justify-center px-4 lg:top-5">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="glass-dark rounded-full px-4 py-2 text-[13px] font-medium shadow-xl"
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AboutDialog() {
  const open = useStore((s) => s.aboutOpen);
  const set = useStore((s) => s.set);
  return (
    <Dialog open={open} onOpenChange={(o) => set({ aboutOpen: o })}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[28px] border border-white/60 bg-[#f6f3ee] p-6 sm:max-w-[480px]">
        <DialogHeader className="gap-1.5">
          <p className="text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase">About this concept</p>
          <DialogTitle className="font-display text-[28px] leading-[1.05] font-normal">A proof of concept by ANEN Builds</DialogTitle>
          <DialogDescription className="sr-only">Disclaimers about this interactive concept.</DialogDescription>
        </DialogHeader>
        <ul className="mt-2 grid gap-3 text-[13.5px] leading-relaxed text-foreground/85">
          <li>This is an independent interactive concept. It is not an official Arctic Wellness application and implies no partnership.</li>
          <li>The sauna and ice bath models are procedural approximations created for this demo. They are not manufacturer assets and are not exact representations of any product.</li>
          <li>All options are demo-only. No official dimensions, specifications or prices are shown or implied.</li>
          <li>There is no backend. “Request My Custom Design” prepares a downloadable summary and a prefilled email — nothing is submitted until you send it yourself.</li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function DesktopFooter() {
  const set = useStore((s) => s.set);
  return (
    <div className="pointer-events-none absolute right-5 bottom-4 z-10 hidden items-center gap-3 text-[11px] tracking-[0.1em] text-foreground/55 uppercase lg:flex">
      <span>Interactive Concept by ANEN Builds</span>
      <button
        type="button"
        onClick={() => set({ aboutOpen: true })}
        className="pointer-events-auto rounded-full border border-black/10 bg-white/40 px-2 py-0.5 tracking-[0.08em] backdrop-blur transition-colors hover:bg-white/80 hover:text-foreground"
      >
        About
      </button>
    </div>
  );
}

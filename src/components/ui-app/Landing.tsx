"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";

/** Wordmark-free mark: a simple mountain-in-circle motif, drawn here so no brand asset is reused. */
function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.5 16.5 10 9l2.6 4 1.9-2.6 4 6.1H5.5Z" fill="currentColor" />
    </svg>
  );
}

export function Loader({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#efebe4]"
          role="status"
          aria-live="polite"
        >
          <div className="text-foreground/80">
            <Mark />
          </div>
          <p className="font-display mt-5 text-[26px] leading-none">Preparing your space</p>
          <div className="relative mt-6 h-px w-40 overflow-hidden bg-black/10">
            <span className="absolute inset-y-0 left-0 w-1/3 bg-foreground/70" style={{ animation: "aw-sweep 1.4s cubic-bezier(.4,0,.2,1) infinite" }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Landing() {
  const started = useStore((s) => s.started);
  const ready = useStore((s) => s.sceneReady);
  const failed = useStore((s) => s.webglFailed);
  const start = useStore((s) => s.start);
  const set = useStore((s) => s.set);

  return (
    <AnimatePresence>
      {!started && ready && (
        <motion.section
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
          transition={{ duration: 0.9, delay: 0.15 }}
          className="pointer-events-none absolute inset-0 z-30 flex items-end bg-gradient-to-t from-[#efebe4]/95 via-[#efebe4]/35 to-transparent md:bg-gradient-to-r md:from-[#efebe4]/92 md:via-[#efebe4]/30 md:to-transparent"
        >
          <div className="pointer-events-auto w-full max-w-xl px-6 pb-[max(2rem,env(safe-area-inset-bottom))] md:px-14 md:pb-0 md:self-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-5 flex items-center gap-2.5 text-foreground/75">
                <Mark />
                <span className="text-[10.5px] font-medium tracking-[0.2em] whitespace-nowrap uppercase">Arctic Wellness · Concept</span>
              </div>
              <h1 className="font-display text-[44px] leading-[1.02] text-balance md:text-[68px]">Design your wellness sanctuary.</h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-foreground/70 md:text-[16px]">
                Choose a sauna and ice bath, set the finish and the light, then arrange them in your own garden space — all in 3D.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={start}
                  className="group flex h-12 items-center gap-2.5 rounded-full bg-[#1f2022] pr-4 pl-6 text-[15px] font-medium text-[#f6f2ea] shadow-[0_14px_34px_-12px_rgba(20,18,14,0.7)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  {failed ? "Continue without 3D" : "Start designing"}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => set({ aboutOpen: true })}
                  className="text-[13px] text-foreground/60 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                  About this concept
                </button>
              </div>
              <p className="mt-8 text-[11px] leading-relaxed tracking-wide text-foreground/50">
                A proof of concept by ANEN Builds. Not an official Arctic Wellness application. Models are illustrative.
              </p>
            </motion.div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

export function WebglFallback() {
  const failed = useStore((s) => s.webglFailed);
  if (!failed) return null;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#d9d3c7] to-[#b7ad9c] p-8">
      <div className="glass max-w-sm rounded-[28px] p-7 text-center">
        <p className="font-display text-[28px] leading-tight">3D preview unavailable</p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/70">
          Your browser or device couldn’t start WebGL. You can still choose your configuration and prepare an enquiry — try a recent version of Chrome, Safari or Edge to see the 3D scene.
        </p>
      </div>
    </div>
  );
}

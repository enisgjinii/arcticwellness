"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Download, ImageDown } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PROJECT_TYPES } from "@/lib/config";
import { captureFrame, useStore } from "@/lib/store";
import { buildSummaryText, describeDesign, downloadDataUrl, downloadText } from "@/lib/summary";
import { cn } from "@/lib/utils";
import { SectionLabel, Segmented } from "./controls";

export function useDesign() {
  return useStore(
    useShallow((s) => ({
      sauna: s.sauna,
      iceBath: s.iceBath,
      finish: s.finish,
      lighting: s.lighting,
      width: s.width,
      length: s.length,
      projectType: s.projectType,
      notes: s.notes,
      saunaRot: s.saunaRot,
      bathRot: s.bathRot,
    })),
  );
}

export function useExports() {
  const design = useDesign();
  const showToast = useStore((s) => s.showToast);
  return {
    downloadSummary: () => {
      downloadText(buildSummaryText(design), "arctic-wellness-concept-summary.txt");
      showToast("Summary downloaded");
    },
    screenshot: () => {
      const url = captureFrame();
      if (!url) return showToast("Screenshot unavailable on this device");
      downloadDataUrl(url, "arctic-wellness-concept.png");
      showToast("Screenshot saved");
    },
  };
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] py-2 last:border-0">
      <dt className="text-[12.5px] text-muted-foreground">{k}</dt>
      <dd className="text-right text-[13.5px] font-medium tracking-[-0.005em]">{v}</dd>
    </div>
  );
}

export function SummaryContent({ showCta = true }: { showCta?: boolean }) {
  const design = useDesign();
  const x = describeDesign(design);
  const setProjectType = useStore((s) => s.setProjectType);
  const setNotes = useStore((s) => s.setNotes);
  const openEnquiry = useStore((s) => s.set);
  const { downloadSummary, screenshot } = useExports();

  return (
    <div className="grid gap-5">
      <dl>
        <Row k="Sauna" v={x.sauna} />
        <Row k="Ice bath" v={x.iceBath} />
        <Row k="Sauna exterior" v={x.finish} />
        <Row k="Available space" v={x.space} />
        <Row k="Lighting" v={x.lighting} />
      </dl>

      <div>
        <SectionLabel>Installation context</SectionLabel>
        <Segmented
          label="Installation context"
          options={PROJECT_TYPES}
          value={design.projectType}
          onChange={setProjectType}
        />
        <p className="mt-2 text-[12px] text-muted-foreground">{x.context}</p>
      </div>

      <div>
        <SectionLabel aside={<span className="text-[11px] text-muted-foreground tabular-nums">{design.notes.length}/600</span>}>
          Project notes
        </SectionLabel>
        <Textarea
          aria-label="Project notes"
          value={design.notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Access, timing, planning considerations, inspiration…"
          className="min-h-[76px] resize-none rounded-2xl border-black/10 bg-white/60 text-[13px] placeholder:text-muted-foreground/70"
        />
      </div>

      {showCta && (
        <div className="grid gap-2">
          <Button
            type="button"
            onClick={() => openEnquiry({ enquiryOpen: true })}
            className="h-11 rounded-full bg-[#1f2022] text-[14px] font-medium text-[#f6f2ea] shadow-[0_8px_24px_-8px_rgba(20,18,14,0.6)] transition-transform hover:bg-[#2d2f32] active:scale-[0.985]"
          >
            Request My Custom Design
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={downloadSummary} className="h-9 rounded-full border-black/10 bg-white/60 text-[12.5px] hover:bg-white">
              <Download className="size-3.5" />
              Summary
            </Button>
            <Button type="button" variant="outline" onClick={screenshot} className="h-9 rounded-full border-black/10 bg-white/60 text-[12.5px] hover:bg-white">
              <ImageDown className="size-3.5" />
              Screenshot
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Desktop: collapsible floating project summary. */
export function SummaryPanel() {
  const open = useStore((s) => s.summaryOpen);
  const set = useStore((s) => s.set);
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ type: "spring", stiffness: 260, damping: 30, delay: 0.1 }}
      className="glass pointer-events-auto absolute top-4 right-4 flex max-h-[calc(100%-2rem)] w-[320px] flex-col overflow-hidden rounded-[28px]"
      aria-label="Project summary"
    >
      <button
        type="button"
        onClick={() => set({ summaryOpen: !open })}
        aria-expanded={open}
        className="flex items-center justify-between px-5 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span>
          <span className="block text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase">Project summary</span>
          <span className="font-display mt-0.5 block text-[22px] leading-tight">Your sanctuary</span>
        </span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            className="scroll-thin overflow-y-auto"
          >
            <div className="px-5 pt-1 pb-5">
              <SummaryContent />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}

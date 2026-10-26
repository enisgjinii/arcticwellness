"use client";

import { motion } from "framer-motion";
import { Camera, Home, LayoutGrid, Minus, Pause, Plus, Play } from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useExports } from "./Summary";

function Btn({
  label,
  onClick,
  children,
  active,
  showLabel,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
  showLabel?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "flex h-9 items-center justify-center gap-1.5 rounded-full text-[12.5px] whitespace-nowrap font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        showLabel ? "px-3.5" : "w-9",
        active ? "bg-[#1f2022] text-[#f6f2ea]" : "text-foreground/80 hover:bg-black/[0.06]",
      )}
    >
      {children}
      {showLabel && <span>{label}</span>}
    </button>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px bg-black/10" aria-hidden />;

export function CameraToolbar({ mobile }: { mobile: boolean }) {
  const setView = useStore((s) => s.setView);
  const zoom = useStore((s) => s.zoom);
  const orbit = useStore((s) => s.orbit);
  const toggleOrbit = useStore((s) => s.toggleOrbit);
  const { screenshot } = useExports();
  const labels = !mobile;

  return (
    <motion.div
      initial={{ opacity: 0, y: mobile ? -12 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: mobile ? -12 : 16 }}
      transition={{ type: "spring", stiffness: 260, damping: 30, delay: 0.15 }}
      className={cn(
        "glass pointer-events-auto absolute left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full p-1",
        mobile ? "top-[max(0.75rem,env(safe-area-inset-top))]" : "bottom-5",
      )}
      role="toolbar"
      aria-label="Camera"
    >
      <Btn label="Overview" showLabel={labels} onClick={() => setView("overview")}>
        <Home className="size-4" />
      </Btn>
      {!mobile && (
        <>
          <Btn label="Sauna" showLabel onClick={() => setView("sauna")}>
            <span className="size-1.5 rounded-full bg-[#b8875a]" />
          </Btn>
          <Btn label="Ice bath" showLabel onClick={() => setView("bath")}>
            <span className="size-1.5 rounded-full bg-[#4aa3ae]" />
          </Btn>
        </>
      )}
      <Btn label="Top view" showLabel={labels} onClick={() => setView("top")}>
        <LayoutGrid className="size-4" />
      </Btn>
      <Divider />
      <Btn label={orbit ? "Stop orbit" : "Orbit"} active={orbit} showLabel={false} onClick={toggleOrbit}>
        {orbit ? <Pause className="size-4" /> : <Play className="size-4" />}
      </Btn>
      <Btn label="Zoom out" onClick={() => zoom(-1)}>
        <Minus className="size-4" />
      </Btn>
      <Btn label="Zoom in" onClick={() => zoom(1)}>
        <Plus className="size-4" />
      </Btn>
      <Divider />
      <Btn label="Save screenshot" onClick={screenshot}>
        <Camera className="size-4" />
      </Btn>
    </motion.div>
  );
}

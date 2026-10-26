"use client";

import { Moon, RotateCcw, RotateCw, Sun, Sunset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FINISHES, ICE_BATHS, LIGHTINGS, LIMITS, SAUNAS } from "@/lib/config";
import { useStore } from "@/lib/store";
import { OptionCards, SectionLabel, SliderRow, Segmented, Swatches } from "./controls";

export function SaunaSection() {
  const sauna = useStore((s) => s.sauna);
  const setSauna = useStore((s) => s.setSauna);
  return (
    <section>
      <SectionLabel>Sauna</SectionLabel>
      <OptionCards label="Sauna" options={SAUNAS} value={sauna} onChange={setSauna} />
    </section>
  );
}

export function BathSection() {
  const iceBath = useStore((s) => s.iceBath);
  const setIceBath = useStore((s) => s.setIceBath);
  return (
    <section>
      <SectionLabel>Ice bath</SectionLabel>
      <OptionCards label="Ice bath" options={ICE_BATHS} value={iceBath} onChange={setIceBath} />
    </section>
  );
}

export function FinishSection() {
  const finish = useStore((s) => s.finish);
  const setFinish = useStore((s) => s.setFinish);
  return (
    <section>
      <SectionLabel>Sauna exterior</SectionLabel>
      <Swatches label="Sauna exterior finish" options={FINISHES} value={finish} onChange={setFinish} />
    </section>
  );
}

export function LightingSection() {
  const lighting = useStore((s) => s.lighting);
  const setLighting = useStore((s) => s.setLighting);
  return (
    <section>
      <SectionLabel>Lighting</SectionLabel>
      <Segmented
        label="Scene lighting"
        options={LIGHTINGS}
        value={lighting}
        onChange={setLighting}
        icons={{
          day: <Sun className="size-3.5" />,
          sunset: <Sunset className="size-3.5" />,
          evening: <Moon className="size-3.5" />,
        }}
      />
    </section>
  );
}

export function SpaceSection() {
  const width = useStore((s) => s.width);
  const length = useStore((s) => s.length);
  const setWidth = useStore((s) => s.setWidth);
  const setLength = useStore((s) => s.setLength);
  return (
    <section>
      <SectionLabel>Your space</SectionLabel>
      <div className="grid gap-4">
        <SliderRow label="Width" value={width} onChange={setWidth} min={LIMITS.width.min} max={LIMITS.width.max} step={LIMITS.width.step} />
        <SliderRow label="Length" value={length} onChange={setLength} min={LIMITS.length.min} max={LIMITS.length.max} step={LIMITS.length.step} />
      </div>
    </section>
  );
}

export function PlacementSection() {
  const selected = useStore((s) => s.selected);
  const rotate = useStore((s) => s.rotate);
  const reset = useStore((s) => s.reset);
  const showToast = useStore((s) => s.showToast);
  return (
    <section>
      <SectionLabel>Placement</SectionLabel>
      <p className="mb-3 text-[12.5px] leading-snug text-muted-foreground">
        Drag the sauna or ice bath on the deck to reposition. Select one to rotate it.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!selected}
          onClick={() => selected && rotate(selected)}
          className="h-9 rounded-full border-black/10 bg-white/60 text-[12.5px] font-medium hover:bg-white"
        >
          <RotateCw className="size-3.5" />
          Rotate
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            reset();
            showToast("Configuration reset");
          }}
          className="h-9 rounded-full border-black/10 bg-white/60 text-[12.5px] font-medium hover:bg-white"
        >
          <RotateCcw className="size-3.5" />
          Reset all
        </Button>
      </div>
    </section>
  );
}

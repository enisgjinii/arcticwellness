"use client";

import { AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { CameraToolbar } from "./ui-app/CameraToolbar";
import { ConfigPanel } from "./ui-app/ConfigPanel";
import { EnquiryDialog } from "./ui-app/EnquiryDialog";
import { Landing, Loader, WebglFallback } from "./ui-app/Landing";
import { MobileSheet } from "./ui-app/MobileSheet";
import { AboutDialog, DesktopFooter, Toast } from "./ui-app/Overlays";
import { SummaryPanel } from "./ui-app/Summary";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

const MQ = "(max-width: 1023px)";
function subscribe(cb: () => void) {
  const mq = window.matchMedia(MQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const useIsMobile = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MQ).matches,
    () => false,
  );

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Experience() {
  const mobile = useIsMobile();
  const started = useStore((s) => s.started);
  const ready = useStore((s) => s.sceneReady);
  const setFailed = useStore((s) => s.setWebglFailed);
  const failed = useStore((s) => s.webglFailed);
  const [canvasOk, setCanvasOk] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as Record<string, unknown>).__store = useStore;
    // WebGL support can only be detected in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (hasWebGL()) setCanvasOk(true);
    else setFailed();
  }, [setFailed]);

  // minimum loader time so the reveal feels intentional rather than a flash
  const [minElapsed, setMinElapsed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), 1100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const s = useStore.getState();
      if (e.key === "Escape") s.select(null);
      if ((e.key === "r" || e.key === "R") && s.selected && !e.metaKey && !e.ctrlKey) s.rotate(s.selected);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#dfe6e6]">
      <div className="absolute inset-0" aria-label="Interactive 3D wellness space" role="img">
        {canvasOk && !failed && (
          <SceneBoundary onError={setFailed}>
            <Scene mobile={mobile} />
          </SceneBoundary>
        )}
        <WebglFallback />
      </div>

      <div className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {started && !mobile && (
            <>
              <ConfigPanel key="config" />
              <SummaryPanel key="summary" />
            </>
          )}
          {started && <CameraToolbar key="toolbar" mobile={mobile} />}
          {started && mobile && <MobileSheet key="sheet" />}
        </AnimatePresence>
        {started && <DesktopFooter />}
        <Toast />
      </div>

      <Landing />
      <Loader show={!(ready && minElapsed)} />
      <EnquiryDialog />
      <AboutDialog />
    </main>
  );
}

"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useInView } from "@/lib/hooks";
const Scene = dynamic(() => import("./LabScene"), { ssr: false });
const TABS = [["cube", "3D Spatial Monolith", "Move pointer across the stage to orbit the 3D architecture monolith"], ["field", "Cursor Particle Field", "Interactive constellation field reacting to pointer proximity"]] as const;
export default function Lab() {
  const [mode, setMode] = useState<"cube" | "field">("cube");
  const [reset, setReset] = useState(0);
  const [ref, visible] = useInView<HTMLDivElement>();
  return (
    <section id="lab" className="chapter bg-surface">
      <div className="wrap">
        <p className="label mb-4">Interactive lab</p>
        <h2 className="headline">Motion with a purpose.</h2>
        <p className="mt-4 max-w-[62ch] text-sand">Lightweight, GPU-friendly experiments exploring 3D spatial geometry and cursor-reactive particle fields.</p>
        <div role="tablist" aria-label="Lab experiments" className="mt-8 flex flex-wrap gap-3">
          {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${mode === id ? "bg-primary-container text-on-primary-container" : "border border-line bg-surface-low hover:border-primary"}`}>{label}</button>)}
        </div>
        <div ref={ref} role="tabpanel" className="stage mt-6 h-[420px] md:h-[520px]">{visible && <Scene key={reset} mode={mode} paused={false} />}</div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm text-outline">{TABS.find((t) => t[0] === mode)![2]}</p>
          <button type="button" className="btn-ghost !px-4" onClick={() => setReset((value) => value + 1)}>Reset view</button>
        </div>
      </div>
    </section>
  );
}

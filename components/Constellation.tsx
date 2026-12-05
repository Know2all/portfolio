"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { CATEGORIES, PROJECTS, TECH_NOTES, VIDEOS } from "@/lib/data";
import { useAutoplayVideo, useInView, useMedia } from "@/lib/hooks";
import { getProjectsForTech, type ProjectItem } from "@/lib/portfolio-schema";

const Scene = dynamic(() => import("./ConstellationScene"), { ssr: false });

export default function Constellation({
  projects = PROJECTS,
}: {
  projects?: readonly ProjectItem[];
}) {
  const [tech, setTech] = useState("Python");
  const [cat, setCat] = useState("Backend & APIs");
  const [muted] = useState(true);
  const [ref, visible] = useInView<HTMLDivElement>();
  const desktop = useMedia("(min-width: 768px)");
  const [videoRef] = useAutoplayVideo<HTMLVideoElement>();
  const pick = (t: string, c: string) => {
    setTech(t);
    setCat(c);
  };
  const related = getProjectsForTech(tech, projects);

  return (
    <section id="constellation" className="chapter relative isolate overflow-hidden bg-background">
      <video
        ref={videoRef}
        src={desktop ? VIDEOS.skills : VIDEOS.skills_mobile}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/90 to-background/5 lg:via-background/75" aria-hidden="true" />
      <div className="wrap">
        <div className="max-w-5xl lg:w-[72%]">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="label mb-4 text-secondary">Interactive skills system</p>
              <h2 className="headline max-w-3xl">Architecture you can inspect.</h2>
              <p className="mt-4 max-w-[62ch] text-ink/80">Drag the spatial model, select a node, and trace how each technology contributes to the products in the workshop.</p>
            </div>
          </div>
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div ref={ref} className="relative hidden h-[420px] rounded-md border border-line bg-background/80 backdrop-blur-md md:block" role="group" aria-label="Interactive stack orbit, 16 technologies">
              {desktop && visible ? <Scene active={tech} onPick={pick} /> : null}
            </div>
            <aside aria-live="polite" className="rounded-md border border-line bg-background/80 p-6 backdrop-blur-md">
              <p className="label">{cat}</p>
              <h3 className="font-headline text-4xl font-medium">{tech}</h3>
              {TECH_NOTES[tech] && (
                <>
                  <h4 className="mt-5 text-sm font-semibold text-primary">Overview</h4>
                  <p className="mt-1 text-sand">{TECH_NOTES[tech]}</p>
                </>
              )}
              {related.length > 0 && (
                <>
                  <h4 className="mt-5 text-sm font-semibold text-primary">Related Workshop Projects</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {related.map((r) => (
                      <span key={r} className="chip">{r}</span>
                    ))}
                  </div>
                </>
              )}
            </aside>
          </div>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c) => (
              <div key={c.id}>
                <h3 className="mb-3 text-sm font-semibold text-sand">{c.name}</h3>
                <div className="flex flex-wrap gap-2">
                  {c.techs.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={t === tech}
                      onClick={() => pick(t, c.name)}
                      className={`chip transition-colors hover:border-primary ${
                        t === tech ? "!border-primary !bg-primary-container !text-on-primary-container" : ""
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";
import { VIDEOS } from "@/lib/data";

export default function Hero() {
  return (
    <section id="hero" className="relative h-[calc(100svh-64px)] min-h-[600px] overflow-hidden border-b border-line bg-background md:min-h-[680px]">
        <video
          src={VIDEOS.hero}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/75 via-transparent to-transparent md:bg-gradient-to-r md:from-background/90 md:via-background/35 md:to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-background/95 via-background/60 to-transparent md:h-48 md:from-background/85 md:via-transparent" aria-hidden="true" />

        <div className="wrap relative flex h-full flex-col justify-center">
          <div className="flex h-full max-w-3xl flex-col justify-between pb-16 pt-6 md:h-auto md:justify-start md:pb-12 md:pt-0">
            <div>
              <p className="label mb-3 text-secondary md:mb-6">Creative developer · Full-stack · AI systems</p>
              <h1 className="display text-balance">
                Building intelligent
                <span className="block text-primary">digital systems.</span>
              </h1>
            </div>
            <div>
              <p className="max-w-xl text-pretty text-base leading-7 text-ink/85 md:mt-7 md:text-xl md:leading-8">
                Engineering ideas into dependable products through backend architecture,
                expressive interfaces, and applied AI.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 md:mt-9">
                <a href="#workshop" className="btn-primary">Explore selected work ↘</a>
                <a href="#constellation" className="btn-ghost bg-background/70 backdrop-blur-sm">Inspect the system</a>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-5 sm:bottom-6">
          <div className="wrap flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/75 sm:text-xs">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            Live portfolio film
            <span className="ml-auto">Scroll to explore ↓</span>
          </div>
        </div>
    </section>
  );
}

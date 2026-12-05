"use client";
import { useState } from "react";
import { PROJECTS } from "@/lib/data";
import { isExternalHttpUrl, type ProjectItem } from "@/lib/portfolio-schema";

export default function Workshop({
  projects = PROJECTS,
}: {
  projects?: readonly ProjectItem[];
}) {
  const [active, setActive] = useState(0);

  if (projects.length === 0) {
    return null;
  }

  const safeActive = Math.min(active, Math.max(0, projects.length - 1));
  const project = projects[safeActive];
  if (!project) {
    return null;
  }

  const layers = [
    ["01", "Interface", project.stack[0] ?? "Product UI"],
    ["02", "Application", project.stack[1] ?? "Domain logic"],
    ["03", "Data", project.stack[2] ?? "Persistent state"],
    ["04", "Intelligence", project.stack[3] ?? "Automation"],
  ];

  const hasLiveUrl = Boolean(project.liveUrl && isExternalHttpUrl(project.liveUrl));
  const hasRepoUrl = Boolean(project.repoUrl && isExternalHttpUrl(project.repoUrl));

  return (
    <section id="workshop" className="chapter bg-background">
      <div className="wrap">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="label mb-4">Selected work · 2023—Now</p>
            <h2 className="headline">Products built as systems, not screens.</h2>
          </div>
          <p className="max-w-2xl self-end text-lg leading-8 text-sand md:col-span-6 md:col-start-7">
            Select a product to inspect the problem, architecture layers, and engineering
            decisions behind the interface.
          </p>
        </div>

        <div className="mt-16 border-y border-line lg:grid lg:grid-cols-[320px_1fr]">
          <nav aria-label="Selected projects" className="border-b border-line lg:border-b-0 lg:border-r">
            {projects.map((item, index) => (
              <button
                key={item.id ?? `${item.name}-${index}`}
                type="button"
                aria-pressed={safeActive === index}
                onClick={() => setActive(index)}
                className={`group flex w-full items-center gap-4 border-b border-line px-5 py-5 text-left transition-colors last:border-b-0 ${
                  safeActive === index ? "bg-primary text-on-primary-container" : "hover:bg-surface-low"
                }`}
              >
                <span className={`font-mono text-xs ${safeActive === index ? "text-on-primary-container/60" : "text-outline"}`}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <strong className="block font-headline text-lg font-semibold">{item.name}</strong>
                  <small className={`mt-1 block text-xs ${safeActive === index ? "text-on-primary-container/70" : "text-outline"}`}>{item.category}</small>
                </span>
                <span className="ml-auto transition-transform group-hover:translate-x-1">→</span>
              </button>
            ))}
          </nav>

          <div key={project.id ?? project.name} className="grid min-h-[680px] animate-[fadeIn_.45s_ease-out] lg:grid-cols-12">
            <div className="border-b border-line p-6 md:p-10 lg:col-span-7 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between gap-4">
                <p className="label text-secondary">System inspection</p>
                <span className="inline-flex items-center gap-2 text-xs text-outline">
                  <i className="h-2 w-2 animate-pulse rounded-full bg-primary" /> Active architecture
                </span>
              </div>

              <h3 className="mt-8 font-headline text-5xl font-semibold tracking-[-0.04em] md:text-7xl">{project.name}</h3>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-sand">{project.problem}</p>

              <div className="relative mt-12 space-y-3 before:absolute before:bottom-8 before:left-[27px] before:top-8 before:w-px before:bg-line">
                {layers.map(([number, label, technology], index) => (
                  <div key={label} className="group relative grid grid-cols-[56px_1fr_auto] items-center gap-4 border border-line bg-surface px-4 py-4 transition-all hover:translate-x-1 hover:border-primary">
                    <span className={`relative z-10 grid h-7 w-7 place-items-center rounded-full border text-[10px] ${
                      index === 0 ? "border-primary bg-primary text-on-primary-container" : "border-line bg-background text-outline"
                    }`}>{number}</span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{label}</p>
                      <p className="mt-1 text-xs text-outline">{technology}</p>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-primary">Connected</span>
                  </div>
                ))}
              </div>
            </div>

            <aside className="flex flex-col p-6 md:p-10 lg:col-span-5">
              <p className="label">Engineering brief</p>
              <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line">
                <div className="bg-background p-4"><span className="label">Mode</span><strong className="mt-2 block text-sm">Full-stack</strong></div>
                <div className="bg-background p-4"><span className="label">Status</span><strong className="mt-2 block text-sm text-primary">Shipped</strong></div>
              </div>

              <h4 className="mt-9 text-sm font-semibold text-ink">Core capabilities</h4>
              <ul className="mt-4 space-y-4 text-sm leading-6 text-sand">
                {(project.features.length ? project.features : [
                  "Purpose-built product architecture",
                  "Responsive operational interface",
                  "Maintainable domain boundaries",
                ]).map((feature, idx) => (
                  <li key={`${feature}-${idx}`} className="flex gap-3"><span className="text-primary">↳</span>{feature}</li>
                ))}
              </ul>

              <div className="mt-9 flex flex-wrap gap-2">
                {project.stack.map((item, idx) => <span key={`${item}-${idx}`} className="chip">{item}</span>)}
              </div>

              {hasLiveUrl || hasRepoUrl ? (
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
                  <a href="#contact" className="btn-primary">Discuss this system ↗</a>
                  {hasLiveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost"
                    >
                      Live site ↗
                    </a>
                  )}
                  {hasRepoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost"
                    >
                      Source ↗
                    </a>
                  )}
                </div>
              ) : (
                <a href="#contact" className="btn-primary mt-auto self-start">Discuss this system ↗</a>
              )}
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}

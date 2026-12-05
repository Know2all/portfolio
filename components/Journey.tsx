"use client";
import { useRef, useState } from "react";
import { JOURNEY } from "@/lib/data";

const RADII = [168, 118, 68];
const ANGLES = [-28, -128, 148];
const SHORT = ["Product engineering", "MCA", "B.Sc CS"];
const point = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r] as const;
};
const NODES = RADII.map((r, i) => point(r, ANGLES[i]));

export default function Journey() {
  const [active, setActive] = useState(0);
  const art = useRef<HTMLDivElement>(null);

  const tilt = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!art.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    art.current.style.transform = `rotateX(${-y * 16}deg) rotateY(${x * 20}deg)`;
  };
  const resetTilt = () => {
    if (art.current) art.current.style.transform = "rotateX(0deg) rotateY(0deg)";
  };

  const innerToOuter = [2, 1, 0];
  const reached = innerToOuter.slice(0, innerToOuter.indexOf(active) + 1);
  const trail = ["200,200", ...reached.map((i) => NODES[i].join(","))].join(" ");
  const fullTrail = ["200,200", ...innerToOuter.map((i) => NODES[i].join(","))].join(" ");

  return (
    <section id="journey" className="chapter bg-background">
      <div className="wrap grid items-center gap-14 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="label mb-4">Chapter IV — Journey</p>
          <h2 className="headline">Academic Roots &amp; Engineering Craft</h2>
          <p className="mt-4 max-w-[62ch] text-sand">A factual progression from foundational computer science study to architecting multi-platform products and agentic AI systems.</p>
          <ol className="mt-12 border-l border-line">
            {JOURNEY.map((j, n) => (
              <li key={j.title} className="relative pb-10 pl-8 last:pb-0">
                <span aria-hidden className={`absolute -left-[7px] top-2 h-3 w-3 rounded-full transition-colors ${n === active ? "bg-primary shadow-[0_0_16px_#C8FF4D]" : "border border-outline bg-background"}`} />
                <button
                  type="button"
                  aria-pressed={n === active}
                  onClick={() => setActive(n)}
                  onMouseEnter={() => setActive(n)}
                  onFocus={() => setActive(n)}
                  className={`block w-full text-left transition-opacity ${n === active ? "opacity-100" : "opacity-55 hover:opacity-90"}`}
                >
                  <p className={`label ${n === active ? "text-primary" : ""}`}>{j.label}</p>
                  <h3 className="mt-1 font-headline text-2xl font-semibold md:text-3xl">{j.title}</h3>
                  <p className="mt-2 max-w-[62ch] text-sand">{j.body}</p>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div
          className="relative h-[420px] lg:col-span-6 lg:h-[560px]"
          style={{ perspective: "1100px" }}
          onPointerMove={tilt}
          onPointerLeave={resetTilt}
        >
          <div aria-hidden className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(200,255,77,0.10),transparent_62%)]" />
          <div
            ref={art}
            className="relative h-full w-full transition-transform duration-300 ease-out"
            style={{ transformStyle: "preserve-3d" }}
          >
            <svg viewBox="0 0 400 400" className="absolute inset-0 m-auto h-full max-h-[560px] w-full" role="img" aria-label="Journey orbit: each ring is a milestone, from B.Sc at the core to product engineering on the outer ring">
              {RADII.map((r, i) => (
                <g key={r} className={i === 1 ? "animate-[spin_70s_linear_infinite_reverse]" : "animate-[spin_50s_linear_infinite]"} style={{ transformOrigin: "200px 200px" }}>
                  <circle cx="200" cy="200" r={r} fill="none" stroke={i === active ? "#C8FF4D" : "#2A3340"} strokeOpacity={i === active ? 0.55 : 1} strokeDasharray={i === 1 ? "2 7" : "1 0"} />
                  <circle cx={200 + r} cy="200" r="2.5" fill="#6EA8FF" />
                </g>
              ))}
              <polyline points={fullTrail} fill="none" stroke="#2A3340" strokeWidth="1.5" />
              <polyline points={trail} fill="none" stroke="#C8FF4D" strokeWidth="2" strokeLinejoin="round" className="transition-all duration-500" />
              <circle cx="200" cy="200" r="7" fill="#C8FF4D" />
              <circle cx="200" cy="200" r="16" fill="none" stroke="#C8FF4D" strokeOpacity="0.35" className="animate-ping" style={{ transformOrigin: "200px 200px" }} />
              {NODES.map(([x, y], i) => (
                <g key={i} className="cursor-pointer" onClick={() => setActive(i)} onMouseEnter={() => setActive(i)}>
                  <circle cx={x} cy={y} r="22" fill="transparent" />
                  <circle cx={x} cy={y} r={i === active ? 9 : 6} fill={i === active ? "#C8FF4D" : "#07090D"} stroke={i === active ? "#C8FF4D" : "#A8B1BF"} strokeWidth="1.5" className="transition-all duration-300" />
                  <text x={x} y={y - 18} textAnchor="middle" className="font-headline text-[11px] uppercase tracking-[0.12em]" fill={i === active ? "#F4F7FB" : "#6F7B8C"}>
                    {SHORT[i]}
                  </text>
                </g>
              ))}
            </svg>

            <div
              className="absolute bottom-4 left-4 max-w-[260px] border-l-2 border-primary bg-background/80 px-4 py-3 backdrop-blur-sm md:bottom-10 md:left-6"
              style={{ transform: "translateZ(70px)" }}
            >
              <p className="label text-primary">{String(JOURNEY.length - active).padStart(2, "0")} / {String(JOURNEY.length).padStart(2, "0")}</p>
              <p className="mt-1 font-headline text-lg font-semibold leading-tight">{JOURNEY[active].title}</p>
            </div>
            <p className="absolute right-4 top-4 text-xs uppercase tracking-[0.12em] text-outline" style={{ transform: "translateZ(40px)" }}>
              Hover a milestone · move to tilt
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

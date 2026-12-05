import { LIFE } from "@/lib/data";
export default function Life() {
  return (
    <section id="beyond-screen" className="chapter bg-background">
      <div className="wrap">
        <p className="label mb-4">Chapter VI — Human Signal</p>
        <h2 className="headline">Life Beyond the Screen</h2>
        <p className="mt-4 max-w-[62ch] text-sand">Creative engineering is fueled by movement, curiosity, and stepping away from the monitor.</p>
        <div className="mt-12 grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
          {LIFE.map((l) => <div key={l.k} className="bg-surface p-8"><p className="label">{l.k}</p><h3 className="mt-2 font-headline text-3xl font-medium">{l.t}</h3><p className="mt-3 text-sand">{l.b}</p></div>)}
        </div>
      </div>
    </section>
  );
}

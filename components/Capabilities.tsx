const CAPABILITIES = [
  ["01", "Full-stack systems", "Resilient APIs, data models, and product interfaces designed as one coherent system."],
  ["02", "AI products", "Useful AI features built around orchestration, context, evaluation, and human control."],
  ["03", "Interactive experiences", "Spatial interfaces and motion systems that clarify structure instead of adding noise."],
];

export default function Capabilities() {
  return (
    <section className="border-b border-line bg-surface">
      <div className="wrap grid md:grid-cols-3">
        {CAPABILITIES.map(([index, title, body]) => (
          <article key={title} className="border-b border-line py-8 last:border-b-0 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0">
            <p className="label text-primary">{index}</p>
            <h2 className="mt-4 font-headline text-2xl font-semibold">{title}</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-sand">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

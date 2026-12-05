export default function Philosophy() {
  return (
    <section id="behind-the-code" className="chapter bg-surface">
      <div className="wrap grid items-center gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="label mb-4">Chapter I — Philosophy</p>
          <h2 className="display">More than writing code.</h2>
          <p className="mt-6 max-w-[62ch] font-headline text-xl leading-8 text-sand">Software is only compelling when an abstract idea becomes a calm, dependable product in someone's hands. I approach engineering as a craft of translation—bridging backend rigor, expressive interfaces, and applied AI orchestration.</p>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div><h3 className="font-semibold text-primary">Engineering Philosophy</h3><p className="mt-2 text-sand">Clean domain boundaries first, intentional motion second. Whether designing Django APIs or agentic LangGraph workflows, clarity scales further than complexity.</p></div>
            <div><h3 className="font-semibold text-primary">Curiosity &amp; Exploration</h3><p className="mt-2 text-sand">Outside the editor, swimming and travelling reset perspective—training the same patience and spatial awareness that shape my digital work.</p></div>
          </div>
        </div>
        <figure className="md:col-span-5">
          <img src="/portrait.png" alt="Portrait of Anwar Mydheen K. in a dark blazer and white shirt" width={400} height={400} className="mx-auto aspect-square w-full max-w-[400px] rounded-md border border-line object-cover" />
        </figure>
      </div>
    </section>
  );
}

const LINKS = [["Work", "#workshop"], ["System", "#constellation"], ["About", "#behind-the-code"]];
export default function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-xl">
      <div className="wrap flex h-16 items-center justify-between">
        <a href="#hero" className="flex items-center gap-3 font-headline text-base font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-xs text-primary">AM</span>
          <span>Anwar Mydheen K.</span>
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {LINKS.map(([l, h]) => <a key={h} href={h} className="text-sm font-medium text-sand transition-colors hover:text-primary">{l}</a>)}
          <span className="inline-flex items-center gap-2 text-xs text-sand"><i className="h-2 w-2 rounded-full bg-primary" /> Available</span>
          <a href="#contact" className="btn-primary !min-h-10 !px-5 !py-2">Contact</a>
        </nav>
        <a href="#contact" className="btn-primary !min-h-10 !px-4 !py-2 md:hidden">Contact</a>
      </div>
    </header>
  );
}

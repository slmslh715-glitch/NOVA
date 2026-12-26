const ITEMS = [
  "Product Design",
  "Front-end Engineering",
  "Design Systems",
  "Mobile Apps",
  "Motion & Prototyping",
  "Web Experiences",
];

export function Marquee() {
  return (
    <div className="marquee-wrap relative overflow-hidden border-y border-white/[0.07] bg-white/[0.015] py-5">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {ITEMS.map((item) => (
              <span key={item} className="flex items-center">
                <span className="whitespace-nowrap px-6 font-display text-[13px] font-medium uppercase tracking-[0.18em] text-white/70 sm:text-[15px]">
                  {item}
                </span>
                <span className="h-1.5 w-1.5 rotate-45 rounded-[2px] bg-beam/90 shadow-[0_0_10px_rgba(76,141,255,0.7)]" aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-linear-to-r from-bg to-transparent sm:w-32" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-linear-to-l from-bg to-transparent sm:w-32" />
    </div>
  );
}

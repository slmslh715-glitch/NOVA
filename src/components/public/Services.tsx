import { ArrowUpRight } from "lucide-react";
import { SERVICES } from "@/lib/content";
import { Reveal } from "./Reveal";

export function Services() {
  return (
    <section id="services" className="relative scroll-mt-20 py-24 md:py-32">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-7">
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-beam" aria-hidden="true" />
              Capabilities
            </p>
            <h2 className="mt-5 text-balance font-display text-[clamp(2rem,4.6vw,3.9rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white">
              From first sketch <br className="hidden sm:block" />
              <span className="text-mute">to final commit.</span>
            </h2>
          </Reveal>
          <Reveal className="lg:col-span-5" delay={100}>
            <p className="max-w-md text-[15px] leading-[1.8] text-mute lg:ml-auto">
              One person who can own the whole surface — strategy, pixels and production code. Fewer handoffs, fewer
              surprises, one point of accountability.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 border-t border-white/[0.08]">
          {SERVICES.map((service, index) => (
            <Reveal key={service.title} delay={index * 70}>
              <article className="group grid gap-5 border-b border-white/[0.08] py-8 transition-colors duration-300 md:grid-cols-12 md:gap-6 md:px-3 md:py-10 md:hover:bg-white/[0.018]">
                <div className="flex items-center gap-4 md:col-span-1 md:block">
                  <span className="font-mono text-[11px] tracking-[0.2em] text-beam">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="md:col-span-5">
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-white transition-colors duration-300 group-hover:text-beam-soft md:text-[30px]">
                    {service.title}
                  </h3>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-mute">{service.tag}</p>
                </div>
                <div className="md:col-span-6">
                  <p className="max-w-xl text-[15px] leading-[1.8] text-mute">{service.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${service.title} deliverables`}>
                    {service.deliverables.map((item) => (
                      <li
                        key={item}
                        className="rounded-full border border-white/[0.1] bg-white/[0.025] px-3 py-1.5 text-[12.5px] text-white/70 transition-colors duration-300 group-hover:border-white/[0.16]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={80}>
          <div className="mt-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <p className="text-[15px] text-mute">Not sure which of these fits your project? Start with a short call.</p>
            <a href="#contact" className="btn btn-ghost group !min-h-[44px]">
              Tell me about it
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

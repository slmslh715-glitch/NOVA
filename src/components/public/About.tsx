import { Activity, ArrowUpRight, Clock, MapPin, Sparkles } from "lucide-react";
import type { Settings } from "@/lib/settings";
import { TOOLBOX } from "@/lib/content";
import { Reveal } from "./Reveal";

function Sparkline() {
  return (
    <svg viewBox="0 0 120 36" className="ml-auto h-9 w-28" aria-hidden="true">
      <defs>
        <linearGradient id="ag-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4c8dff" stopOpacity="0.38" />
          <stop offset="1" stopColor="#4c8dff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M2 27 L14 22 L22 25 L32 16 L42 20 L52 12 L60 15 L70 8 L82 12 L92 6 L102 9 L118 3 L118 34 L2 34 Z"
        fill="url(#ag-spark)"
      />
      <path
        d="M2 27 L14 22 L22 25 L32 16 L42 20 L52 12 L60 15 L70 8 L82 12 L92 6 L102 9 L118 3"
        fill="none"
        stroke="#7fb0ff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function About({ settings }: { settings: Settings }) {
  const paragraphs = settings.bio.split(/\n\s*\n/).filter(Boolean);
  const lighthouse = settings.stats.find((s) => /lighthouse/i.test(s.label))?.value ?? "98";

  const rows = [
    { icon: Activity, label: "Availability", value: "Open for work", pill: "Open", tone: "ok" as const },
    { icon: Clock, label: "Response time", value: "Under 24 hours", pill: "Fast", tone: "ok" as const },
    { icon: MapPin, label: "Based in", value: settings.location, pill: "", tone: "none" as const },
    { icon: Sparkles, label: "Focus", value: settings.role, pill: "", tone: "none" as const },
  ];

  return (
    <section id="about" className="relative scroll-mt-20 overflow-hidden py-24 md:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute -right-56 top-1/4 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.1),transparent)]" />
      <div className="shell relative">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="eyebrow flex items-center gap-3">
                <span className="h-px w-8 bg-beam" aria-hidden="true" />
                About
              </p>
              <h2 className="mt-5 max-w-2xl text-balance font-display text-[clamp(1.9rem,3.9vw,3.2rem)] font-bold leading-[1.12] tracking-[-0.03em] text-white">
                Half designer, half engineer — <span className="text-mute">fully accountable for the result.</span>
              </h2>
            </Reveal>

            <Reveal delay={90}>
              <div className="mt-8 max-w-[62ch] space-y-5">
                {paragraphs.map((text, i) => (
                  <p key={i} className="text-[15px] leading-[1.85] text-mute sm:text-base">
                    {text}
                  </p>
                ))}
              </div>
            </Reveal>

            <Reveal delay={150}>
              <div className="mt-10">
                <p className="eyebrow mb-4">Daily toolbox</p>
                <ul className="flex flex-wrap gap-2">
                  {TOOLBOX.map((tool) => (
                    <li
                      key={tool}
                      className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-[13px] text-white/75 transition-all duration-200 hover:-translate-y-0.5 hover:border-beam/40 hover:text-white"
                    >
                      {tool}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={200}>
              <a href="#contact" className="btn btn-beam group mt-10">
                Work with me
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            </Reveal>
          </div>

          <Reveal className="lg:col-span-5" delay={120}>
            <div className="glass-strong relative overflow-hidden rounded-[28px] p-5 sm:p-6">
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-beam/20 blur-[80px]" />
              <div className="relative">
                <div className="flex items-center justify-between px-1">
                  <p className="eyebrow !text-white/70">At a glance</p>
                  <span className="pill !border-white/10 !text-white/70">Overview</span>
                </div>

                <div className="mt-4 rounded-[20px] border border-white/[0.09] bg-[linear-gradient(150deg,rgba(255,255,255,0.09),rgba(255,255,255,0.025))] p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[13px] text-white/70">Avg. Lighthouse score</p>
                      <p className="tabular mt-2 font-display text-[34px] font-semibold leading-none text-white">
                        {lighthouse}
                        <span className="ml-1 text-base font-normal text-mute">/ 100</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <Sparkline />
                      <span className="pill !mt-1 !inline-flex !border-ok/25 !bg-ok/[0.08] !text-ok">Normal</span>
                    </div>
                  </div>
                </div>

                <ul className="mt-3 space-y-2.5">
                  {rows.map((row) => {
                    const Icon = row.icon;
                    return (
                      <li
                        key={row.label}
                        className="flex items-center gap-3 rounded-[18px] border border-white/[0.07] bg-white/[0.03] px-4 py-3 transition-colors duration-200 hover:bg-white/[0.055]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-beam/30 bg-beam/15">
                          <Icon className="h-4 w-4 text-beam-soft" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 text-[13px] text-white/70">{row.label}</span>
                        <span className="max-w-[52%] truncate text-right text-[13.5px] font-medium text-white" title={row.value}>
                          {row.value}
                        </span>
                        {row.pill && (
                          <span className="pill !border-ok/25 !bg-ok/[0.08] !px-2 !py-1 !text-[9px] !text-ok">{row.pill}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 flex items-center justify-between rounded-[18px] border border-white/[0.07] bg-black/25 px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="animate-pulse-dot absolute inline-flex h-full w-full rounded-full bg-ok" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
                    </span>
                    <span className="text-[13px] text-white/80">{settings.availability}</span>
                  </div>
                  <a
                    href={`mailto:${settings.email}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-beam-soft transition-colors hover:text-white"
                  >
                    Say hello
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

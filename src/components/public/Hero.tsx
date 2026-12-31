import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { Settings } from "@/lib/settings";
import { CoreOrb } from "./CoreOrb";
import { activeSocials } from "./socials";

export function Hero({ settings }: { settings: Settings }) {
  const socials = activeSocials(settings);
  const words = `${settings.heroLeft} ${settings.heroRight}`.trim();

  return (
    <section className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[72px]">
      <h1 className="sr-only">
        {words} — {settings.role}
      </h1>
      {/* Ambient light + vignette */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[6%] h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.17),transparent)] blur-2xl" />
        <div className="absolute -left-48 top-1/3 h-[460px] w-[460px] rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.08),transparent)]" />
        <div className="absolute -right-40 bottom-24 h-[380px] w-[380px] rounded-full bg-[radial-gradient(closest-side,rgba(98,224,255,0.06),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent to-bg" />
      </div>

      {/* Ghost role wordmark */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[15%] select-none overflow-hidden sm:top-[17%]">
        <div className="ghost-text whitespace-nowrap text-center font-display text-[clamp(3rem,13vw,11rem)] font-extrabold leading-none tracking-[-0.045em]">
          {settings.role.toUpperCase()}
        </div>
      </div>

      {/* Desktop stage */}
      <div className="shell relative hidden flex-1 flex-col justify-center py-8 lg:flex">
        <div className="relative mx-auto h-[min(64vh,640px)] min-h-[540px] w-full max-w-[1320px]">
          {/* Status */}
          <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 animate-fade">
            <span className="pill glass !border-white/10 !text-white/80">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="animate-pulse-dot absolute inline-flex h-full w-full rounded-full bg-ok" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-ok" />
              </span>
              {settings.availability}
            </span>
          </div>

          {/* Signature vortex */}
          <div className="absolute left-1/2 top-1/2 z-0 aspect-square w-[min(54vw,560px)] -translate-x-1/2 -translate-y-1/2 animate-fade">
            <CoreOrb />
          </div>

          {/* Split wordmark */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 items-center justify-between px-14 font-display text-[clamp(2.5rem,4.3vw,4.1rem)] font-extrabold leading-[0.9] tracking-[-0.045em] text-white xl:px-16"
          >
            <span className="animate-rise block">
              {settings.heroLeft}
            </span>
            <span className="animate-rise block [animation-delay:120ms]">
              {settings.heroRight}
            </span>
          </div>

          {/* Social rail */}
          {socials.length > 0 && (
            <div className="absolute left-0 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2.5">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={settings.socials[s.key]}
                  target="_blank"
                  rel="noopener noreferrer me"
                  aria-label={s.label}
                  title={s.label}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] font-mono text-[10px] tracking-[0.08em] text-mute transition-all duration-200 hover:-translate-y-0.5 hover:border-beam/50 hover:bg-beam/10 hover:text-white"
                >
                  {s.code}
                </a>
              ))}
              <span className="mt-2 h-20 w-px bg-linear-to-b from-white/25 to-transparent" aria-hidden="true" />
            </div>
          )}

          {/* Tagline + actions */}
          <div className="absolute bottom-0 right-0 z-20 flex w-[320px] flex-col gap-5 xl:w-[360px]">
            <p className="text-[15px] leading-[1.75] text-mute">{settings.tagline}</p>
            <div className="flex items-center gap-3">
              <a href="#work" className="btn btn-beam group">
                Explore work
                <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true" />
              </a>
              <a href="#contact" className="btn btn-ghost group">
                Contact me
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Corner index */}
          <div className="absolute bottom-0 left-16 z-20 hidden items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-mute/70 xl:flex" aria-hidden="true">
            <span className="h-px w-10 bg-white/20" />
            Portfolio — {new Date().getFullYear()}
          </div>
        </div>
      </div>

      {/* Mobile stage */}
      <div className="shell relative z-10 flex flex-1 flex-col items-center justify-center pb-10 pt-8 text-center lg:hidden">
        <span className="pill glass !border-white/10 !text-white/80">
          <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
            <span className="animate-pulse-dot absolute inline-flex h-full w-full rounded-full bg-ok" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-ok" />
          </span>
          {settings.availability}
        </span>

        <div className="relative mt-1 h-[300px] w-full max-w-[420px] sm:h-[360px]">
          <CoreOrb />
        </div>

        <div aria-hidden="true" className="mt-1 font-display text-[clamp(2.4rem,11.5vw,4.2rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white">
          <span className="block animate-rise">{settings.heroLeft}</span>
          <span className="block animate-rise [animation-delay:110ms]">{settings.heroRight}</span>
        </div>

        <p className="mt-5 max-w-md text-pretty text-[15px] leading-[1.75] text-mute">{settings.tagline}</p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a href="#work" className="btn btn-beam">
            Explore work
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href="#contact" className="btn btn-ghost">
            Contact me
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {socials.length > 0 && (
          <div className="mt-8 flex items-center gap-2.5">
            {socials.map((s) => (
              <a
                key={s.key}
                href={settings.socials[s.key]}
                target="_blank"
                rel="noopener noreferrer me"
                aria-label={s.label}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] font-mono text-[10px] tracking-[0.08em] text-mute transition hover:border-beam/50 hover:text-white"
              >
                {s.code}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Stats strip */}
      <div className="relative z-10 border-t border-white/[0.07] bg-black/20">
        <div className="shell grid grid-cols-2 md:grid-cols-4">
          {settings.stats.map((stat, i) => (
            <div
              key={`${stat.label}-${i}`}
              className="flex items-baseline gap-2.5 border-white/[0.06] py-5 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0"
            >
              <span className="tabular font-display text-2xl font-semibold text-white sm:text-[28px]">{stat.value}</span>
              <span className="font-mono text-[10px] uppercase leading-tight tracking-[0.18em] text-mute sm:text-[11px]">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

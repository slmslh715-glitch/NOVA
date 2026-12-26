import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import type { Settings } from "@/lib/settings";
import { activeSocials } from "./socials";

export function Footer({ settings }: { settings: Settings }) {
  const socials = activeSocials(settings);
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.07] bg-[#04050a]">
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-beam/[0.09] blur-[130px]" aria-hidden="true" />

      <div className="shell relative">
        <div className="grid gap-12 py-16 md:grid-cols-12 md:py-20">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label={`${settings.brandName} — home`}>
              <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
                <span className="absolute inset-0 rounded-full border border-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{settings.brandName}</span>
            </Link>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-mute">
              {settings.role}. Designing and building digital products that feel considered from the first pixel to the last commit.
            </p>
            <a
              href={`mailto:${settings.email}`}
              className="mt-6 inline-flex items-center gap-2 font-display text-lg font-medium text-white transition-colors hover:text-beam-soft sm:text-xl"
            >
              {settings.email}
              <ArrowUpRight className="h-4 w-4 text-beam" aria-hidden="true" />
            </a>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <p className="eyebrow mb-5">Explore</p>
            <ul className="space-y-3 text-[15px]">
              <li>
                <Link href="/work" className="text-mute transition-colors hover:text-white">
                  All work
                </Link>
              </li>
              <li>
                <Link href="/#services" className="text-mute transition-colors hover:text-white">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/#about" className="text-mute transition-colors hover:text-white">
                  About
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="text-mute transition-colors hover:text-white">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="text-mute/70 transition-colors hover:text-white">
                  Admin
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="eyebrow mb-5">Elsewhere</p>
            {socials.length ? (
              <ul className="space-y-3 text-[15px]">
                {socials.map((s) => (
                  <li key={s.key}>
                    <a
                      href={settings.socials[s.key]}
                      target="_blank"
                      rel="noopener noreferrer me"
                      className="inline-flex items-center gap-1.5 text-mute transition-colors hover:text-white"
                    >
                      {s.label}
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[15px] text-mute/70">Links coming soon.</p>
            )}
          </div>
        </div>

        <div className="pointer-events-none -mb-3 select-none overflow-hidden sm:-mb-5" aria-hidden="true">
          <div className="ghost-text whitespace-nowrap text-center font-display text-[19.5vw] font-extrabold leading-[0.78] tracking-[-0.03em]">
            {settings.brandName}
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.07] py-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mute/80">
            © {year} {settings.brandName} — All rights reserved
          </p>
          <div className="flex items-center gap-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-mute/80">
              Designed &amp; built in-house
            </span>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-mute transition hover:border-white/25 hover:text-white"
              aria-label="Back to top"
            >
              Top
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

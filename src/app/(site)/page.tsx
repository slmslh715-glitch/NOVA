import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { About } from "@/components/public/About";
import { ContactForm } from "@/components/public/ContactForm";
import { Hero } from "@/components/public/Hero";
import { JsonLd } from "@/components/public/JsonLd";
import { Marquee } from "@/components/public/Marquee";
import { Reveal } from "@/components/public/Reveal";
import { Services } from "@/components/public/Services";
import { WorkGrid } from "@/components/public/WorkGrid";
import { activeSocials } from "@/components/public/socials";
import { getSettings, listProjects } from "@/lib/queries";
import { absoluteUrl, DEFAULT_DESCRIPTION, DEFAULT_TITLE, socialMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  ...socialMetadata({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, url: "/" }),
};

export default async function HomePage() {
  const settings = await getSettings();
  const projects = await listProjects();
  const socials = activeSocials(settings);
  const sameAs = Object.values(settings.socials).filter((value) => value.trim() !== "");
  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        url: absoluteUrl("/"),
        name: settings.brandName,
        description: DEFAULT_DESCRIPTION,
        inLanguage: "en",
      },
      {
        "@type": "Person",
        "@id": `${absoluteUrl("/")}#person`,
        name: settings.brandName,
        jobTitle: settings.role,
        description: settings.tagline || DEFAULT_DESCRIPTION,
        url: absoluteUrl("/"),
        email: `mailto:${settings.email}`,
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
    ],
  };

  return (
    <>
      <JsonLd data={homeJsonLd} />
      <Hero settings={settings} />
      <Marquee />

      <section id="work" className="relative scroll-mt-20 py-24 md:py-32">
        <div className="shell">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <Reveal>
              <p className="eyebrow flex items-center gap-3">
                <span className="h-px w-8 bg-beam" aria-hidden="true" />
                Selected work
              </p>
              <h2 className="mt-5 max-w-2xl text-balance font-display text-[clamp(2rem,4.6vw,3.9rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white">
                Work built to be <span className="text-beam-soft">used</span>, not just looked at.
              </h2>
            </Reveal>
            <Reveal delay={100} className="shrink-0">
              <Link href="/work" className="btn btn-ghost group">
                View all work
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Reveal>
          </div>

          <div className="mt-10 md:mt-12">
            <WorkGrid projects={projects} />
          </div>
        </div>
      </section>

      <Services />

      <About settings={settings} />

      <section id="contact" className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.07] py-24 md:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 bottom-0 h-[520px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.13),transparent)]"
        />
        <div className="shell relative grid gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="eyebrow flex items-center gap-3">
                <span className="h-px w-8 bg-beam" aria-hidden="true" />
                Contact
              </p>
              <h2 className="mt-5 text-balance font-display text-[clamp(2rem,4vw,3.3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
                Let&apos;s build something people <span className="text-beam-soft">remember.</span>
              </h2>
              <p className="mt-6 max-w-md text-[15px] leading-[1.8] text-mute">
                Whether you have a full brief or just a rough idea — tell me where you are and where you want to get to.
                I read every message myself.
              </p>
            </Reveal>

            <Reveal delay={110}>
              <div className="mt-9 space-y-3">
                <a
                  href={`mailto:${settings.email}`}
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-5 py-4 transition-all duration-200 hover:border-beam/40 hover:bg-beam/[0.06]"
                >
                  <div>
                    <p className="eyebrow mb-1 !text-[10px]">Email</p>
                    <p className="text-[15px] font-medium text-white">{settings.email}</p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white transition-colors group-hover:border-beam group-hover:bg-beam">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </a>

                <div className="flex items-center gap-3 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-5 py-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-beam/30 bg-beam/15">
                    <MapPin className="h-4 w-4 text-beam-soft" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="eyebrow mb-1 !text-[10px]">Based in</p>
                    <p className="text-[15px] font-medium text-white">{settings.location}</p>
                  </div>
                </div>
              </div>

              {socials.length > 0 && (
                <div className="mt-8">
                  <p className="eyebrow mb-3">Elsewhere</p>
                  <div className="flex flex-wrap gap-2">
                    {socials.map((s) => (
                      <a
                        key={s.key}
                        href={settings.socials[s.key]}
                        target="_blank"
                        rel="noopener noreferrer me"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/[0.1] px-3.5 py-2 text-[13px] text-mute transition hover:border-white/25 hover:text-white"
                      >
                        {s.label}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </Reveal>
          </div>

          <Reveal className="lg:col-span-7" delay={140}>
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </>
  );
}

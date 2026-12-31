import type { Metadata } from "next";
import { JsonLd } from "@/components/public/JsonLd";
import { WorkGrid } from "@/components/public/WorkGrid";
import { listProjects } from "@/lib/queries";
import { absoluteUrl, SITE_NAME, socialMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

const WORK_DESCRIPTION = "Selected app, web and design system projects — case studies, process and outcomes.";

export const metadata: Metadata = {
  title: "Work",
  description: WORK_DESCRIPTION,
  alternates: { canonical: "/work" },
  ...socialMetadata({ title: `Work — ${SITE_NAME}`, description: WORK_DESCRIPTION, url: "/work" }),
};

const workJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${absoluteUrl("/work")}#page`,
      url: absoluteUrl("/work"),
      name: `Work — ${SITE_NAME}`,
      description: WORK_DESCRIPTION,
      inLanguage: "en",
      isPartOf: { "@id": `${absoluteUrl("/")}#website` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Work", item: absoluteUrl("/work") },
      ],
    },
  ],
};

export default async function WorkPage() {
  const projects = await listProjects();

  return (
    <div className="relative pt-[72px]">
      <JsonLd data={workJsonLd} />
      <section className="relative overflow-hidden pb-10 pt-14 md:pb-14 md:pt-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[440px] w-[860px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.14),transparent)]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-4 select-none overflow-hidden">
          <div className="ghost-text whitespace-nowrap text-center font-display text-[clamp(4rem,19vw,16rem)] font-extrabold leading-none tracking-[-0.05em]">
            ALL WORK
          </div>
        </div>
        <div className="shell relative">
          <p className="eyebrow flex items-center gap-3">
            <span className="h-px w-8 bg-beam" aria-hidden="true" />
            Archive — {String(projects.length).padStart(2, "0")} projects
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.6rem,7vw,6rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white">
            All work<span className="text-beam">.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-[1.8] text-mute">
            A selection of apps, websites and systems I&apos;ve designed and built. Filter by category, or search for a
            platform or tool.
          </p>
        </div>
      </section>

      <section className="shell pb-24 md:pb-32">
        <h2 className="sr-only">Projects</h2>
        <WorkGrid projects={projects} searchable />
      </section>
    </div>
  );
}

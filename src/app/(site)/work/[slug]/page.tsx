import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Link2 } from "lucide-react";
import { JsonLd } from "@/components/public/JsonLd";
import { ProjectImage } from "@/components/public/ProjectImage";
import { Reveal } from "@/components/public/Reveal";
import { ViewTracker } from "@/components/public/ViewTracker";
import { Story } from "@/lib/markdown";
import { getNextProject, getProjectBySlug } from "@/lib/queries";
import { absoluteUrl, DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, DEFAULT_TWITTER_IMAGE, isoDate, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };

  const path = `/work/${project.slug}`;
  const description = project.excerpt || DEFAULT_DESCRIPTION;
  return {
    title: project.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: project.title,
      description,
      images: project.cover ? [project.cover] : [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description,
      images: project.cover ? [project.cover] : [DEFAULT_TWITTER_IMAGE],
    },
  };
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const next = await getNextProject(project.slug);
  const projectUrl = absoluteUrl(`/work/${project.slug}`);
  const published = isoDate(project.createdAt);
  const modified = isoDate(project.updatedAt);
  const coverImage = project.cover
    ? project.cover.startsWith("http")
      ? project.cover
      : absoluteUrl(project.cover)
    : undefined;
  const facts = [
    { label: "Client", value: project.client },
    { label: "Role", value: project.role },
    { label: "Year", value: project.year },
    { label: "Category", value: project.category },
  ].filter((f) => f.value);
  const projectJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${projectUrl}#work`,
        name: project.title,
        description: project.excerpt || DEFAULT_DESCRIPTION,
        url: projectUrl,
        genre: project.category,
        ...(coverImage ? { image: coverImage } : {}),
        ...(published ? { datePublished: published } : {}),
        ...(modified ? { dateModified: modified } : {}),
        ...(project.tags.length > 0 ? { keywords: project.tags.join(", ") } : {}),
        ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
        creator: { "@type": "Person", name: SITE_NAME, url: absoluteUrl("/") },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Work", item: absoluteUrl("/work") },
          { "@type": "ListItem", position: 3, name: project.title, item: projectUrl },
        ],
      },
    ],
  };

  return (
    <article className="relative pt-[72px]">
      <JsonLd data={projectJsonLd} />
      <ViewTracker slug={project.slug} />

      <header className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.13),transparent)]"
        />
        <div className="shell relative pt-10 md:pt-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-mute">
            <Link href="/work" className="inline-flex min-h-[40px] items-center gap-1.5 transition-colors hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Work
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-white/70">{project.category}</span>
          </nav>

          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <span className="pill !border-beam/35 !bg-beam/10 !text-beam-soft">{project.category}</span>
            {project.year && <span className="pill">{project.year}</span>}
            {project.featured && <span className="pill !border-white/20 !text-white/80">Featured</span>}
          </div>

          <h1 className="mt-6 max-w-5xl text-balance font-display text-[clamp(2.1rem,5.4vw,4.6rem)] font-bold leading-[1.02] tracking-[-0.035em] text-white">
            {project.title}
          </h1>
          {project.excerpt && (
            <p className="mt-6 max-w-2xl text-pretty text-[17px] leading-[1.7] text-mute md:text-xl">{project.excerpt}</p>
          )}

          {project.cover && (
            <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-[26px] border border-white/[0.09] bg-surface md:mt-14 md:aspect-[16/9] md:rounded-[32px]">
              <ProjectImage
                src={project.cover}
                alt={`${project.title} — cover`}
                sizes="(min-width: 1360px) 1248px, 100vw"
                priority
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.08]" />
            </div>
          )}

          {facts.length > 0 && (
            <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-white/[0.08] py-7 md:grid-cols-4">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="eyebrow !text-[10px]">{fact.label}</dt>
                  <dd className="mt-2 text-[15px] font-medium leading-snug text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      <div className="shell grid gap-12 py-16 md:py-24 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="glass sticky top-28 rounded-[26px] p-6">
            <p className="eyebrow mb-5">Project sheet</p>
            <dl className="space-y-4">
              {facts.map((fact) => (
                <div key={fact.label} className="flex items-start justify-between gap-4 border-b border-white/[0.06] pb-4 last:border-b-0 last:pb-0">
                  <dt className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute">{fact.label}</dt>
                  <dd className="text-right text-[14px] font-medium text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>

            {project.tags.length > 0 && (
              <div className="mt-6">
                <p className="eyebrow mb-3 !text-[10px]">Stack &amp; tools</p>
                <ul className="flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <li key={tag} className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-[12.5px] text-white/75">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(project.liveUrl || project.repoUrl) && (
              <div className="mt-6 flex flex-col gap-2.5">
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-beam w-full !min-h-[44px] !text-[13px]">
                    View live site
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                {project.repoUrl && (
                  <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost w-full !min-h-[44px] !text-[13px]">
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    Source code
                  </a>
                )}
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-beam/25 bg-beam/[0.07] p-4">
              <p className="text-[14px] leading-relaxed text-white/85">Want results like this for your product?</p>
              <Link href="/#contact" className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-[13.5px] font-medium text-beam-soft transition-colors hover:text-white">
                Start a similar project
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-8">
          <Story content={project.content} />

          {project.gallery.length > 0 && (
            <div className="mt-14">
              <p className="eyebrow mb-5">Gallery</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {project.gallery.map((src, i) => (
                  <div key={`${src}-${i}`} className="relative aspect-[4/3] overflow-hidden rounded-[20px] border border-white/[0.08] bg-surface">
                    <ProjectImage
                      src={src}
                      alt={`${project.title} — view ${i + 1}`}
                      sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {next && (
        <section className="border-t border-white/[0.07]">
          <div className="shell py-16 md:py-20">
            <Reveal>
              <div className="flex items-end justify-between gap-6">
                <div>
                  <p className="eyebrow">Next project</p>
                  <h2 className="mt-3 max-w-2xl text-balance font-display text-[clamp(1.8rem,3.8vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
                    {next.title}
                  </h2>
                </div>
                <Link
                  href={`/work/${next.slug}`}
                  aria-label={`Open next project: ${next.title}`}
                  className="group flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-all duration-300 hover:border-beam hover:bg-beam"
                >
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
              {next.cover ? (
                <Link
                  href={`/work/${next.slug}`}
                  className="group relative mt-8 block aspect-[16/8] overflow-hidden rounded-[24px] border border-white/[0.08] md:aspect-[16/6.5]"
                >
                  <ProjectImage
                    src={next.cover}
                    alt={`${next.title} — cover`}
                    sizes="(min-width: 1360px) 1248px, 100vw"
                    className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </Link>
              ) : (
                <Link href={`/work/${next.slug}`} className="group mt-8 block overflow-hidden rounded-[24px] border border-white/[0.08]">
                  <div className="flex aspect-[16/7] items-center justify-center bg-surface-2 font-display text-2xl text-white/40">
                    {next.title}
                  </div>
                </Link>
              )}
            </Reveal>
          </div>
        </section>
      )}
    </article>
  );
}

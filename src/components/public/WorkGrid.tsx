"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { Project } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { ProjectImage } from "./ProjectImage";

export type CardProject = Pick<
  Project,
  "id" | "slug" | "title" | "category" | "excerpt" | "cover" | "year" | "featured" | "tags"
>;

function ProjectCard({ project, index, wide }: { project: CardProject; index: number; wide: boolean }) {
  return (
    <Link
      href={`/work/${project.slug}`}
      className={cn("group relative block outline-offset-4", wide && "md:col-span-2")}
      aria-label={`View case study: ${project.title}`}
    >
      <article
        className={cn(
          "relative overflow-hidden rounded-[24px] border border-white/[0.08] bg-surface transition-all duration-500 ease-out",
          "group-hover:-translate-y-1 group-hover:border-beam/40 group-hover:shadow-[0_34px_90px_-36px_rgba(76,141,255,0.55)]",
          wide ? "aspect-[4/3] sm:aspect-[16/9] md:aspect-[16/7.4]" : "aspect-[4/3] md:aspect-[16/11]",
        )}
      >
        {project.cover ? (
          <ProjectImage
            src={project.cover}
            alt={`${project.title} — ${project.category} project cover`}
            sizes={wide ? "(min-width: 1360px) 1248px, 100vw" : "(min-width: 1360px) 612px, (min-width: 768px) 50vw, 100vw"}
            className="transition-transform duration-[900ms] ease-out group-hover:scale-[1.045]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(120%_120%_at_20%_10%,rgba(76,141,255,0.35),transparent_55%),linear-gradient(160deg,#0d1119,#05060a)]">
            <span className="font-display text-6xl font-extrabold text-white/10">{project.title.charAt(0)}</span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,6,10,0.26)_0%,rgba(5,6,10,0.04)_20%,rgba(5,6,10,0.64)_44%,rgba(5,6,10,0.93)_70%,rgba(5,6,10,0.97)_100%)] lg:bg-[linear-gradient(180deg,rgba(5,6,10,0.22)_0%,rgba(5,6,10,0)_32%,rgba(5,6,10,0.55)_62%,rgba(5,6,10,0.94)_100%)]"
        />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5 md:p-6">
          <span className="pill glass !border-white/15 !text-white/85">
            {String(index + 1).padStart(2, "0")} — {project.category}
          </span>
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-md transition-all duration-300 group-hover:border-beam group-hover:bg-beam"
          >
            <ArrowUpRight className="h-[18px] w-[18px] transition-transform duration-300 group-hover:rotate-45" />
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {project.tags.slice(0, wide ? 4 : 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/[0.12] bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/70 backdrop-blur-sm"
              >
                {tag}
              </span>
            ))}
            {project.year && (
              <span className="ml-auto hidden font-mono text-[11px] tracking-[0.1em] text-white/60 sm:inline">
                {project.year}
              </span>
            )}
          </div>
          <h3
            className={cn(
              "font-display font-semibold tracking-tight text-white",
              wide ? "text-2xl md:text-[34px] md:leading-[1.12]" : "text-xl md:text-[26px] md:leading-[1.15]",
            )}
          >
            {project.title}
          </h3>
          <p
            className={cn(
              "mt-2 max-w-xl text-[14px] leading-relaxed text-white/65",
              wide ? "md:text-[15px]" : "line-clamp-2",
            )}
          >
            {project.excerpt}
          </p>
        </div>
      </article>
    </Link>
  );
}

export function WorkGrid({ projects, searchable = false }: { projects: CardProject[]; searchable?: boolean }) {
  const categories = useMemo(() => ["All", ...Array.from(new Set(projects.map((p) => p.category)))], [projects]);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchCategory = filter === "All" || p.category === filter;
      const haystack = [p.title, p.category, p.excerpt, ...p.tags].join(" ").toLowerCase();
      return matchCategory && (!q || haystack.includes(q));
    });
  }, [projects, filter, query]);

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects by category">
          {categories.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                aria-pressed={active}
                className={cn(
                  "min-h-[40px] cursor-pointer rounded-full px-4 py-2 text-[13px] font-medium transition-all duration-200",
                  active
                    ? "bg-white text-[#06070b] shadow-[0_8px_24px_-10px_rgba(255,255,255,0.45)]"
                    : "border border-white/10 bg-white/[0.02] text-mute hover:border-white/25 hover:text-white",
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          {searchable && (
            <label className="relative block w-full md:w-[260px]">
              <span className="sr-only">Search projects</span>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects…"
                className="field !min-h-[44px] !rounded-full !py-2.5 !pl-11 !text-[14px]"
              />
            </label>
          )}
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.18em] text-mute" aria-live="polite">
            {String(visible.length).padStart(2, "0")} {visible.length === 1 ? "project" : "projects"}
          </span>
        </div>
      </div>

      {visible.length > 0 ? (
        <div key={filter} className="mt-8 grid grid-cols-1 gap-5 md:mt-10 md:grid-cols-2 md:gap-6">
          {visible.map((project, i) => {
            const wide = i === 0 && project.featured;
            return (
              <div
                key={project.id}
                className={cn("animate-pop", wide && "md:col-span-2")}
                style={{ animationDelay: `${Math.min(i, 5) * 55}ms` }}
              >
                <ProjectCard project={project} index={i} wide={wide} />
              </div>
            );
          })}
          <Link
            href="/#contact"
            className="group animate-pop relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-[24px] border border-dashed border-white/15 bg-white/[0.02] p-7 transition-all duration-300 hover:border-beam/50 hover:bg-beam/[0.06]"
            style={{ animationDelay: `${Math.min(visible.length, 5) * 55}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow">Next slot</span>
              <span
                aria-hidden="true"
                className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/15"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_16px_rgba(76,141,255,0.9)]" />
                <span className="animate-spin-slower absolute inset-1 rounded-full border border-dashed border-white/20" />
              </span>
            </div>
            <div>
              <h3 className="font-display text-2xl font-semibold tracking-tight text-white md:text-[28px]">
                Yours could be next.
              </h3>
              <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-mute">
                Have an idea that deserves a sharper interface? Tell me where it needs to go.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-[14px] font-medium text-beam-soft">
              Start a conversation
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        </div>
      ) : (
        <div className="mt-10 flex flex-col items-center justify-center rounded-[24px] border border-dashed border-white/12 px-6 py-16 text-center">
          <div className="mb-5 h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_18px_rgba(76,141,255,0.9)]" aria-hidden="true" />
          <p className="font-display text-xl font-semibold text-white">Nothing matches that filter.</p>
          <p className="mt-2 max-w-sm text-sm text-mute">
            Try another category or clear the search to see the full body of work.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("All");
              setQuery("");
            }}
            className="btn btn-ghost mt-6 !min-h-[42px] !py-2.5"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

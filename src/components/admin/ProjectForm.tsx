"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Globe,
  Images,
  Loader2,
  Pencil,
  Plus,
  Save,
  Settings2,
  Tag,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { GalleryEditor } from "@/components/admin/GalleryEditor";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { PageHeader } from "@/components/admin/PageHeader";
import { SectionCard } from "@/components/admin/SectionCard";
import { Toast, type ToastState, makeToast } from "@/components/admin/Toast";
import { Story } from "@/lib/markdown";
import type { Project } from "@/lib/queries";
import { cn, slugify } from "@/lib/utils";

type FormModel = {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  cover: string | null;
  gallery: string[];
  tagsText: string;
  role: string;
  year: string;
  client: string;
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  published: boolean;
};

function fromProject(p: Project): FormModel {
  return {
    title: p.title,
    slug: p.slug,
    category: p.category,
    excerpt: p.excerpt,
    content: p.content,
    cover: p.cover,
    gallery: p.gallery,
    tagsText: p.tags.join(", "),
    role: p.role,
    year: p.year,
    client: p.client,
    liveUrl: p.liveUrl,
    repoUrl: p.repoUrl,
    featured: p.featured,
    published: p.published,
  };
}

const EMPTY_FORM: FormModel = {
  title: "",
  slug: "",
  category: "",
  excerpt: "",
  content: "",
  cover: null,
  gallery: [],
  tagsText: "",
  role: "",
  year: String(new Date().getFullYear()),
  client: "",
  liveUrl: "",
  repoUrl: "",
  featured: false,
  published: true,
};

function liveSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(",")) {
    const tag = part.trim().slice(0, 24);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 12) break;
  }
  return out;
}

const LABEL = "mb-2 block text-[13px] font-medium text-white/85";

function Toggle({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p id={`${id}-label`} className="text-[13.5px] font-medium text-white">
          {label}
        </p>
        <p id={`${id}-desc`} className="mt-0.5 text-[12px] leading-relaxed text-mute">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-desc`}
        onClick={() => onChange(!checked)}
        className="-mx-2 -mb-2 -mt-1.5 flex h-10 w-[60px] shrink-0 items-center justify-center rounded-full"
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative block h-6 w-11 rounded-full border transition-colors duration-200",
            checked ? "border-beam/60 bg-beam" : "border-white/15 bg-white/[0.07]",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow-sm transition-all duration-200",
              checked ? "left-[calc(100%-18px)]" : "left-0.5",
            )}
          />
        </span>
      </button>
    </div>
  );
}

export function ProjectForm({
  mode,
  project,
  categories,
}: {
  mode: "create" | "edit";
  project?: Project;
  categories: string[];
}) {
  const router = useRouter();
  const initial = project ? fromProject(project) : EMPTY_FORM;
  const [form, setForm] = useState<FormModel>(initial);
  const [baseline, setBaseline] = useState<string>(() => JSON.stringify(initial));
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  const dirty = JSON.stringify(form) !== baseline;

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function patch<K extends keyof FormModel>(key: K, value: FormModel[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const categoryOptions = Array.from(
    new Set([...categories, "Mobile App", "Web Design", "Design System", "Branding", "Web App", "Motion"]),
  ).filter(Boolean);

  const tags = parseTags(form.tagsText);
  const slugPreview = liveSlug(form.slug.trim()) || liveSlug(form.title) || "…";

  function fail(message: string, fieldId?: string) {
    setError(message);
    bannerRef.current?.scrollIntoView({ block: "center" });
    if (fieldId) window.setTimeout(() => document.getElementById(fieldId)?.focus(), 60);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(null);

    const title = form.title.trim();
    const category = form.category.trim();
    const liveUrl = form.liveUrl.trim();
    const repoUrl = form.repoUrl.trim();

    if (title.length < 2) {
      fail("Give the project a title (at least 2 characters).", "project-title");
      return;
    }
    if (category.length < 2) {
      fail("Add a category — for example Mobile App, Web Design or Design System.", "project-category");
      return;
    }
    if (liveUrl && !/^https?:\/\//i.test(liveUrl)) {
      fail("The live site URL must start with http:// or https://.", "project-liveUrl");
      return;
    }
    if (repoUrl && !/^https?:\/\//i.test(repoUrl)) {
      fail("The source code URL must start with http:// or https://.", "project-repoUrl");
      return;
    }

    const payload = {
      title,
      slug: slugify(form.slug.trim() || title),
      category,
      excerpt: form.excerpt.trim(),
      content: form.content.replace(/\s+$/, ""),
      cover: form.cover,
      gallery: form.gallery,
      tags,
      role: form.role.trim(),
      year: form.year.trim(),
      client: form.client.trim(),
      liveUrl,
      repoUrl,
      featured: form.featured,
      published: form.published,
    };

    setSaving(true);
    try {
      const isEdit = mode === "edit" && project;
      const res = await fetch(isEdit ? `/api/admin/projects/${project.id}` : "/api/admin/projects", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { project?: Project; error?: string };
      if (!res.ok || !data.project) throw new Error(data.error ?? "Could not save the project. Try again.");

      const saved = data.project;
      if (isEdit) {
        const nextForm = fromProject(saved);
        setForm(nextForm);
        setSlugTouched(true);
        setBaseline(JSON.stringify(nextForm));
        setToast(makeToast("Changes saved."));
        router.refresh();
      } else {
        setBaseline(JSON.stringify(fromProject(saved)));
        router.push("/admin/projects");
        router.refresh();
      }
    } catch (err) {
      fail(err instanceof Error ? err.message : "Something went wrong while saving. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!project || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not delete the project.");
      }
      setBaseline(JSON.stringify(form));
      setPendingDelete(false);
      router.push("/admin/projects");
      router.refresh();
    } catch (err) {
      setDeleting(false);
      setPendingDelete(false);
      setToast(makeToast(err instanceof Error ? err.message : "Could not delete the project.", "error"));
    }
  }

  function handleCancel(event: MouseEvent<HTMLAnchorElement>) {
    if (dirty && !window.confirm("Discard unsaved changes?")) event.preventDefault();
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate id="project-form">
        <PageHeader
          eyebrow={mode === "edit" ? "Projects / Edit project" : "Projects / New project"}
          title={
            mode === "edit" && project ? (
              <>
                {project.title}
                <span className="text-beam">.</span>
              </>
            ) : (
              <>
                Add a new project<span className="text-beam">.</span>
              </>
            )
          }
          description={
            mode === "edit"
              ? "Update the story, media or visibility. Changes go live the moment you save."
              : "Tell the story behind the work, add visuals, then publish it to your portfolio."
          }
        >
          <Link href="/admin/projects" className="btn btn-ghost !min-h-[42px] !px-5 !py-2.5 !text-[13px]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All projects
          </Link>
          {mode === "edit" && project && project.published && (
            <a
              href={`/work/${project.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost !min-h-[42px] !px-5 !py-2.5 !text-[13px]"
            >
              View live
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </PageHeader>

        {error && (
          <div
            ref={bannerRef}
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/[0.08] px-4 py-3 text-[13.5px] leading-relaxed text-[#ffb1b1]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Main column */}
          <div className="min-w-0 space-y-5">
            <SectionCard icon={FileText} title="The basics">
              <div className="space-y-5">
                <div>
                  <label htmlFor="project-title" className={LABEL}>
                    Title <span className="text-beam">*</span>
                  </label>
                  <input
                    id="project-title"
                    type="text"
                    value={form.title}
                    maxLength={120}
                    onChange={(e) => {
                      const value = e.target.value;
                      setForm((f) => ({
                        ...f,
                        title: value,
                        slug: slugTouched ? f.slug : liveSlug(value),
                      }));
                    }}
                    placeholder="e.g. Pulse Health App"
                    className="field"
                    required
                    aria-required="true"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor="project-slug" className={cn(LABEL, "!mb-0")}>
                      URL slug
                    </label>
                    {slugTouched && form.title.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlugTouched(false);
                          patch("slug", liveSlug(form.title));
                        }}
                        className="inline-flex min-h-[40px] items-center text-[12px] font-medium text-beam-soft transition-colors hover:text-white"
                      >
                        Reset from title
                      </button>
                    )}
                  </div>
                  <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.035] transition-colors focus-within:border-beam/70 focus-within:bg-beam/[0.05] focus-within:ring-4 focus-within:ring-beam/[0.14]">
                    <span className="shrink-0 border-r border-white/[0.07] py-3 pl-3.5 pr-1 font-mono text-[13px] text-mute">/work/</span>
                    <input
                      id="project-slug"
                      type="text"
                      value={form.slug}
                      onChange={(e) => {
                        const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-");
                        setSlugTouched(raw.trim().length > 0);
                        patch("slug", raw);
                      }}
                      placeholder="pulse-health-app"
                      className="w-full min-w-0 bg-transparent px-1 py-3 pr-3.5 font-mono text-[13px] text-fg outline-none placeholder:text-mute"
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-mute">
                    Public address: <span className="font-mono text-white/70">/work/{slugPreview}</span> — generated from
                    the title until you edit it. Duplicate slugs get a number added automatically.
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor="project-excerpt" className={cn(LABEL, "!mb-0")}>
                      Short summary
                    </label>
                    <span className={cn("tabular font-mono text-[11px]", form.excerpt.length > 270 ? "text-warn" : "text-mute")}>
                      {form.excerpt.length}/300
                    </span>
                  </div>
                  <textarea
                    id="project-excerpt"
                    rows={3}
                    value={form.excerpt}
                    maxLength={300}
                    onChange={(e) => patch("excerpt", e.target.value)}
                    placeholder="One or two sentences that sell the project — shown on cards and at the top of the case study."
                    className="field resize-y leading-relaxed"
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard icon={Pencil} title="Story">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-[11px] text-mute">
                  <span className="text-white/70">##</span> heading · <span className="text-white/70">-</span> list ·{" "}
                  <span className="text-white/70">&gt;</span> quote · <span className="text-white/70">**</span>bold
                  <span className="text-white/70">**</span> · <span className="text-white/70">`</span>code
                  <span className="text-white/70">`</span>
                </p>
                <div
                  role="tablist"
                  aria-label="Story editor mode"
                  className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "write"}
                    onClick={() => setTab("write")}
                    className={cn(
                      "inline-flex min-h-[40px] items-center rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors",
                      tab === "write" ? "bg-white/[0.1] text-white" : "text-mute hover:text-white",
                    )}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "preview"}
                    onClick={() => setTab("preview")}
                    className={cn(
                      "inline-flex min-h-[40px] items-center rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors",
                      tab === "preview" ? "bg-white/[0.1] text-white" : "text-mute hover:text-white",
                    )}
                  >
                    Preview
                  </button>
                </div>
              </div>

              {tab === "write" ? (
                <textarea
                  id="project-content"
                  aria-label="Project story"
                  rows={18}
                  value={form.content}
                  maxLength={20000}
                  onChange={(e) => patch("content", e.target.value)}
                  placeholder={"## The challenge\nWhat problem were you solving?\n\n## The approach\n- Key decision one\n- Key decision two\n\n## The outcome\nWhat changed after launch?"}
                  className="field min-h-[420px] resize-y font-mono !text-[13px] leading-[1.75]"
                  spellCheck
                />
              ) : (
                <div
                  role="tabpanel"
                  aria-label="Story preview"
                  className="min-h-[420px] rounded-xl border border-white/10 bg-white/[0.02] p-5 md:p-6"
                >
                  {form.content.trim() ? (
                    <Story content={form.content} />
                  ) : (
                    <p className="text-[13.5px] text-mute">Nothing to preview yet — write your story in the Write tab.</p>
                  )}
                </div>
              )}
              <p className="mt-2 text-[12px] leading-relaxed text-mute">
                Blank lines separate paragraphs. Use <span className="font-mono text-white/70">##</span> for section
                headings — they are numbered automatically on the project page.
              </p>
            </SectionCard>
          </div>

          {/* Side column */}
          <div className="min-w-0 space-y-5">
            <SectionCard icon={Images} title="Cover image">
              <ImageUploader value={form.cover} onChange={(value) => patch("cover", value)} />
            </SectionCard>

            <SectionCard icon={Settings2} title="Visibility">
              <div className="space-y-5">
                <Toggle
                  id="toggle-published"
                  label="Published"
                  description="Visible on the public site. Turn off to keep it as a private draft."
                  checked={form.published}
                  onChange={(v) => patch("published", v)}
                />
                <div className="h-px bg-white/[0.06]" aria-hidden="true" />
                <Toggle
                  id="toggle-featured"
                  label="Featured"
                  description="Pinned as the wide highlight card at the top of the grid."
                  checked={form.featured}
                  onChange={(v) => patch("featured", v)}
                />
              </div>
            </SectionCard>

            <SectionCard icon={Tag} title="Details">
              <div className="space-y-4">
                <div>
                  <label htmlFor="project-category" className={LABEL}>
                    Category <span className="text-beam">*</span>
                  </label>
                  <input
                    id="project-category"
                    type="text"
                    list="project-category-options"
                    value={form.category}
                    maxLength={40}
                    onChange={(e) => patch("category", e.target.value)}
                    placeholder="Mobile App"
                    className="field"
                    autoComplete="off"
                    aria-required="true"
                  />
                  <datalist id="project-category-options">
                    {categoryOptions.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  <p className="mt-2 text-[12px] text-mute">Used for the filter chips on the work page.</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="project-year" className={LABEL}>
                      Year
                    </label>
                    <input
                      id="project-year"
                      type="text"
                      value={form.year}
                      maxLength={10}
                      onChange={(e) => patch("year", e.target.value)}
                      placeholder="2026"
                      className="field"
                      inputMode="numeric"
                    />
                  </div>
                  <div>
                    <label htmlFor="project-client" className={LABEL}>
                      Client
                    </label>
                    <input
                      id="project-client"
                      type="text"
                      value={form.client}
                      maxLength={80}
                      onChange={(e) => patch("client", e.target.value)}
                      placeholder="Self-initiated"
                      className="field"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="project-role" className={LABEL}>
                    Role
                  </label>
                  <input
                    id="project-role"
                    type="text"
                    value={form.role}
                    maxLength={80}
                    onChange={(e) => patch("role", e.target.value)}
                    placeholder="Product design, front-end"
                    className="field"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor="project-tags" className={cn(LABEL, "!mb-0")}>
                      Stack &amp; tools
                    </label>
                    <span className="tabular font-mono text-[11px] text-mute">{tags.length}/12</span>
                  </div>
                  <input
                    id="project-tags"
                    type="text"
                    value={form.tagsText}
                    onChange={(e) => patch("tagsText", e.target.value)}
                    placeholder="Figma, React, SwiftUI…"
                    className="field"
                    autoComplete="off"
                  />
                  {tags.length > 0 ? (
                    <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Tags preview">
                      {tags.map((tag) => (
                        <li key={tag} className="rounded-full border border-white/[0.1] bg-white/[0.03] px-2.5 py-1 text-[12px] text-white/75">
                          {tag}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[12px] text-mute">Separate tools with commas — up to 12.</p>
                  )}
                </div>
              </div>
            </SectionCard>

            <SectionCard icon={Images} title="Gallery">
              <GalleryEditor value={form.gallery} onChange={(next) => patch("gallery", next)} />
            </SectionCard>

            <SectionCard icon={Globe} title="Links">
              <div className="space-y-4">
                <div>
                  <label htmlFor="project-liveUrl" className={LABEL}>
                    Live site
                  </label>
                  <input
                    id="project-liveUrl"
                    type="url"
                    value={form.liveUrl}
                    maxLength={300}
                    onChange={(e) => patch("liveUrl", e.target.value)}
                    placeholder="https://…"
                    className="field"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </div>
                <div>
                  <label htmlFor="project-repoUrl" className={LABEL}>
                    Source code
                  </label>
                  <input
                    id="project-repoUrl"
                    type="url"
                    value={form.repoUrl}
                    maxLength={300}
                    onChange={(e) => patch("repoUrl", e.target.value)}
                    placeholder="https://github.com/…"
                    className="field"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </div>
                <p className="text-[12px] leading-relaxed text-mute">
                  Both are optional and appear as buttons in the project sheet on the case study page.
                </p>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* Sticky action bar */}
        <div className="sticky bottom-4 z-20 mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0a0d15]/92 p-3.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            {mode === "edit" && project && (
              <button
                type="button"
                onClick={() => setPendingDelete(true)}
                disabled={saving}
                className="btn btn-danger !min-h-[40px] !px-4 !py-2.5 !text-[13px]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </button>
            )}
            <span className="flex items-center gap-2 text-[12.5px] text-mute" aria-live="polite">
              <span className={cn("h-1.5 w-1.5 rounded-full", dirty ? "bg-warn" : "bg-ok")} aria-hidden="true" />
              {saving ? "Saving…" : dirty ? "Unsaved changes" : mode === "create" ? "Ready to create" : "All changes saved"}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/projects"
              onClick={handleCancel}
              className="btn btn-ghost !min-h-[40px] !px-4 !py-2.5 !text-[13px]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-beam flex-1 !min-h-[40px] !px-5 !py-2.5 !text-[13px] sm:flex-none"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : mode === "edit" ? (
                <Save className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? "Saving…" : mode === "edit" ? "Save changes" : "Create project"}
            </button>
          </div>
        </div>
      </form>

      {pendingDelete && project && (
        <ConfirmDialog
          title="Delete this project?"
          description={
            <>
              <strong className="font-medium text-white/90">{project.title}</strong> will be removed from the site along
              with its story and gallery. This can&apos;t be undone.
            </>
          }
          confirmLabel="Delete project"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => !deleting && setPendingDelete(false)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

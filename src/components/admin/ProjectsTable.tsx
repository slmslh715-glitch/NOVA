"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PageHeader } from "@/components/admin/PageHeader";
import { Toast, type ToastState, makeToast } from "@/components/admin/Toast";
import { cn, formatDate, formatNumber } from "@/lib/utils";

export type AdminProjectRow = {
  id: number;
  slug: string;
  title: string;
  category: string;
  cover: string | null;
  featured: boolean;
  published: boolean;
  views: number;
  year: string;
  updatedAt: string;
};

type Filter = "all" | "published" | "draft";

export function ProjectsTable({ projects }: { projects: AdminProjectRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<AdminProjectRow[]>(projects);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const [reordering, setReordering] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminProjectRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const counts = useMemo(
    () => ({
      all: rows.length,
      published: rows.filter((r) => r.published).length,
      draft: rows.filter((r) => !r.published).length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "published" && !r.published) return false;
      if (filter === "draft" && r.published) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  const setRowBusy = (id: number, value: boolean) =>
    setBusy((b) => {
      if (value) return { ...b, [id]: true };
      const next = { ...b };
      delete next[id];
      return next;
    });

  async function toggleFlag(row: AdminProjectRow, key: "published" | "featured") {
    if (busy[row.id]) return;
    const nextValue = !row[key];
    const snapshot = row;
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, [key]: nextValue } : r)));
    setRowBusy(row.id, true);
    try {
      const res = await fetch(`/api/admin/projects/${row.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: nextValue }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not update the project.");
      }
      const message =
        key === "published"
          ? nextValue
            ? `"${row.title}" is now live.`
            : `"${row.title}" moved to drafts.`
          : nextValue
            ? `"${row.title}" is now featured.`
            : `"${row.title}" is no longer featured.`;
      setToast(makeToast(message));
      router.refresh();
    } catch (err) {
      setRows((rs) => rs.map((r) => (r.id === snapshot.id ? snapshot : r)));
      setToast(makeToast(err instanceof Error ? err.message : "Something went wrong. Try again.", "error"));
    } finally {
      setRowBusy(row.id, false);
    }
  }

  async function move(row: AdminProjectRow, dir: -1 | 1) {
    if (reordering) return;
    const index = rows.findIndex((r) => r.id === row.id);
    const target = index + dir;
    if (index < 0 || target < 0 || target >= rows.length) return;
    const previous = rows;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next);
    setReordering(true);
    try {
      const res = await fetch("/api/admin/projects/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map((r) => r.id) }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not save the new order.");
      }
      setToast(makeToast("Order saved."));
    } catch (err) {
      setRows(previous);
      setToast(makeToast(err instanceof Error ? err.message : "Could not save the new order.", "error"));
    } finally {
      setReordering(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || deleting) return;
    const target = pendingDelete;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/projects/${target.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not delete the project.");
      }
      setRows((rs) => rs.filter((r) => r.id !== target.id));
      setPendingDelete(null);
      setToast(makeToast(`"${target.title}" was deleted.`));
      router.refresh();
    } catch (err) {
      setToast(makeToast(err instanceof Error ? err.message : "Could not delete the project.", "error"));
    } finally {
      setDeleting(false);
    }
  }

  const filters: Array<{ key: Filter; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "published", label: "Published", count: counts.published },
    { key: "draft", label: "Drafts", count: counts.draft },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title={
          <>
            Projects<span className="text-beam">.</span>
          </>
        }
        description="Everything in your portfolio, in the order visitors see it. Publish, feature or reorder without leaving this page."
      >
        <Link href="/admin/projects/new" className="btn btn-beam !min-h-[42px] !px-5 !py-2.5 !text-[13px]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New project
        </Link>
      </PageHeader>

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] transition-colors",
                filter === f.key
                  ? "border-beam/40 bg-beam/[0.15] text-white"
                  : "border-white/10 text-mute hover:border-white/20 hover:text-white",
              )}
            >
              {f.label}
              <span className="tabular font-mono text-[10.5px] text-mute">{f.count}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
          <label htmlFor="projects-search" className="sr-only">
            Search projects
          </label>
          <input
            id="projects-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, category, slug…"
            className="field !py-2.5 !pl-10 !text-[13.5px]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <caption className="sr-only">All projects with status, featured flag, views and actions</caption>
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.015]">
                <th scope="col" className="px-4 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Order
                </th>
                <th scope="col" className="px-3 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Project
                </th>
                <th scope="col" className="px-3 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Category
                </th>
                <th scope="col" className="px-3 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Status
                </th>
                <th scope="col" className="px-3 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Featured
                </th>
                <th scope="col" className="px-3 py-3.5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Views
                </th>
                <th scope="col" className="px-3 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Updated
                </th>
                <th scope="col" className="px-4 py-3.5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.18em] text-mute">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
                    <p className="text-[15px] font-medium text-white">
                      {rows.length === 0 ? "No projects yet" : "No projects match this view"}
                    </p>
                    <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-mute">
                      {rows.length === 0
                        ? "Create your first project and it will appear on the public site as soon as you publish it."
                        : "Try a different search term or switch the filter back to All."}
                    </p>
                    {rows.length === 0 ? (
                      <Link href="/admin/projects/new" className="btn btn-beam mt-5 !min-h-[40px] !px-5 !py-2.5 !text-[13px]">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        New project
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setFilter("all");
                          setQuery("");
                        }}
                        className="btn btn-ghost mt-5 !min-h-[40px] !px-5 !py-2.5 !text-[13px]"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              )}

              {visible.map((row) => {
                const fullIndex = rows.findIndex((r) => r.id === row.id);
                const isBusy = Boolean(busy[row.id]);
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      "border-b border-white/[0.05] transition-colors last:border-b-0 hover:bg-white/[0.025]",
                      !row.published && "bg-white/[0.012]",
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => move(row, -1)}
                          disabled={fullIndex <= 0 || reordering || Boolean(query.trim()) || filter !== "all"}
                          aria-label={`Move ${row.title} up`}
                          title="Move up (clears filters)"
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-mute transition-colors hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(row, 1)}
                          disabled={
                            fullIndex < 0 ||
                            fullIndex >= rows.length - 1 ||
                            reordering ||
                            Boolean(query.trim()) ||
                            filter !== "all"
                          }
                          aria-label={`Move ${row.title} down`}
                          title="Move down (clears filters)"
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-mute transition-colors hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="relative h-12 w-[72px] shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-surface-2">
                          {row.cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={row.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center font-display text-sm text-white/35">
                              {row.title.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[260px] truncate text-[14.5px] font-medium text-white">{row.title}</span>
                          <span className="mt-0.5 block max-w-[260px] truncate font-mono text-[11px] text-mute">/work/{row.slug}</span>
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-[13.5px] text-white/75">{row.category}</td>

                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleFlag(row, "published")}
                        disabled={isBusy}
                        aria-pressed={row.published}
                        aria-label={row.published ? `Move ${row.title} to drafts` : `Publish ${row.title}`}
                        className={cn(
                          "inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-all duration-200 disabled:opacity-60",
                          row.published
                            ? "border-ok/30 bg-ok/[0.1] text-ok hover:border-ok/50"
                            : "border-warn/30 bg-warn/[0.08] text-warn hover:border-warn/50",
                        )}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <span className={cn("h-1.5 w-1.5 rounded-full", row.published ? "bg-ok" : "bg-warn")} aria-hidden="true" />
                        )}
                        {row.published ? "Published" : "Draft"}
                      </button>
                    </td>

                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleFlag(row, "featured")}
                        disabled={isBusy}
                        aria-pressed={row.featured}
                        aria-label={row.featured ? `Remove ${row.title} from featured` : `Feature ${row.title}`}
                        title={row.featured ? "Featured — click to unfeature" : "Not featured — click to feature"}
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 disabled:opacity-60",
                          row.featured
                            ? "border-warn/35 bg-warn/[0.1] text-warn"
                            : "border-white/10 text-mute hover:border-white/25 hover:text-white",
                        )}
                      >
                        <Star className={cn("h-4 w-4", row.featured && "fill-warn")} aria-hidden="true" />
                      </button>
                    </td>

                    <td className="tabular px-3 py-3.5 text-right text-[14px] font-medium text-white">
                      {formatNumber(row.views)}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11px] text-mute">
                      {row.updatedAt ? formatDate(row.updatedAt, { month: "short", day: "numeric" }) : "—"}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {row.published && (
                          <a
                            href={`/work/${row.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${row.title} on the site`}
                            title="View on site"
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-mute transition-colors hover:border-white/25 hover:text-white"
                          >
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        <Link
                          href={`/admin/projects/${row.id}`}
                          aria-label={`Edit ${row.title}`}
                          title="Edit project"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-mute transition-colors hover:border-beam/40 hover:bg-beam/[0.1] hover:text-beam-soft"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(row)}
                          disabled={isBusy}
                          aria-label={`Delete ${row.title}`}
                          title="Delete project"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-mute transition-colors hover:border-danger/40 hover:bg-danger/[0.1] hover:text-danger disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-mute">
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        Showing {visible.length} of {rows.length} projects — the top row appears first on the home page
      </p>

      {pendingDelete && (
        <ConfirmDialog
          title="Delete this project?"
          description={
            <>
              <strong className="font-medium text-white/90">{pendingDelete.title}</strong> will be removed from the site
              along with its story and gallery. Its view history is removed too. This can&apos;t be undone.
            </>
          }
          confirmLabel="Delete project"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => !deleting && setPendingDelete(null)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

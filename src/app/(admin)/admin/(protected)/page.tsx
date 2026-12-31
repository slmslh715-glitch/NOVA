import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Eye, FileText, Inbox, Plus, Star } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { ViewsChart } from "@/components/admin/ViewsChart";
import { getSessionUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/queries";
import { formatNumber, timeAgo, truncate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const user = await getSessionUser();
  const stats = await getDashboardStats();

  const counts = stats.viewsByDay.map((d) => d.count);
  const views14 = counts.reduce((sum, c) => sum + c, 0);
  const last7 = counts.slice(7).reduce((sum, c) => sum + c, 0);
  const prev7 = counts.slice(0, 7).reduce((sum, c) => sum + c, 0);
  const delta = prev7 === 0 ? (last7 > 0 ? 100 : 0) : Math.round(((last7 - prev7) / prev7) * 100);

  const cards = [
    {
      label: "Published",
      value: formatNumber(stats.published),
      sub: `of ${stats.totalProjects} project${stats.totalProjects === 1 ? "" : "s"} · ${stats.drafts} draft${stats.drafts === 1 ? "" : "s"}`,
      icon: FileText,
      tone: "text-beam-soft border-beam/25 bg-beam/[0.1]",
      href: "/admin/projects",
    },
    {
      label: "Total views",
      value: formatNumber(stats.totalViews),
      sub: `${formatNumber(views14)} in the last 14 days`,
      icon: Eye,
      tone: "text-cyan border-cyan/25 bg-cyan/[0.08]",
      href: "/admin/projects",
    },
    {
      label: "Unread messages",
      value: formatNumber(stats.unread),
      sub: `${stats.totalMessages} received in total`,
      icon: Inbox,
      tone:
        stats.unread > 0
          ? "text-warn border-warn/25 bg-warn/[0.08]"
          : "text-ok border-ok/25 bg-ok/[0.08]",
      href: "/admin/messages",
    },
    {
      label: "Featured",
      value: formatNumber(stats.featured),
      sub: "pinned as wide cards at the top",
      icon: Star,
      tone: "text-beam-soft border-white/15 bg-white/[0.05]",
      href: "/admin/projects",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={
          <>
            Welcome back, {user?.username ?? "admin"}
            <span className="text-beam">.</span>
          </>
        }
        description="Here is how your portfolio is performing. Publish new work, answer clients, or fine-tune the site from the sidebar."
      >
        <Link href="/admin/projects/new" className="btn btn-beam !min-h-[42px] !px-5 !py-2.5 !text-[13px]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New project
        </Link>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost !min-h-[42px] !px-5 !py-2.5 !text-[13px]"
        >
          View site
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </PageHeader>

      {/* Stat cards */}
      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="card group relative overflow-hidden p-5 transition-colors duration-200 hover:border-white/15"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.14),transparent)]"
              />
              <div className="relative flex items-start justify-between gap-3">
                <p className="eyebrow !text-[10px]">{card.label}</p>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.tone}`}>
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
              </div>
              <p className="tabular relative mt-3 font-display text-[2.1rem] font-bold leading-none tracking-[-0.03em] text-white">
                {card.value}
              </p>
              <p className="relative mt-3 text-[12.5px] leading-relaxed text-mute">{card.sub}</p>
            </Link>
          );
        })}
      </section>

      {/* Views chart */}
      <section className="card mt-5 p-5 md:p-7" aria-labelledby="views-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow !text-[10px]">Traffic</p>
            <h2 id="views-heading" className="mt-2 font-display text-lg font-semibold tracking-[-0.01em] text-white">
              Views — last 14 days
            </h2>
          </div>
          <div className="flex items-center gap-5">
            <div>
              <p className="tabular font-display text-2xl font-bold leading-none text-white">{formatNumber(views14)}</p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mute">total views</p>
            </div>
            <span
              className={`pill !px-3 !py-1.5 ${
                delta >= 0 ? "!border-ok/30 !text-ok" : "!border-danger/30 !text-danger"
              }`}
            >
              {delta >= 0 ? "+" : ""}
              {delta}% vs prev. 7d
            </span>
          </div>
        </div>
        <div className="mt-6">
          <ViewsChart data={stats.viewsByDay} />
        </div>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        {/* Recent messages */}
        <section className="card min-w-0 p-5 md:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow !text-[10px]">Inbox</p>
              <h2 className="mt-2 font-display text-lg font-semibold tracking-[-0.01em] text-white">Recent messages</h2>
            </div>
            <Link
              href="/admin/messages"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-beam-soft transition-colors hover:text-white"
            >
              All messages
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {stats.recentMessages.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-5 py-9 text-center">
              <Inbox className="mx-auto h-6 w-6 text-mute" aria-hidden="true" />
              <p className="mt-3 text-[14px] font-medium text-white">No messages yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-mute">
                When someone sends the contact form on your site, it lands right here.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-white/[0.06]">
              {stats.recentMessages.map((msg) => (
                <li key={msg.id}>
                  <Link href="/admin/messages" className="group flex items-start gap-3.5 py-4 first:pt-2">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        msg.read ? "bg-white/15" : "bg-beam shadow-[0_0_10px_rgba(76,141,255,0.9)]"
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-[14px] ${msg.read ? "font-medium text-white/80" : "font-semibold text-white"}`}>
                          {msg.name}
                          {msg.company ? <span className="font-normal text-mute"> · {msg.company}</span> : null}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                          {timeAgo(msg.createdAt)}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-[13px] text-mute group-hover:text-white/70">
                        {msg.projectType ? `${msg.projectType} — ` : ""}
                        {truncate(msg.message.replace(/\s+/g, " "), 90)}
                      </span>
                    </span>
                    {!msg.read && <span className="sr-only">Unread</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Top projects */}
        <section className="card min-w-0 p-5 md:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow !text-[10px]">Most viewed</p>
              <h2 className="mt-2 font-display text-lg font-semibold tracking-[-0.01em] text-white">Top projects</h2>
            </div>
            <Link
              href="/admin/projects"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-beam-soft transition-colors hover:text-white"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {stats.topProjects.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-5 py-9 text-center">
              <p className="text-[14px] font-medium text-white">Nothing published yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-mute">
                Create your first project and it will show up here with its view count.
              </p>
            </div>
          ) : (
            <ol className="mt-4 space-y-1">
              {stats.topProjects.map((project, i) => (
                <li key={project.id}>
                  <Link
                    href={`/admin/projects/${project.id}`}
                    className="group flex items-center gap-3.5 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]"
                  >
                    <span className="w-6 shrink-0 font-mono text-[11px] text-mute">{String(i + 1).padStart(2, "0")}</span>
                    <span className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-surface-2">
                      {project.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={project.cover} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-display text-[13px] text-white/35">
                          {project.title.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-white group-hover:text-beam-soft">
                        {project.title}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                        {project.category}
                        {!project.published && <span className="text-warn">· Draft</span>}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="tabular block text-[14px] font-semibold text-white">{formatNumber(project.views)}</span>
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-mute">views</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

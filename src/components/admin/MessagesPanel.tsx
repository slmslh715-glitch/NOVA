"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCheck,
  ChevronDown,
  Copy,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  Reply,
  Trash2,
  Wallet,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PageHeader } from "@/components/admin/PageHeader";
import { makeToast, Toast, type ToastState } from "@/components/admin/Toast";
import type { Message } from "@/lib/queries";
import { cn, formatDate, timeAgo } from "@/lib/utils";

type Filter = "all" | "unread";

function fullDate(iso: string): string {
  return formatDate(iso, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function MessagesPanel({ messages }: { messages: Message[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Message[]>(messages);
  const [filter, setFilter] = useState<Filter>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const [pendingDelete, setPendingDelete] = useState<Message | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const unreadCount = useMemo(() => items.filter((m) => !m.read).length, [items]);
  const visible = useMemo(() => (filter === "unread" ? items.filter((m) => !m.read) : items), [items, filter]);

  const setBusyFor = (id: number, value: boolean) =>
    setBusy((b) => {
      if (value) return { ...b, [id]: true };
      const next = { ...b };
      delete next[id];
      return next;
    });

  async function setRead(target: Message, read: boolean, silent = false) {
    if (busy[target.id]) return;
    const snapshot = target;
    setItems((list) => list.map((m) => (m.id === target.id ? { ...m, read } : m)));
    setBusyFor(target.id, true);
    try {
      const res = await fetch(`/api/admin/messages/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not update the message.");
      }
      if (!silent) {
        setToast(makeToast(read ? "Marked as read." : "Marked as unread."));
      }
      router.refresh();
    } catch (err) {
      setItems((list) => list.map((m) => (m.id === snapshot.id ? snapshot : m)));
      setToast(makeToast(err instanceof Error ? err.message : "Could not update the message.", "error"));
    } finally {
      setBusyFor(target.id, false);
    }
  }

  function toggleExpanded(message: Message) {
    if (expandedId === message.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(message.id);
    if (!message.read) void setRead(message, true, true);
  }

  async function copyEmail(message: Message) {
    try {
      await navigator.clipboard.writeText(message.email);
      setToast(makeToast("Email address copied."));
    } catch {
      setToast(makeToast("Couldn't copy — select the address manually.", "error"));
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || deleting) return;
    const target = pendingDelete;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/messages/${target.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not delete the message.");
      }
      setItems((list) => list.filter((m) => m.id !== target.id));
      if (expandedId === target.id) setExpandedId(null);
      setPendingDelete(null);
      setToast(makeToast(`Message from ${target.name} deleted.`));
      router.refresh();
    } catch (err) {
      setPendingDelete(null);
      setToast(makeToast(err instanceof Error ? err.message : "Could not delete the message.", "error"));
    } finally {
      setDeleting(false);
    }
  }

  const filters: Array<{ key: Filter; label: string; count: number }> = [
    { key: "all", label: "All", count: items.length },
    { key: "unread", label: "Unread", count: unreadCount },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title={
          <>
            Messages<span className="text-beam">.</span>
          </>
        }
        description="Project inquiries sent through the contact form. Opening a message marks it as read; reply straight from here."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter messages">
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
            <span className={cn("tabular font-mono text-[10.5px]", f.key === "unread" && f.count > 0 ? "text-beam-soft" : "text-mute")}>
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-mute">
            <Inbox className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-xl font-semibold tracking-[-0.01em] text-white">No messages yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-[14px] leading-[1.7] text-mute">
            When someone fills in the contact form on your site, the message lands here — and you&apos;ll see an unread
            badge in the sidebar.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ok/25 bg-ok/[0.08] text-ok">
            <CheckCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-xl font-semibold tracking-[-0.01em] text-white">You&apos;re all caught up</h2>
          <p className="mx-auto mt-2 max-w-sm text-[14px] leading-[1.7] text-mute">
            Every message has been read. Switch back to All to browse the archive.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="btn btn-ghost mt-5 !min-h-[40px] !px-5 !py-2.5 !text-[13px]"
          >
            Show all messages
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((message) => {
            const expanded = expandedId === message.id;
            const isBusy = Boolean(busy[message.id]);
            const bodyId = `message-body-${message.id}`;
            const replySubject = encodeURIComponent(`Re: your project inquiry — ${message.projectType || "new project"}`);
            const replyHref = `mailto:${message.email}?subject=${replySubject}`;

            return (
              <li
                key={message.id}
                className={cn(
                  "card overflow-hidden transition-colors",
                  !message.read && "border-beam/25 bg-beam/[0.035]",
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleExpanded(message)}
                  aria-expanded={expanded}
                  aria-controls={bodyId}
                  className="flex w-full items-start gap-4 px-4 py-4 text-left transition-colors hover:bg-white/[0.025] md:px-5"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-2 h-2 w-2 shrink-0 rounded-full",
                      message.read ? "bg-white/15" : "bg-beam shadow-[0_0_10px_rgba(76,141,255,0.9)]",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className={cn("text-[15px]", message.read ? "font-medium text-white/85" : "font-semibold text-white")}>
                        {message.name}
                      </span>
                      <span className="font-mono text-[11.5px] text-mute">{message.email}</span>
                      {!message.read && (
                        <span className="rounded-full border border-beam/35 bg-beam/[0.12] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-beam-soft">
                          New
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-mute">
                      {message.company && (
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {message.company}
                        </span>
                      )}
                      {message.projectType && (
                        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[11.5px] text-white/75">
                          {message.projectType}
                        </span>
                      )}
                      {message.budget && (
                        <span className="inline-flex items-center gap-1.5">
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          {message.budget}
                        </span>
                      )}
                    </span>
                    {!expanded && (
                      <span className="mt-2 block truncate text-[13.5px] text-mute">
                        {message.message.replace(/\s+/g, " ")}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5 pl-2">
                    <span className="whitespace-nowrap font-mono text-[10.5px] uppercase tracking-[0.12em] text-mute" title={fullDate(message.createdAt)}>
                      {timeAgo(message.createdAt)}
                    </span>
                    <span className="flex items-center gap-3 text-mute">
                      {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                      <ChevronDown
                        className={cn("h-4 w-4 transition-transform duration-200", expanded && "rotate-180")}
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </button>

                {expanded && (
                  <div id={bodyId} className="border-t border-white/[0.07] px-4 pb-5 pl-10 md:px-5 md:pl-11">
                    <p className="mt-4 whitespace-pre-wrap text-[14.5px] leading-[1.8] text-white/90">{message.message}</p>

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <a href={replyHref} className="btn btn-beam !min-h-[40px] !px-4 !py-2.5 !text-[13px]">
                        <Reply className="h-4 w-4" aria-hidden="true" />
                        Reply by email
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyEmail(message)}
                        className="btn btn-ghost !min-h-[40px] !px-4 !py-2.5 !text-[13px]"
                      >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copy email
                      </button>
                      <button
                        type="button"
                        onClick={() => void setRead(message, !message.read)}
                        disabled={isBusy}
                        className="btn btn-ghost !min-h-[40px] !px-4 !py-2.5 !text-[13px]"
                      >
                        {message.read ? (
                          <Mail className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <MailOpen className="h-4 w-4" aria-hidden="true" />
                        )}
                        {message.read ? "Mark as unread" : "Mark as read"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(message)}
                        disabled={isBusy}
                        className="btn btn-danger !min-h-[40px] !px-4 !py-2.5 !text-[13px] sm:ml-auto"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete
                      </button>
                    </div>

                    <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-mute">
                      Received {fullDate(message.createdAt)}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Delete this message?"
          description={
            <>
              The message from <strong className="font-medium text-white/90">{pendingDelete.name}</strong> (
              {pendingDelete.email}) will be removed permanently. This can&apos;t be undone.
            </>
          }
          confirmLabel="Delete message"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => !deleting && setPendingDelete(null)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Inbox,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  badge?: boolean;
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/projects", label: "Projects", icon: Layers },
  { href: "/admin/messages", label: "Messages", icon: Inbox, badge: true },
  { href: "/admin/settings", label: "Settings", icon: SlidersHorizontal },
];

function BrandMark({ brand }: { brand: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
        <span className="absolute inset-0 rounded-full border border-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
        <span className="absolute -right-0.5 -top-0.5 h-1 w-1 rounded-full bg-cyan" />
      </span>
      <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{brand}</span>
      <span className="ml-0.5 rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-mute">
        Console
      </span>
    </span>
  );
}

export function AdminShell({
  username,
  brand,
  unread,
  children,
}: {
  username: string;
  brand: string;
  unread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const focusables = () =>
      drawerRef.current
        ? Array.from(
            drawerRef.current.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const inside = drawerRef.current?.contains(document.activeElement) ?? false;
      if (e.shiftKey) {
        if (!inside || document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (!inside || document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      if (trigger && trigger.offsetParent !== null) trigger.focus();
    };
  }, [open]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Cookie may still be cleared on the next failed request; navigate anyway.
    }
    router.replace("/admin/login");
    router.refresh();
  }

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const navList = (
    <ul className="space-y-1">
      {NAV.map((item) => {
        const active = isActive(item);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[14px] transition-colors duration-200",
                active
                  ? "border-beam/25 bg-beam/[0.12] text-white"
                  : "border-transparent text-mute hover:bg-white/[0.04] hover:text-white",
              )}
            >
              {active && (
                <span aria-hidden="true" className="absolute -left-[13px] top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-beam shadow-[0_0_10px_rgba(76,141,255,0.9)]" />
              )}
              <Icon className={cn("h-[17px] w-[17px] shrink-0", active ? "text-beam-soft" : "text-mute group-hover:text-white/80")} aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge && unread > 0 && (
                <span className="ml-auto min-w-[22px] rounded-full bg-beam px-1.5 py-0.5 text-center font-mono text-[10.5px] font-semibold leading-none text-white">
                  {unread > 99 ? "99+" : unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const accountBlock = (
    <div className="space-y-1">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] text-mute transition-colors hover:bg-white/[0.04] hover:text-white"
      >
        <ArrowUpRight className="h-[17px] w-[17px]" aria-hidden="true" />
        View site
        <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-mute">opens new tab</span>
      </a>
      <div className="mx-3 my-3 h-px bg-white/[0.07]" aria-hidden="true" />
      <div className="flex items-center gap-3 px-3 py-1.5">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-beam/30 bg-beam/[0.12] font-display text-[13px] font-bold uppercase text-beam-soft"
        >
          {username.slice(0, 1)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] font-medium text-white">{username}</span>
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-mute">Administrator</span>
        </span>
      </div>
      <button
        type="button"
        onClick={signOut}
        disabled={signingOut}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] text-mute transition-colors hover:bg-danger/[0.08] hover:text-[#ffb1b1] disabled:opacity-60"
      >
        {signingOut ? (
          <Loader2 className="h-[17px] w-[17px] animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-[17px] w-[17px]" aria-hidden="true" />
        )}
        {signingOut ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );

  return (
    <div className="grain relative min-h-dvh bg-bg">
      <a href="#admin-main" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col border-r border-white/[0.07] bg-[#070910]/95 lg:flex">
        <div className="flex h-[72px] shrink-0 items-center px-6">
          <Link href="/admin" aria-label={`${brand} admin — overview`} className="inline-flex min-h-[40px] items-center">
            <BrandMark brand={brand} />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-4 pt-4">
          <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-mute">Workspace</p>
          {navList}
        </div>
        <div className="shrink-0 border-t border-white/[0.07] p-3 pt-2">{accountBlock}</div>
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-white/[0.07] bg-bg/85 px-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-1.5">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10"
            aria-label="Open admin menu"
            aria-expanded={open}
            aria-controls="admin-menu"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link href="/admin" className="flex min-h-[40px] items-center gap-2.5 pl-1" aria-label={`${brand} admin — overview`}>
            <span className="font-display text-[14px] font-bold tracking-[0.14em] text-white">{brand}</span>
            <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-mute">
              Console
            </span>
          </Link>
        </div>
        <Link
          href="/admin/messages"
          className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white"
          aria-label={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
        >
          <Inbox className="h-[18px] w-[18px]" aria-hidden="true" />
          {unread > 0 && (
            <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-beam px-1 py-0.5 text-center font-mono text-[9.5px] font-semibold leading-none text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Link>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <div
            ref={drawerRef}
            id="admin-menu"
            className="animate-fade absolute inset-y-0 left-0 flex w-[285px] max-w-[85vw] flex-col border-r border-white/[0.08] bg-[#070910] shadow-[24px_0_60px_-20px_rgba(0,0,0,0.9)]"
          >
            <div className="flex h-16 shrink-0 items-center justify-between px-5">
              <BrandMark brand={brand} />
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white"
                aria-label="Close admin menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-4 pt-5">
              <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-mute">Workspace</p>
              {navList}
            </div>
            <div className="shrink-0 border-t border-white/[0.07] p-3 pt-2">{accountBlock}</div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex min-h-dvh flex-col lg:pl-[252px]">
        <main id="admin-main" tabIndex={-1} className="flex-1 px-4 pb-20 pt-24 sm:px-6 md:px-10 md:pt-10 lg:px-12">
          <div className="mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
        <footer className="hidden border-t border-white/[0.06] px-12 py-5 lg:block">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mute">
            {brand} console — draft changes stay private until you publish
          </p>
        </footer>
      </div>
    </div>
  );
}

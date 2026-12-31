"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "Work", href: "/work", anchor: "" },
  { label: "Services", href: "/#services", anchor: "services" },
  { label: "About", href: "/#about", anchor: "about" },
  { label: "Contact", href: "/#contact", anchor: "contact" },
];

export function Nav({ brand }: { brand: string }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const isHome = pathname === "/";
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const focusables = () =>
      dialogRef.current
        ? Array.from(
            dialogRef.current.querySelectorAll<HTMLElement>(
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
      const inside = dialogRef.current?.contains(document.activeElement) ?? false;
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

  const linkHref = (anchor: string) => (isHome && anchor ? `#${anchor}` : anchor ? `/#${anchor}` : "/work");
  const isActive = (anchor: string) => {
    if (anchor === "") return pathname === "/work" || pathname.startsWith("/work/");
    return false;
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled ? "border-b border-white/[0.06] bg-bg/75 backdrop-blur-xl" : "border-b border-transparent",
        )}
      >
        <nav className="shell flex h-[72px] items-center justify-between" aria-label="Main">
          <Link href="/" className="group flex min-h-[40px] items-center gap-2.5" aria-label={`${brand} — home`}>
            <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
              <span className="absolute inset-0 rounded-full border border-white/20 transition-transform duration-500 group-hover:rotate-90" />
              <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
              <span className="absolute -right-0.5 -top-0.5 h-1 w-1 rounded-full bg-cyan" />
            </span>
            <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{brand}</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-6">
            <ul className="hidden items-center gap-8 lg:flex">
              {LINKS.map((link) => (
                <li key={link.label}>
                  {link.anchor ? (
                    <a
                      href={linkHref(link.anchor)}
                      className="relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center text-[14px] text-mute transition-colors duration-200 hover:text-white"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      className={cn(
                        "relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center text-[14px] transition-colors duration-200 hover:text-white",
                        isActive("") ? "text-beam-soft" : "text-mute",
                      )}
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>

            <a
              href={isHome ? "#contact" : "/#contact"}
              className="btn btn-ghost hidden !min-h-[42px] !px-5 !py-2.5 !text-[13px] sm:inline-flex"
            >
              Start a project
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <button
              ref={triggerRef}
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10 lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      {open && (
        <div
          ref={dialogRef}
          id="mobile-menu"
          className="fixed inset-0 z-[60] flex flex-col bg-bg/[0.97] backdrop-blur-2xl lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="shell flex h-[72px] items-center justify-between">
            <Link href="/" className="flex min-h-[40px] items-center gap-2.5" onClick={() => setOpen(false)}>
              <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
                <span className="absolute inset-0 rounded-full border border-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{brand}</span>
            </Link>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="shell flex flex-1 flex-col justify-center pb-16">
            <p className="eyebrow mb-8">Navigate</p>
            <ul className="space-y-2">
              {LINKS.map((link, i) => (
                <li key={link.label} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                  {link.anchor ? (
                    <a
                      href={linkHref(link.anchor)}
                      onClick={() => setOpen(false)}
                      className="group flex items-center justify-between border-b border-white/[0.07] py-5"
                    >
                      <span className="font-display text-3xl font-semibold text-white sm:text-4xl">{link.label}</span>
                      <span className="font-mono text-xs text-mute">0{i + 1}</span>
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="group flex items-center justify-between border-b border-white/[0.07] py-5"
                    >
                      <span className="font-display text-3xl font-semibold text-white sm:text-4xl">{link.label}</span>
                      <span className="font-mono text-xs text-mute">0{i + 1}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <Link href="/#contact" onClick={() => setOpen(false)} className="btn btn-beam mt-10 w-full">
              Start a project
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

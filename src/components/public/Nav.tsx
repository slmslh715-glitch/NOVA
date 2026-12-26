"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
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
          <Link href="/" className="group flex items-center gap-2.5" aria-label={`${brand} — home`}>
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
                      className="relative text-[14px] text-mute transition-colors duration-200 hover:text-white"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      className={cn(
                        "relative text-[14px] transition-colors duration-200 hover:text-white",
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
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10 lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-bg/[0.97] backdrop-blur-2xl lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="shell flex h-[72px] items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
              <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
                <span className="absolute inset-0 rounded-full border border-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{brand}</span>
            </Link>
            <button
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

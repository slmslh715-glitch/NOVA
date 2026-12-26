import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";
import { CoreOrb } from "@/components/public/CoreOrb";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/admin");
  const settings = await getSettings();
  const brand = settings.brandName;

  return (
    <main className="relative grid min-h-dvh bg-bg lg:grid-cols-[1.05fr_1fr]">
      {/* Visual panel */}
      <section className="relative hidden overflow-hidden border-r border-white/[0.06] lg:block">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.16),transparent)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 select-none overflow-hidden"
        >
          <div className="ghost-text whitespace-nowrap text-center font-display text-[15vw] font-extrabold leading-[0.8] tracking-[-0.05em]">
            CONTROL
          </div>
        </div>

        <div className="absolute left-10 top-9 flex items-center gap-2.5">
          <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
            <span className="absolute inset-0 rounded-full border border-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
            <span className="absolute -right-0.5 -top-0.5 h-1 w-1 rounded-full bg-cyan" />
          </span>
          <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{brand}</span>
          <span className="ml-1 rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-mute">
            Console
          </span>
        </div>

        <div className="absolute left-1/2 top-1/2 aspect-square w-[min(42vw,520px)] -translate-x-1/2 -translate-y-1/2 animate-fade">
          <CoreOrb />
        </div>

        <div className="absolute bottom-9 left-10 right-10 flex items-end justify-between gap-6 font-mono text-[10.5px] uppercase tracking-[0.18em] text-mute">
          <p>
            <span className="text-white/70">{brand}</span> — Admin console
            <br />
            Projects · Messages · Site content
          </p>
          <p className="text-right">
            Session 07d
            <br />
            HttpOnly · Same-site
          </p>
        </div>
      </section>

      {/* Form panel */}
      <section className="relative flex items-center justify-center overflow-hidden px-5 py-14 sm:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[380px] w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.1),transparent)]"
        />
        <div className="relative w-full max-w-[400px]">
          <div className="mb-10 flex items-center gap-2.5 lg:hidden">
            <span className="relative flex h-7 w-7 items-center justify-center" aria-hidden="true">
              <span className="absolute inset-0 rounded-full border border-white/20" />
              <span className="h-2.5 w-2.5 rounded-full bg-beam shadow-[0_0_14px_rgba(76,141,255,0.9)]" />
            </span>
            <span className="font-display text-[15px] font-bold tracking-[0.14em] text-white">{brand}</span>
          </div>

          <p className="eyebrow flex items-center gap-3">
            <span className="h-px w-6 bg-beam" aria-hidden="true" />
            Admin console
          </p>
          <h1 className="mt-4 font-display text-[clamp(1.9rem,4vw,2.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
            Welcome back<span className="text-beam">.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-[1.75] text-mute">
            Sign in to publish new work, edit projects and read client messages.
          </p>

          <LoginForm />

          <p className="mt-8 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute/80">
            <ShieldCheck className="h-3.5 w-3.5 text-beam/80" aria-hidden="true" />
            Authorized access only
          </p>
        </div>
      </section>
    </main>
  );
}

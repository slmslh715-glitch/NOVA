import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.2),transparent)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
        <div className="ghost-text whitespace-nowrap text-center font-display text-[30vw] font-extrabold leading-none tracking-[-0.05em] opacity-70">
          404
        </div>
      </div>

      <div className="relative">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
          <span className="h-4 w-4 rounded-full bg-beam shadow-[0_0_26px_rgba(76,141,255,0.95)]" />
        </span>
        <p className="eyebrow mt-8">Error 404</p>
        <h1 className="mt-4 font-display text-[clamp(2.2rem,6vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.035em] text-white">
          Lost in the void.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-[15px] leading-[1.8] text-mute">
          The page you&apos;re looking for moved, was unpublished, or never existed. Let&apos;s get you back to the work.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-beam">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
          <Link href="/work" className="btn btn-ghost">
            Browse all work
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

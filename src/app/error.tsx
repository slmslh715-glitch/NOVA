"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.16),transparent)]"
      />
      <div className="relative max-w-lg">
        <p className="eyebrow">Something broke</p>
        <h1 className="mt-4 font-display text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.035em] text-white">
          This page hit a snag.
        </h1>
        <p className="mx-auto mt-5 text-[15px] leading-[1.8] text-mute">
          A temporary error stopped this section from loading. Try again — if it keeps happening, come back in a moment.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => retry()} className="btn btn-beam">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className="btn btn-ghost">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

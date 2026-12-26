"use client";

import { useEffect } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastState = { id: number; message: string; tone: "ok" | "error" } | null;

let toastSequence = 0;

export function makeToast(message: string, tone: "ok" | "error" = "ok"): NonNullable<ToastState> {
  toastSequence += 1;
  return { id: toastSequence, message, tone };
}

export function Toast({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3600);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed bottom-5 left-1/2 z-[90] w-[min(92vw,420px)] -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0"
    >
      {toast && (
        <div
          key={toast.id}
          className={cn(
            "animate-pop pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-[14px] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl",
            toast.tone === "ok"
              ? "border-ok/30 bg-[#0c1a16]/95 text-ok"
              : "border-danger/35 bg-[#1d0f12]/95 text-danger",
          )}
        >
          {toast.tone === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="text-white/90">{toast.message}</span>
        </div>
      )}
    </div>
  );
}

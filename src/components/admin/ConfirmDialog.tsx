"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <button type="button" aria-label="Close dialog" onClick={() => !busy && onCancel()} className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm" />
      <div className="animate-pop glass-strong relative w-full max-w-md rounded-[24px] p-6 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.9)]">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-danger/30 bg-danger/[0.1] text-danger">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 id="confirm-title" className="mt-4 font-display text-lg font-semibold tracking-[-0.01em] text-white">
          {title}
        </h2>
        <div className="mt-2 text-[14px] leading-[1.7] text-mute">{description}</div>
        <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} className="btn btn-ghost !min-h-[42px] !px-5 !py-2.5 !text-[13.5px]" autoFocus>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="btn btn-danger !min-h-[42px] !px-5 !py-2.5 !text-[13.5px]">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? "Deleting…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

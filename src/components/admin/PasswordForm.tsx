"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { SectionCard } from "@/components/admin/SectionCard";

const LABEL = "mb-2 block text-[13px] font-medium text-white/85";

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  show,
  onToggle,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  show: boolean;
  onToggle: () => void;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={200}
          className="field !pr-12"
          spellCheck={false}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-mute transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          {show ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
      {hint && <p className="mt-2 text-[12px] leading-relaxed text-mute">{hint}</p>}
    </div>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(null);
    setSuccess(null);

    if (!current) {
      setError("Enter your current password.");
      document.getElementById("pw-current")?.focus();
      return;
    }
    if (next.length < 10) {
      setError("Your new password needs at least 10 characters.");
      document.getElementById("pw-next")?.focus();
      return;
    }
    if (next !== confirm) {
      setError("The new passwords don't match yet.");
      document.getElementById("pw-confirm")?.focus();
      return;
    }
    if (next === current) {
      setError("Pick a new password that's different from the current one.");
      document.getElementById("pw-next")?.focus();
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next, confirm }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Could not update the password. Try again.");
      setCurrent("");
      setNext("");
      setConfirm("");
      setShow({ current: false, next: false, confirm: false });
      setSuccess("Password updated. Every other signed-in device has been signed out.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl">
      <SectionCard icon={KeyRound} title="Admin password">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/[0.08] px-4 py-3 text-[13.5px] leading-relaxed text-[#ffb1b1]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-ok/30 bg-ok/[0.08] px-4 py-3 text-[13.5px] leading-relaxed text-ok"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          <PasswordField
            id="pw-current"
            label="Current password"
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
            show={show.current}
            onToggle={() => setShow((s) => ({ ...s, current: !s.current }))}
          />
          <PasswordField
            id="pw-next"
            label="New password"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
            show={show.next}
            onToggle={() => setShow((s) => ({ ...s, next: !s.next }))}
            hint="At least 10 characters. A short phrase works better than a single word."
          />
          <PasswordField
            id="pw-confirm"
            label="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            show={show.confirm}
            onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))}
          />

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] leading-relaxed text-mute">Signing out other devices keeps your console safe.</p>
            <button type="submit" disabled={saving} className="btn btn-beam !min-h-[40px] !px-5 !py-2.5 !text-[13px]">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
              {saving ? "Updating…" : "Update password"}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}

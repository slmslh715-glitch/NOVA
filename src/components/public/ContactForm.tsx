"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Check, LoaderCircle } from "lucide-react";
import { BUDGETS, PROJECT_TYPES } from "@/lib/content";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"name" | "email" | "message", string>>;

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sentTo, setSentTo] = useState({ name: "", email: "" });

  function validate(form: FormData): Errors {
    const next: Errors = {};
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    if (name.length < 2) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) next.email = "Enter a valid email address.";
    if (message.length < 10) next.message = "Tell me a little more — at least 10 characters.";
    return next;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      const el = formEl.querySelector<HTMLElement>(`[name="${first}"]`);
      el?.focus();
      return;
    }

    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          company: form.get("company"),
          projectType: form.get("projectType"),
          budget: form.get("budget"),
          message: form.get("message"),
          website: form.get("website"),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setStatus("error");
        setError(data.error || "Something went wrong while sending. Please try again or email me directly.");
        return;
      }
      setSentTo({ name: String(form.get("name") ?? "").trim(), email: String(form.get("email") ?? "").trim() });
      formEl.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
      setError("Could not reach the server. Check your connection and try again.");
    }
  }

  if (status === "sent") {
    return (
      <div className="glass-strong animate-pop flex min-h-[420px] flex-col items-center justify-center rounded-[24px] p-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-beam/15 ring-1 ring-beam/40">
          <Check className="h-6 w-6 text-beam-soft" aria-hidden="true" />
        </span>
        <h3 className="mt-6 font-display text-2xl font-semibold text-white">Message sent</h3>
        <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-mute">
          Thanks{sentTo.name ? `, ${sentTo.name.split(" ")[0]}` : ""} — your message is in my inbox. I&apos;ll reply to{" "}
          <span className="text-white">{sentTo.email}</span> within one business day.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="btn btn-ghost mt-7 !min-h-[42px] !py-2.5">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="glass-strong rounded-[24px] p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-[13px] font-medium text-white/85">
            Name <span className="text-beam">*</span>
          </span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Your full name"
            className="field"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "err-name" : undefined}
            onBlur={() => setErrors((e) => ({ ...e, name: undefined }))}
          />
          {errors.name && (
            <span id="err-name" role="alert" className="mt-2 block text-[13px] text-danger">
              {errors.name}
            </span>
          )}
        </label>

        <label className="block">
          <span className="mb-2 block text-[13px] font-medium text-white/85">
            Email <span className="text-beam">*</span>
          </span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
            className="field"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "err-email" : undefined}
          />
          {errors.email && (
            <span id="err-email" role="alert" className="mt-2 block text-[13px] text-danger">
              {errors.email}
            </span>
          )}
        </label>

        <label className="block">
          <span className="mb-2 block text-[13px] font-medium text-white/85">Company</span>
          <input name="company" type="text" autoComplete="organization" placeholder="Optional" className="field" />
        </label>

        <label className="block">
          <span className="mb-2 block text-[13px] font-medium text-white/85">Project type</span>
          <select name="projectType" className="field" defaultValue={PROJECT_TYPES[0]}>
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type} className="bg-surface-2">
                {type}
              </option>
            ))}
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-2 block text-[13px] font-medium text-white/85">Budget range</span>
          <select name="budget" className="field" defaultValue={BUDGETS[1]}>
            {BUDGETS.map((budget) => (
              <option key={budget} value={budget} className="bg-surface-2">
                {budget}
              </option>
            ))}
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-2 flex items-center justify-between text-[13px] font-medium text-white/85">
            <span>
              Project details <span className="text-beam">*</span>
            </span>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-mute">10+ characters</span>
          </span>
          <textarea
            name="message"
            rows={5}
            required
            placeholder="What are you building, who is it for, and when do you need it live?"
            className="field resize-y"
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "err-message" : undefined}
          />
          {errors.message && (
            <span id="err-message" role="alert" className="mt-2 block text-[13px] text-danger">
              {errors.message}
            </span>
          )}
        </label>

        {/* Honeypot — hidden from people, tempting to bots */}
        <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
          <label>
            Website
            <input name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] text-[#ffb3b3]"
        >
          <span className="mt-0.5 block h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
          {error}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] leading-relaxed text-mute">
          Usually replies within one business day. No newsletters, no spam.
        </p>
        <button type="submit" disabled={status === "sending"} className={cn("btn btn-beam shrink-0")}>
          {status === "sending" ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              Send message
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

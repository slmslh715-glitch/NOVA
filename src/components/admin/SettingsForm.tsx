"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, BarChart3, Contact, Loader2, RotateCcw, Save, Share2, Sparkles } from "lucide-react";
import { SectionCard } from "@/components/admin/SectionCard";
import { Toast, type ToastState, makeToast } from "@/components/admin/Toast";
import type { Settings } from "@/lib/settings";
import { cn, isEmail, isHttpUrl } from "@/lib/utils";

const LABEL_WITH_LABEL_CLASS = "mb-2 block text-[13px] font-medium text-white/85";

function clone(s: Settings): Settings {
  return {
    ...s,
    socials: { ...s.socials },
    stats: s.stats.map((item) => ({ value: item.value, label: item.label })),
  };
}

const SOCIAL_FIELDS: Array<{ key: keyof Settings["socials"]; label: string; placeholder: string }> = [
  { key: "github", label: "GitHub", placeholder: "https://github.com/yourname" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/yourname" },
  { key: "dribbble", label: "Dribbble", placeholder: "https://dribbble.com/yourname" },
  { key: "x", label: "X (Twitter)", placeholder: "https://x.com/yourname" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/yourname" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/yourname" },
];

export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [saved, setSaved] = useState<Settings>(() => clone(settings));
  const [form, setForm] = useState<Settings>(() => clone(settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function patch<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function patchSocial(key: keyof Settings["socials"], value: string) {
    setForm((f) => ({ ...f, socials: { ...f.socials, [key]: value } }));
  }

  function patchStat(index: number, key: "value" | "label", value: string) {
    setForm((f) => ({ ...f, stats: f.stats.map((s, i) => (i === index ? { ...s, [key]: value } : s)) }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(null);

    if (!isEmail(form.email.trim())) {
      setError("Enter a valid contact email address — it is shown on the site and used as the contact link.");
      document.getElementById("set-email")?.focus();
      return;
    }
    for (const field of SOCIAL_FIELDS) {
      const value = form.socials[field.key].trim();
      if (value && !isHttpUrl(value)) {
        setError(`${field.label} link must start with http:// or https:// — or leave it empty to hide it.`);
        document.getElementById(`set-social-${field.key}`)?.focus();
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as { settings?: Settings; error?: string };
      if (!res.ok || !data.settings) throw new Error(data.error ?? "Could not save the settings. Try again.");
      const next = clone(data.settings);
      setSaved(next);
      setForm(clone(next));
      setToast(makeToast("Settings saved — your public site is updated."));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while saving. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate>
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/[0.08] px-4 py-3 text-[13.5px] leading-relaxed text-[#ffb1b1]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="min-w-0 space-y-5">
            <SectionCard icon={Sparkles} title="Identity & hero">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-brandName" className={LABEL_WITH_LABEL_CLASS}>
                      Brand name
                    </label>
                    <input
                      id="set-brandName"
                      type="text"
                      value={form.brandName}
                      maxLength={24}
                      onChange={(e) => patch("brandName", e.target.value.toUpperCase())}
                      className="field font-display !text-[14px] !tracking-[0.1em]"
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-role" className={LABEL_WITH_LABEL_CLASS}>
                      Role
                    </label>
                    <input
                      id="set-role"
                      type="text"
                      value={form.role}
                      maxLength={60}
                      onChange={(e) => patch("role", e.target.value)}
                      placeholder="Design Engineer"
                      className="field"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-heroLeft" className={LABEL_WITH_LABEL_CLASS}>
                      Wordmark — left
                    </label>
                    <input
                      id="set-heroLeft"
                      type="text"
                      value={form.heroLeft}
                      maxLength={16}
                      onChange={(e) => patch("heroLeft", e.target.value.toUpperCase())}
                      className="field font-display !text-[13px] !tracking-[0.08em]"
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-heroRight" className={LABEL_WITH_LABEL_CLASS}>
                      Wordmark — right
                    </label>
                    <input
                      id="set-heroRight"
                      type="text"
                      value={form.heroRight}
                      maxLength={16}
                      onChange={(e) => patch("heroRight", e.target.value.toUpperCase())}
                      className="field font-display !text-[13px] !tracking-[0.08em]"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#070910] px-4 py-3.5 text-center">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-mute">Split wordmark preview</p>
                  <p className="mt-2 flex items-center justify-center gap-3 font-display text-[17px] font-extrabold leading-none tracking-[-0.03em] text-white">
                    <span>{form.heroLeft || "LEFT"}</span>
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full bg-beam shadow-[0_0_16px_rgba(76,141,255,0.95)]"
                    />
                    <span>{form.heroRight || "RIGHT"}</span>
                  </p>
                </div>

                <div>
                  <label htmlFor="set-tagline" className={LABEL_WITH_LABEL_CLASS}>
                    Tagline
                  </label>
                  <textarea
                    id="set-tagline"
                    rows={3}
                    value={form.tagline}
                    maxLength={320}
                    onChange={(e) => patch("tagline", e.target.value)}
                    className="field resize-y leading-relaxed"
                  />
                  <p className="mt-2 text-[12px] text-mute">Shown next to the orb in the hero and under the logo in the footer.</p>
                </div>

                <div>
                  <label htmlFor="set-availability" className={LABEL_WITH_LABEL_CLASS}>
                    Availability pill
                  </label>
                  <input
                    id="set-availability"
                    type="text"
                    value={form.availability}
                    maxLength={80}
                    onChange={(e) => patch("availability", e.target.value)}
                    placeholder="Available for new projects"
                    className="field"
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard icon={Contact} title="Contact & about">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-email" className={LABEL_WITH_LABEL_CLASS}>
                      Contact email
                    </label>
                    <input
                      id="set-email"
                      type="email"
                      value={form.email}
                      maxLength={120}
                      onChange={(e) => patch("email", e.target.value)}
                      placeholder="hello@yourstudio.com"
                      className="field"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  <div>
                    <label htmlFor="set-location" className={LABEL_WITH_LABEL_CLASS}>
                      Location
                    </label>
                    <input
                      id="set-location"
                      type="text"
                      value={form.location}
                      maxLength={80}
                      onChange={(e) => patch("location", e.target.value)}
                      placeholder="Remote — working worldwide"
                      className="field"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor="set-bio" className={cn(LABEL_WITH_LABEL_CLASS, "!mb-0")}>
                      Bio
                    </label>
                    <span className="tabular font-mono text-[11px] text-mute">{form.bio.length}/2400</span>
                  </div>
                  <textarea
                    id="set-bio"
                    rows={8}
                    value={form.bio}
                    maxLength={2400}
                    onChange={(e) => patch("bio", e.target.value)}
                    className="field resize-y leading-[1.75]"
                  />
                  <p className="mt-2 text-[12px] leading-relaxed text-mute">
                    Used in the About section on the home page. Separate paragraphs with a blank line.
                  </p>
                </div>
              </div>
            </SectionCard>
          </div>

          <div className="min-w-0 space-y-5">
            <SectionCard icon={BarChart3} title="Hero stats">
              <div className="space-y-3">
                {form.stats.map((stat, i) => (
                  <div key={i} className="grid grid-cols-[auto_84px_minmax(0,1fr)] items-center gap-2.5">
                    <span className="font-mono text-[10.5px] text-mute/70" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <label htmlFor={`set-stat-value-${i}`} className="sr-only">
                      Stat {i + 1} value
                    </label>
                    <input
                      id={`set-stat-value-${i}`}
                      type="text"
                      value={stat.value}
                      maxLength={12}
                      onChange={(e) => patchStat(i, "value", e.target.value)}
                      placeholder="24"
                      className="field text-center !font-display !text-[14px] !font-semibold tabular"
                    />
                    <label htmlFor={`set-stat-label-${i}`} className="sr-only">
                      Stat {i + 1} label
                    </label>
                    <input
                      id={`set-stat-label-${i}`}
                      type="text"
                      value={stat.label}
                      maxLength={40}
                      onChange={(e) => patchStat(i, "label", e.target.value)}
                      placeholder="Projects shipped"
                      className="field"
                    />
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-mute">
                The four numbers in the strip at the bottom of the hero. Keep values short — two to four characters read
                best.
              </p>
            </SectionCard>

            <SectionCard icon={Share2} title="Social links">
              <div className="space-y-4">
                {SOCIAL_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label htmlFor={`set-social-${field.key}`} className={LABEL_WITH_LABEL_CLASS}>
                      {field.label}
                    </label>
                    <input
                      id={`set-social-${field.key}`}
                      type="url"
                      value={form.socials[field.key]}
                      maxLength={200}
                      onChange={(e) => patchSocial(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="field"
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                  </div>
                ))}
                <p className="text-[12px] leading-relaxed text-mute">
                  Leave a field empty to hide its icon on the site. Links open in a new tab.
                </p>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* Sticky action bar */}
        <div className="sticky bottom-4 z-20 mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0a0d15]/92 p-3.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2 text-[12.5px] text-mute" aria-live="polite">
            <span className={cn("h-1.5 w-1.5 rounded-full", dirty ? "bg-warn" : "bg-ok")} aria-hidden="true" />
            {saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setForm(clone(saved));
                setError(null);
              }}
              disabled={!dirty || saving}
              className="btn btn-ghost !min-h-[40px] !px-4 !py-2.5 !text-[13px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
            <button
              type="submit"
              disabled={saving || !dirty}
              className="btn btn-beam flex-1 !min-h-[40px] !px-5 !py-2.5 !text-[13px] sm:flex-none"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </form>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

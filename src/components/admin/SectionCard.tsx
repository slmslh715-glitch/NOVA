import type { LucideIcon } from "lucide-react";

export function SectionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-5 md:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-beam-soft">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-white">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="eyebrow flex items-center gap-3">
          <span className="h-px w-6 bg-beam" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="mt-3 font-display text-[clamp(1.55rem,3vw,2.15rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
          {title}
        </h1>
        {description && <p className="mt-3 max-w-xl text-[14.5px] leading-[1.7] text-mute">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

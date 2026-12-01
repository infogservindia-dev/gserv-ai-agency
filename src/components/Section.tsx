export function SectionHeading({ eyebrow, title, description, dark = false }: { eyebrow?: string; title: string; description?: string; dark?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      {eyebrow && <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">{eyebrow}</p>}
      <h2 className={`mt-3 font-heading text-3xl font-extrabold tracking-tight text-balance sm:text-4xl ${dark ? "text-white" : "text-navy"}`}>{title}</h2>
      {description && <p className={`mt-4 text-base leading-relaxed sm:text-lg ${dark ? "text-slate-300" : "text-muted"}`}>{description}</p>}
    </div>
  );
}

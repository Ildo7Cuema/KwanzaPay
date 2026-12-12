export default function ValueIntro({ title, subtitle, points }) {
  return (
    <section className="rounded-2xl border border-navy/10 bg-white p-6 dark:border-white/10 dark:bg-[#121a2f] md:p-8">
      <h2 className="font-display text-xl font-semibold tracking-tight md:text-2xl">{title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy/65 dark:text-white/65">
        {subtitle}
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {points.map((point) => (
          <div key={point.title} className="space-y-2">
            <p className="font-medium text-navy dark:text-white">{point.title}</p>
            <p className="text-sm leading-relaxed text-navy/60 dark:text-white/60">{point.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

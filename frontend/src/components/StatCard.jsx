export default function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
      <p className="text-sm text-navy/60 dark:text-white/60">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-navy/50 dark:text-white/50">{hint}</p> : null}
    </div>
  );
}

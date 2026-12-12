export default function BrandLogo({
  size = 48,
  showWordmark = true,
  className = '',
  wordmarkClassName = '',
}) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src="/brand/logo-mark.svg"
        alt="KwanzaPay"
        width={size}
        height={size}
        className="shrink-0 rounded-[22%] shadow-lg shadow-black/25"
      />
      {showWordmark ? (
        <div className={wordmarkClassName}>
          <p className="font-display text-[1.15em] font-bold leading-none tracking-tight">KwanzaPay</p>
          <p className="mt-1 text-[0.55em] font-medium uppercase tracking-[0.18em] text-brand-light/80">
            Angola · GPO
          </p>
        </div>
      ) : null}
    </div>
  );
}

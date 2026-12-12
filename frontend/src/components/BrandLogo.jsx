export default function BrandLogo({
  size = 48,
  showWordmark = true,
  variant = 'mark',
  className = '',
  wordmarkClassName = '',
}) {
  const isFull = variant === 'full';
  // Full lockup already includes the wordmark; mark is icon-only.
  const markSrc = isFull ? '/brand/logo-kwanzapay.png' : '/brand/logo-mark.png';
  const markHeight = size;
  const markWidth = isFull ? Math.round(size * 1.85) : size;

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className={`relative shrink-0 ${isFull ? 'kp-brand-lockup' : ''}`}
        style={{ width: markWidth, height: markHeight }}
      >
        <img
          src={markSrc}
          alt="KwanzaPay"
          width={markWidth}
          height={markHeight}
          className={
            isFull
              ? 'h-full w-full object-contain object-left'
              : 'h-full w-full object-contain'
          }
        />
      </div>
      {!isFull && showWordmark ? (
        <div className={wordmarkClassName}>
          <p className="font-display text-[1.15em] font-bold leading-none tracking-tight">
            Kwanza<span className="text-red-600">Pay</span>
          </p>
          <p className="mt-1 text-[0.55em] font-medium uppercase tracking-widest text-brand-light/80">
            Angola - GPO
          </p>
        </div>
      ) : null}
    </div>
  );
}

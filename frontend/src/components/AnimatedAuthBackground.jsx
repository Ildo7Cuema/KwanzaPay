const CODE_LINES = [
  'POST /api/v1/payments',
  '{ "amount": 1500, "currency": "AOA" }',
  'Authorization: Bearer sk_test_…',
  'webhook → payment.succeeded',
  'GET /payment-methods',
  'status: "pending" → "succeeded"',
];

export default function AnimatedAuthBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Uma única imagem a cobrir o fundo */}
      <div className="kp-bg-single absolute inset-0">
        <img
          src="/brand/people-developers.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-[center_30%]"
        />
      </div>

      {/* Véu navy — preserva a cor de base sem esconder a fotografia */}
      <div className="absolute inset-0 bg-navy/55" />
      <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(16,27,53,0.72)_0%,rgba(16,27,53,0.45)_45%,rgba(16,27,53,0.62)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(37,99,235,0.28),transparent_42%)]" />

      {/* Animação de código/API apenas no lado direito */}
      <div className="absolute inset-y-0 right-0 w-full max-w-md md:w-[42%]">
        <div className="absolute inset-0 bg-gradient-to-l from-navy/35 via-transparent to-transparent" />

        {CODE_LINES.map((line, index) => (
          <span
            key={line}
            className="kp-code-float absolute font-mono text-[11px] text-brand-light/70 md:text-xs"
            style={{
              right: `${6 + (index % 3) * 8}%`,
              top: `${14 + index * 12}%`,
              animationDelay: `${index * 1.35}s`,
              animationDuration: `${12 + (index % 4)}s`,
            }}
          >
            {line}
          </span>
        ))}

        <div className="kp-api-orbit absolute right-[18%] top-[38%] h-24 w-24 rounded-full border border-brand/30 md:h-32 md:w-32" />
        <div className="kp-node absolute right-[28%] top-[44%] h-2 w-2 rounded-full bg-[#F5C518] shadow-[0_0_16px_rgba(245,197,24,0.5)]" />
      </div>
    </div>
  );
}

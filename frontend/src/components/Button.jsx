import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-60',
  secondary:
    'rounded-xl border border-navy/10 bg-white px-4 py-2.5 text-sm font-medium text-navy hover:bg-surface dark:border-white/10 dark:bg-navy/40 dark:text-white dark:hover:bg-white/10',
  ghost:
    'rounded-xl px-4 py-2.5 text-sm font-medium text-navy/70 hover:bg-surface dark:text-white/70 dark:hover:bg-white/10',
  danger:
    'rounded-xl border border-danger/20 px-4 py-2.5 text-sm font-medium text-danger hover:bg-danger/5',
  auth: 'w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-red-700 disabled:opacity-60',
  soft: 'rounded-lg bg-navy/[0.06] px-4 py-2.5 text-sm font-semibold text-navy dark:bg-white/10 dark:text-white',
};

/**
 * Botão padrão KwanzaPay — sempre com ícone Lucide.
 */
export default function Button({
  icon: Icon,
  loading = false,
  loadingIcon: LoadingIcon = Loader2,
  children,
  className = '',
  variant,
  iconSize = 16,
  type = 'button',
  ...props
}) {
  const variantClass = variant ? VARIANTS[variant] || '' : '';

  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center gap-2 transition',
        variantClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <LoadingIcon size={iconSize} className="animate-spin shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon size={iconSize} className="shrink-0" strokeWidth={1.75} aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
}

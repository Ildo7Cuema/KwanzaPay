import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
}) {
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const maxWidth =
    size === 'lg' ? 'max-w-2xl' : size === 'sm' ? 'max-w-md' : 'max-w-xl';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 bg-navy/55 backdrop-blur-[2px] transition"
        aria-label="Fechar modal"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`kp-modal-panel relative z-10 w-full ${maxWidth} overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#121a2f]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-navy/10 px-5 py-4 dark:border-white/10">
          <div>
            <h2 id="modal-title" className="font-display text-lg font-semibold tracking-tight">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-navy/60 dark:text-white/60">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-navy/60 hover:bg-surface dark:text-white/60 dark:hover:bg-white/10"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[min(75vh,640px)] overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

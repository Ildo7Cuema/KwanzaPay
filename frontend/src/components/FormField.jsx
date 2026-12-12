import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

const TONE = {
  light: {
    label: 'text-navy dark:text-white',
    hint: 'text-navy/60 dark:text-white/60',
    error: 'text-danger',
    control:
      'border-navy/15 bg-white text-navy placeholder:text-navy/40 focus:ring-brand dark:border-white/15 dark:bg-navy/40 dark:text-white dark:placeholder:text-white/40',
    icon: 'text-navy/45 dark:text-white/45',
  },
  dark: {
    label: 'text-white',
    hint: 'text-white/60',
    error: 'text-red-300',
    control:
      'border-white/15 bg-white/5 text-white placeholder:text-white/40 focus:ring-red-500',
    icon: 'text-white/50',
  },
};

/**
 * Campo de formulário padrão do KwanzaPay: label, placeholder e ícone.
 * Use em todas as páginas para manter consistência visual.
 */
const FormField = forwardRef(function FormField(
  {
    as = 'input',
    label,
    placeholder,
    icon: Icon,
    error,
    hint,
    tone = 'light',
    size = 'md',
    rightSlot = null,
    className = '',
    wrapperClassName = '',
    required = false,
    children,
    id,
    ...props
  },
  ref,
) {
  const styles = TONE[tone] || TONE.light;
  const fieldId = id || props.name;
  const isCompact = size === 'sm';
  const padY = isCompact ? 'py-1.5' : as === 'textarea' ? 'py-2.5' : 'py-2.5';
  const padLeft = Icon ? (isCompact ? 'pl-9' : 'pl-10') : isCompact ? 'pl-2.5' : 'pl-3';
  const padRight = rightSlot || as === 'select' ? (isCompact ? 'pr-9' : 'pr-10') : isCompact ? 'pr-2.5' : 'pr-3';
  const radius = isCompact ? 'rounded-lg' : 'rounded-xl';
  const textSize = isCompact ? 'text-xs' : 'text-sm';

  const controlClass = [
    'w-full border outline-none transition focus:ring-2',
    radius,
    padY,
    padLeft,
    padRight,
    textSize,
    styles.control,
    as === 'textarea' ? 'min-h-[5.5rem] resize-y' : '',
    as === 'select' ? 'appearance-none cursor-pointer' : '',
    props.disabled ? 'opacity-60 cursor-not-allowed' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const Control = as === 'textarea' ? 'textarea' : as === 'select' ? 'select' : 'input';

  return (
    <div className={`block space-y-1.5 ${textSize} ${wrapperClassName}`}>
      {label ? (
        <label htmlFor={fieldId} className={`font-medium ${styles.label}`}>
          {label}
          {required ? <span className="text-danger"> *</span> : null}
        </label>
      ) : null}

      {hint ? <p className={`text-xs leading-relaxed ${styles.hint}`}>{hint}</p> : null}

      <div className="relative">
        {Icon ? (
          <span
            className={`pointer-events-none absolute ${
              as === 'textarea' ? 'top-3' : 'inset-y-0'
            } left-0 flex ${as === 'textarea' ? '' : 'items-center'} ${
              isCompact ? 'pl-2.5' : 'pl-3'
            } ${styles.icon}`}
            aria-hidden="true"
          >
            <Icon size={isCompact ? 14 : 18} strokeWidth={1.75} />
          </span>
        ) : null}

        <Control
          ref={ref}
          id={fieldId}
          placeholder={as === 'select' ? undefined : placeholder}
          className={controlClass}
          aria-invalid={error ? true : undefined}
          {...props}
        >
          {as === 'select' ? children : null}
        </Control>

        {as === 'select' && !rightSlot ? (
          <span
            className={`pointer-events-none absolute inset-y-0 right-0 flex items-center ${
              isCompact ? 'pr-2.5' : 'pr-3'
            } ${styles.icon}`}
            aria-hidden="true"
          >
            <ChevronDown size={isCompact ? 14 : 16} strokeWidth={1.75} />
          </span>
        ) : null}

        {rightSlot ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">{rightSlot}</div>
        ) : null}
      </div>

      {error ? <span className={`text-xs ${styles.error}`}>{error}</span> : null}
    </div>
  );
});

export default FormField;

import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { controlBase, controlSizes, controlStates, cx, fieldAria, type ControlSize } from './styles'

/* ── Field : libellé + aide + erreur, réutilisé par Input, Select, Textarea ── */

type FieldProps = {
  id: string
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  className?: string
  children: ReactNode
}

export function Field({ id, label, hint, error, required, className = '', children }: FieldProps) {
  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-body-sm font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-caption font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && <p id={`${id}-hint`} className="text-caption text-muted">{hint}</p>
      )}
    </div>
  )
}

/* ── Input ─────────────────────────────────────────────────────────────────── */

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  size?: ControlSize
  /** Icône dans le champ, à gauche. */
  leftIcon?: LucideIcon
  /** Élément dans le champ, à droite (bouton afficher/masquer, unité…). */
  rightSlot?: ReactNode
  containerClassName?: string
}

export default function Input({
  label,
  hint,
  error,
  size = 'md',
  leftIcon: LeftIcon,
  rightSlot,
  id: idProp,
  required,
  className = '',
  containerClassName,
  ...rest
}: InputProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={containerClassName}>
      <div className="group relative">
        {LeftIcon && (
          <LeftIcon size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle transition-colors duration-base group-focus-within:text-primary" />
        )}
        <input
          id={id}
          required={required}
          className={cx(
            controlBase,
            controlSizes[size],
            error ? controlStates.invalid : controlStates.default,
            LeftIcon ? 'pl-10' : false,
            rightSlot ? 'pr-11' : false,
            className,
          )}
          {...fieldAria(id, hint, error)}
          {...rest}
        />
        {rightSlot && <div className="absolute inset-y-0 right-1.5 flex items-center">{rightSlot}</div>}
      </div>
    </Field>
  )
}

/* ── Textarea ──────────────────────────────────────────────────────────────── */

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  containerClassName?: string
}

export function Textarea({ label, hint, error, id: idProp, required, className = '', containerClassName, rows = 4, ...rest }: TextareaProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={containerClassName}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={cx(controlBase, 'min-h-[6rem] px-3.5 py-2.5 text-body sm:text-body-sm', error ? controlStates.invalid : controlStates.default, className)}
        {...fieldAria(id, hint, error)}
        {...rest}
      />
    </Field>
  )
}

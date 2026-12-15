import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cx, transition } from './styles'

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: ReactNode
  description?: ReactNode
  error?: ReactNode
}

/** Case à cocher native (clavier, formulaires) avec un rendu personnalisé. */
export default function Checkbox({ label, description, error, id: idProp, className = '', disabled, ...rest }: CheckboxProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <div className={className}>
      <label htmlFor={id} className={cx('group inline-flex items-start gap-3', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
        <span className="relative mt-0.5 flex h-[18px] w-[18px] flex-shrink-0">
          <input
            id={id}
            type="checkbox"
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className={cx(
              'peer h-full w-full cursor-[inherit] appearance-none rounded-[5px] border bg-surface shadow-xs',
              transition,
              error ? 'border-danger' : 'border-line-strong group-hover:border-primary/50',
              'checked:border-primary checked:bg-primary',
              'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15',
              'disabled:border-line disabled:bg-disabled',
            )}
            {...rest}
          />
          <Check
            size={12}
            strokeWidth={3.5}
            aria-hidden
            className="pointer-events-none absolute inset-0 m-auto text-white opacity-0 transition-opacity duration-fast peer-checked:opacity-100"
          />
        </span>
        {(label || description) && (
          <span className="min-w-0">
            {label && <span className={cx('block text-body-sm font-medium', disabled ? 'text-disabled-fg' : 'text-ink')}>{label}</span>}
            {description && <span className="block text-caption text-muted">{description}</span>}
          </span>
        )}
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 pl-[30px] text-caption font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { Field } from './Input'
import { controlBase, controlSizes, controlStates, cx, fieldAria, type ControlSize } from './styles'

export type SelectOption = { value: string; label: string; disabled?: boolean }

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  size?: ControlSize
  /** Options sous forme de tableau ; sinon passer des <option> en enfants. */
  options?: SelectOption[]
  placeholder?: string
  containerClassName?: string
}

/**
 * Sélecteur natif stylé : accessible au clavier, lisible par les lecteurs
 * d'écran et ouvert avec le sélecteur système sur mobile.
 */
export default function Select({
  label,
  hint,
  error,
  size = 'md',
  options,
  placeholder,
  id: idProp,
  required,
  className = '',
  containerClassName,
  children,
  ...rest
}: SelectProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={containerClassName}>
      <div className="relative">
        <select
          id={id}
          required={required}
          className={cx(
            controlBase,
            controlSizes[size],
            'cursor-pointer appearance-none pr-10',
            error ? controlStates.invalid : controlStates.default,
            className,
          )}
          {...fieldAria(id, hint, error)}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((o) => (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                  {o.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-subtle" />
      </div>
    </Field>
  )
}

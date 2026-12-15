import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { buttonClasses, cx, iconSizes, type ButtonVariant, type ControlSize } from './styles'
import Spinner from './Spinner'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ControlSize
  /** Icône à gauche du libellé (remplacée par un spinner pendant le chargement). */
  icon?: LucideIcon
  /** Icône à droite du libellé. */
  iconRight?: LucideIcon
  loading?: boolean
  fullWidth?: boolean
  children?: ReactNode
}

export default function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  fullWidth = false,
  className = '',
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClasses({ variant, size, fullWidth }), className)}
      {...rest}
    >
      {loading ? <Spinner size={iconSizes[size]} /> : Icon && <Icon size={iconSizes[size]} aria-hidden />}
      {children}
      {IconRight && !loading && <IconRight size={iconSizes[size]} aria-hidden />}
    </button>
  )
}

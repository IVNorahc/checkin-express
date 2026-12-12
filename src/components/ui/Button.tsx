import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  loading?: boolean
  fullWidth?: boolean
  children?: ReactNode
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-burnt text-white shadow-sm hover:bg-burnt-dark hover:shadow-md',
  secondary: 'border-2 border-cream-dark bg-white text-ink hover:border-burnt hover:shadow-md',
  danger: 'bg-danger text-white shadow-sm hover:bg-danger/90 hover:shadow-md',
  ghost: 'text-muted hover:bg-cream hover:text-ink',
}

const SIZES: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3.5 text-base gap-2.5',
}

const ICON_SIZES: Record<Size, number> = { sm: 14, md: 16, lg: 20 }

export default function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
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
      className={[
        'inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burnt/40 focus-visible:ring-offset-1',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {loading ? (
        <span
          className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent"
          style={{ width: ICON_SIZES[size], height: ICON_SIZES[size] }}
          aria-hidden
        />
      ) : (
        Icon && <Icon size={ICON_SIZES[size]} aria-hidden />
      )}
      {children}
    </button>
  )
}

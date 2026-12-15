import type { HTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx, toneDot, toneOutline, toneSoft, toneSolid, type Tone } from './styles'

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: Tone
  variant?: 'soft' | 'solid' | 'outline'
  size?: 'sm' | 'md'
  /** Pastille colorée avant le texte (statuts : présent, parti…). */
  dot?: boolean
  icon?: LucideIcon
  children: ReactNode
}

const VARIANTS = { soft: toneSoft, solid: toneSolid, outline: toneOutline }
const SIZES = { sm: 'h-5 px-2 text-[0.6875rem] gap-1', md: 'h-6 px-2.5 text-caption gap-1.5' }

export default function Badge({ tone = 'neutral', variant = 'soft', size = 'md', dot = false, icon: Icon, className = '', children, ...rest }: BadgeProps) {
  return (
    <span
      className={cx('inline-flex items-center whitespace-nowrap rounded-full font-semibold', SIZES[size], VARIANTS[variant][tone], className)}
      {...rest}
    >
      {dot && <span aria-hidden className={cx('h-1.5 w-1.5 rounded-full', variant === 'solid' ? 'bg-current' : toneDot[tone])} />}
      {Icon && <Icon size={size === 'sm' ? 11 : 13} aria-hidden />}
      {children}
    </span>
  )
}

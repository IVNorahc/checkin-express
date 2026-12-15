import type { HTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx, transition } from './styles'

type CardVariant = 'default' | 'elevated' | 'muted' | 'outline'

type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Titre affiché dans l'en-tête de la carte (H2). */
  title?: ReactNode
  /** Sous-titre sous le titre. */
  description?: ReactNode
  /** Icône à gauche du titre. */
  icon?: LucideIcon
  /** Élément aligné à droite de l'en-tête (bouton, lien, badge…). */
  action?: ReactNode
  /** Pied de carte (actions de formulaire, lien « voir tout »…). */
  footer?: ReactNode
  /** Marge intérieure du corps : 'md' par défaut, 'none' pour une liste ou un tableau bord à bord. */
  padding?: 'none' | 'sm' | 'md'
  variant?: CardVariant
  /** Légère élévation au survol (désactivée par défaut pour les formulaires). */
  hoverable?: boolean
  children?: ReactNode
}

const VARIANTS: Record<CardVariant, string> = {
  default: 'border border-line bg-surface shadow-sm',
  elevated: 'border border-line/60 bg-surface shadow-md',
  muted: 'border border-line bg-surface-muted',
  outline: 'border border-line-strong bg-transparent',
}

const PADDING = { none: '', sm: 'p-4', md: 'p-5 sm:p-6' }

export default function Card({
  title,
  description,
  icon: Icon,
  action,
  footer,
  padding = 'md',
  variant = 'default',
  hoverable = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <section
      className={cx(
        'overflow-hidden rounded-card',
        transition,
        VARIANTS[variant],
        hoverable && 'hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md',
        className,
      )}
      {...rest}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-control bg-primary-soft">
                <Icon size={16} className="text-primary" aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="text-h4 text-ink sm:truncate">{title}</h2>}
              {description && <p className="line-clamp-2 text-caption text-muted sm:line-clamp-none sm:truncate">{description}</p>}
            </div>
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </header>
      )}
      <div className={PADDING[padding]}>{children}</div>
      {footer && (
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-muted/60 px-5 py-3">
          {footer}
        </footer>
      )}
    </section>
  )
}

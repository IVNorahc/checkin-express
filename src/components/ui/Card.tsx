import type { HTMLAttributes, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Titre affiché dans l'en-tête de la carte (H2). */
  title?: ReactNode
  /** Icône à gauche du titre. */
  icon?: LucideIcon
  /** Élément aligné à droite de l'en-tête (bouton, lien, badge…). */
  action?: ReactNode
  /** Marge intérieure du corps : 'md' par défaut, 'none' pour une liste ou un tableau bord à bord. */
  padding?: 'none' | 'md'
  /** Légère élévation au survol (désactivée par défaut pour les formulaires). */
  hoverable?: boolean
  children?: ReactNode
}

export default function Card({
  title,
  icon: Icon,
  action,
  padding = 'md',
  hoverable = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-cream-dark bg-white shadow-sm transition-all duration-200 ${
        hoverable ? 'hover:-translate-y-0.5 hover:shadow-md' : ''
      } ${className}`}
      {...rest}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-cream-dark px-5 py-4">
          <div className="flex min-w-0 items-center gap-2">
            {Icon && <Icon size={18} className="flex-shrink-0 text-burnt" aria-hidden />}
            {title && <h2 className="truncate text-lg font-semibold text-ink">{title}</h2>}
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </header>
      )}
      <div className={padding === 'md' ? 'p-5 sm:p-6' : ''}>{children}</div>
    </section>
  )
}

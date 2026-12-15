import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from './styles'

type PageHeaderProps = {
  title: ReactNode
  subtitle?: ReactNode
  icon?: LucideIcon
  /** Petit libellé au-dessus du titre (section, fil d'Ariane…). */
  eyebrow?: ReactNode
  /** Boutons alignés à droite sur desktop, sous le titre sur mobile. */
  actions?: ReactNode
}

export default function PageHeader({ title, subtitle, icon: Icon, eyebrow, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between lg:mb-8">
      <div className="flex min-w-0 items-center gap-3.5">
        {Icon && (
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-control bg-primary-soft ring-1 ring-inset ring-primary/10">
            <Icon size={22} className="text-primary" aria-hidden />
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && <p className="mb-0.5 text-overline uppercase text-primary">{eyebrow}</p>}
          <h1 className="line-clamp-2 break-words text-h2 text-ink sm:line-clamp-none sm:truncate sm:text-h1">{title}</h1>
          {subtitle && <p className="mt-0.5 text-body-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 md:flex-shrink-0 md:justify-end">{actions}</div>}
    </div>
  )
}

/** Conteneur de page standard : pleine largeur jusqu'à max-w-7xl, marges cohérentes. */
export function PageContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cx('mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8', className)}>{children}</div>
}

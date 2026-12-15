import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideIcon } from 'lucide-react'
import { cx, toneSoft, type Tone } from './styles'

type AlertTone = Extract<Tone, 'success' | 'warning' | 'danger' | 'info' | 'primary'>

const ICONS: Record<AlertTone, LucideIcon> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
  primary: Info,
}

const BORDERS: Record<AlertTone, string> = {
  success: 'border-success/20',
  warning: 'border-warning/25',
  danger: 'border-danger/20',
  info: 'border-info/20',
  primary: 'border-primary/20',
}

type AlertProps = {
  tone?: AlertTone
  title?: ReactNode
  children?: ReactNode
  /** Icône personnalisée (sinon celle du ton). */
  icon?: LucideIcon
  /** Bouton ou lien aligné à droite (à gauche sous le texte sur mobile). */
  action?: ReactNode
  className?: string
}

/** Message contextuel dans la page : erreur de formulaire, confirmation, avertissement. */
export default function Alert({ tone = 'info', title, children, icon, action, className = '' }: AlertProps) {
  const Icon = icon ?? ICONS[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx('flex flex-col gap-3 rounded-control border px-4 py-3 sm:flex-row sm:items-center', toneSoft[tone], BORDERS[tone], className)}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Icon size={18} className="mt-0.5 flex-shrink-0" aria-hidden />
        <div className="min-w-0 text-body-sm">
          {title && <p className="font-semibold">{title}</p>}
          {children && <div className={cx(title ? 'mt-0.5 opacity-90' : '')}>{children}</div>}
        </div>
      </div>
      {action && <div className="flex-shrink-0 pl-7 sm:pl-0">{action}</div>}
    </div>
  )
}

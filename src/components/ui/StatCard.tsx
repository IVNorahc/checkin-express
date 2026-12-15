import type { LucideIcon } from 'lucide-react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { Skeleton } from './Spinner'
import AnimatedNumber from './AnimatedNumber'
import { cx, surfaceCard, toneSoft, transition, type Tone } from './styles'

type StatCardProps = {
  label: string
  value: number | string
  icon: LucideIcon
  /** Couleur de l'icône ; la valeur reste en encre pour la lisibilité. */
  tone?: Tone
  /** Tendance optionnelle, ex. { value: '+12 %', positive: true, label: 'vs mois dernier' } */
  trend?: { value: string; positive?: boolean; label?: string }
  loading?: boolean
}

export default function StatCard({ label, value, icon: Icon, tone = 'primary', trend, loading = false }: StatCardProps) {
  return (
    <div className={cx(surfaceCard, transition, 'p-4 hover:-translate-y-0.5 hover:shadow-md sm:p-5')}>
      {loading ? (
        <div className="space-y-3" aria-busy>
          <Skeleton className="h-9 w-9" rounded="rounded-control" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className={cx('flex h-9 w-9 items-center justify-center rounded-control', toneSoft[tone])}>
              <Icon size={18} aria-hidden />
            </div>
            {trend && (
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-semibold',
                  trend.positive === false ? toneSoft.danger : toneSoft.success,
                )}
              >
                {trend.positive === false ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                {trend.value}
              </span>
            )}
          </div>
          <p className="mt-3 font-display text-2xl font-bold tabular-nums tracking-tight text-ink sm:text-3xl">
            {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
          </p>
          <p className="mt-0.5 text-body-sm text-muted">
            {label}
            {trend?.label && <span> · {trend.label}</span>}
          </p>
        </>
      )}
    </div>
  )
}

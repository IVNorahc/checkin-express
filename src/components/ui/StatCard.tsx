import type { LucideIcon } from 'lucide-react'
import { TrendingDown, TrendingUp } from 'lucide-react'

type Tone = 'burnt' | 'success' | 'danger' | 'muted'

type StatCardProps = {
  label: string
  value: number | string
  icon: LucideIcon
  tone?: Tone
  /** Tendance optionnelle, ex. { value: '+12 %', positive: true, label: 'vs mois dernier' } */
  trend?: { value: string; positive?: boolean; label?: string }
  loading?: boolean
}

// Couleur de l'icône ; la valeur reste en noir (ink) pour la lisibilité.
const TONES: Record<Tone, { bg: string; fg: string }> = {
  burnt: { bg: 'bg-burnt-light', fg: 'text-burnt' },
  success: { bg: 'bg-success/10', fg: 'text-success' },
  danger: { bg: 'bg-danger/10', fg: 'text-danger' },
  muted: { bg: 'bg-cream', fg: 'text-muted' },
}

export default function StatCard({ label, value, icon: Icon, tone = 'burnt', trend, loading = false }: StatCardProps) {
  const t = TONES[tone]
  return (
    <div className="rounded-2xl border border-cream-dark bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      {loading ? (
        <div className="space-y-3" aria-busy>
          <div className="h-9 w-9 animate-pulse rounded-xl bg-cream-dark" />
          <div className="h-7 w-16 animate-pulse rounded-lg bg-cream-dark" />
          <div className="h-3 w-24 animate-pulse rounded bg-cream-dark" />
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${t.bg}`}>
              <Icon size={18} className={t.fg} aria-hidden />
            </div>
            {trend && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                trend.positive === false ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success'
              }`}>
                {trend.positive === false ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                {trend.value}
              </span>
            )}
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight text-ink sm:text-3xl">{value}</p>
          <p className="mt-0.5 text-sm text-muted">
            {label}
            {trend?.label && <span> · {trend.label}</span>}
          </p>
        </>
      )}
    </div>
  )
}

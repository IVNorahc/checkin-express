import type { LucideIcon } from 'lucide-react'
import { TrendingDown, TrendingUp } from 'lucide-react'

type Tone = 'brand' | 'emerald' | 'amber' | 'slate'

type StatCardProps = {
  label: string
  value: number | string
  icon: LucideIcon
  tone?: Tone
  /** Tendance optionnelle, ex. { value: '+12 %', positive: true, label: 'vs mois dernier' } */
  trend?: { value: string; positive?: boolean; label?: string }
  loading?: boolean
}

const TONES: Record<Tone, { bg: string; fg: string }> = {
  brand: { bg: 'bg-brand-bg', fg: 'text-brand' },
  emerald: { bg: 'bg-emerald-50', fg: 'text-emerald-700' },
  amber: { bg: 'bg-amber-50', fg: 'text-amber-700' },
  slate: { bg: 'bg-slate-100', fg: 'text-slate-700' },
}

export default function StatCard({ label, value, icon: Icon, tone = 'brand', trend, loading = false }: StatCardProps) {
  const t = TONES[tone]
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      {loading ? (
        <div className="space-y-3" aria-busy>
          <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-7 w-16 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${t.bg}`}>
              <Icon size={18} className={t.fg} aria-hidden />
            </div>
            {trend && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                trend.positive === false ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {trend.positive === false ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                {trend.value}
              </span>
            )}
          </div>
          <p className={`mt-3 text-2xl font-bold tabular-nums sm:text-3xl ${t.fg}`}>{value}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            {label}
            {trend?.label && <span className="text-slate-400"> · {trend.label}</span>}
          </p>
        </>
      )}
    </div>
  )
}

import React, { useState, useEffect } from 'react'
import {
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { chartDefs, chartFill, chartTheme } from '../design/chartTheme'
import AdminHeader from '../components/AdminHeader'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Button, Card, EmptyState, Select, Skeleton, StatCard } from '../components/ui'
import { Activity, BarChart3, CalendarDays, RefreshCw, ScanLine, UserPlus } from 'lucide-react'

async function callAdminApi(action: string, params?: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action, ...params },
  })
  if (error) throw error
  return data
}

// Retourne la date ISO du lundi de la semaine (en UTC) — clé stable pour le regroupement
function mondayKey(iso: string): string {
  const d = new Date(iso)
  const day = d.getUTCDay()
  const monday = new Date(d)
  monday.setUTCDate(d.getUTCDate() - (day === 0 ? 6 : day - 1))
  return monday.toISOString().split('T')[0]
}

function isoDateToLabel(dateKey: string): string {
  // "2026-05-04" → "4 mai"
  const [y, m, dd] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, dd))
    .toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
}

interface WeeklyPoint { week: string; inscriptions: number }
interface DailyPoint  { date: string; scans: number }

const AdminAnalytics: React.FC = () => {
  const [weeklyData, setWeeklyData]  = useState<WeeklyPoint[]>([])
  const [dailyScans, setDailyScans]  = useState<DailyPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]    = useState<string | null>(null)
  const [hotelFilter, setHotelFilter] = useState('all')
  const [hotels, setHotels] = useState<{ id: string; hotel_name: string }[]>([])

  const [totals, setTotals] = useState({ inscriptions: 0, scansMonth: 0, scansToday: 0 })

  const fetchAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const [signupRes, scanRes, hotelRes, kpiRes] = await Promise.all([
        callAdminApi('getWeeklySignups'),
        callAdminApi('getDailyScans', { hotelId: hotelFilter }),
        callAdminApi('listHotels'),
        callAdminApi('getDetailedKPIs'),
      ])

      // ── Inscriptions par semaine (clé ISO lundi → tri → label) ──────────────
      const weekMap: Record<string, number> = {}
      for (const row of (signupRes?.data ?? []) as { created_at: string }[]) {
        const key = mondayKey(row.created_at)
        weekMap[key] = (weekMap[key] ?? 0) + 1
      }
      setWeeklyData(
        Object.entries(weekMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, inscriptions]) => ({ week: isoDateToLabel(key), inscriptions }))
      )
      setTotals({
        inscriptions: (signupRes?.data ?? []).length,
        scansMonth:  kpiRes?.monthScans  ?? 0,
        scansToday:  kpiRes?.todayScans  ?? 0,
      })

      // ── Scans journaliers 30 jours avec 0 pour les jours manquants ──────────
      const scanByDate: Record<string, number> = {}
      for (const row of (scanRes?.data ?? []) as { created_at: string }[]) {
        const key = new Date(row.created_at).toISOString().split('T')[0]
        scanByDate[key] = (scanByDate[key] ?? 0) + 1
      }
      const daily: DailyPoint[] = []
      for (let i = 29; i >= 0; i--) {
        const d = new Date()
        d.setUTCDate(d.getUTCDate() - i)
        const key = d.toISOString().split('T')[0]
        daily.push({ date: isoDateToLabel(key), scans: scanByDate[key] ?? 0 })
      }
      setDailyScans(daily)

      setHotels(hotelRes?.hotels ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void fetchAll() }, [hotelFilter])

  const filterLabel = hotelFilter === 'all' ? 'Tous les hôtels' : (hotels.find(h => h.id === hotelFilter)?.hotel_name ?? hotelFilter)

  return (
    <div className="min-h-screen bg-canvas">
      <AdminHeader />

      <PageContainer>
        <PageHeader
          icon={BarChart3}
          eyebrow="Administration"
          title="Analyses de la plateforme"
          subtitle="Données des 3 derniers mois"
          actions={
            <div className="flex flex-wrap gap-2">
              <Select
                aria-label="Filtrer par hôtel"
                value={hotelFilter}
                onChange={e => setHotelFilter(e.target.value)}
                options={[{ value: 'all', label: 'Tous les hôtels' }, ...hotels.map(h => ({ value: h.id, label: h.hotel_name }))]}
                containerClassName="min-w-[12rem]"
              />
              <Button variant="secondary" icon={RefreshCw} onClick={fetchAll} loading={loading}>Actualiser</Button>
            </div>
          }
        />

        {error && <Alert tone="danger" className="mb-5" title="Chargement impossible">{error}</Alert>}

        <div className="stagger mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
          <StatCard label="Inscriptions (3 mois)" value={totals.inscriptions} icon={UserPlus} loading={loading} />
          <StatCard label="Scans ce mois" value={totals.scansMonth} icon={CalendarDays} tone="info" loading={loading} />
          <StatCard label="Scans aujourd'hui" value={totals.scansToday} icon={ScanLine} tone="success" loading={loading} />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card title="Inscriptions par semaine" description="Nouveaux hôtels inscrits sur les 3 derniers mois" icon={UserPlus}>
            {loading ? (
              <Skeleton className="h-[280px] w-full" rounded="rounded-control" />
            ) : weeklyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  {chartDefs()}
                  <CartesianGrid {...chartTheme.grid} />
                  <XAxis dataKey="week" {...chartTheme.axis} />
                  <YAxis allowDecimals={false} {...chartTheme.axis} />
                  <Tooltip
                    formatter={(v) => [v, 'Inscriptions']}
                    {...chartTheme.tooltip}
                    cursor={chartTheme.cursorBar}
                  />
                  <Bar dataKey="inscriptions" fill={chartFill.bar} {...chartTheme.bar} name="Inscriptions" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState compact illustration="chart" title="Aucune inscription" description="Aucun hôtel inscrit dans les 3 derniers mois." />
            )}
          </Card>

          <Card title="Évolution des scans (30 derniers jours)" description={filterLabel} icon={Activity}>
            {loading ? (
              <Skeleton className="h-[280px] w-full" rounded="rounded-control" />
            ) : dailyScans.every(d => d.scans === 0) ? (
              <EmptyState compact illustration="chart" title="Aucun scan" description="Aucun scan enregistré sur cette période." />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={dailyScans} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  {chartDefs()}
                  <CartesianGrid {...chartTheme.grid} />
                  <XAxis dataKey="date" interval="preserveStartEnd" minTickGap={24} {...chartTheme.axis} />
                  <YAxis allowDecimals={false} {...chartTheme.axis} />
                  <Tooltip
                    formatter={(v) => [v, 'Scans']}
                    {...chartTheme.tooltip}
                    cursor={chartTheme.cursorLine}
                  />
                  <Area dataKey="scans" fill={chartFill.area} {...chartTheme.area} name="Scans" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>
      </PageContainer>
    </div>
  )
}

export default AdminAnalytics

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useHotel } from '../contexts/HotelContext'
import { BarChart3, Calendar, CalendarRange, Users, Clock, Camera, TrendingUp } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Card, EmptyState, Skeleton, StatCard, Table, TBody, TD, TH, THead, TR } from '../components/ui'
import { chartDefs, chartFill, chartTheme } from '../design/chartTheme'

type ClientRow = {
  nom: string | null
  prenoms: string | null
  chambre: string | null
  created_at: string | null
}

export default function Stats() {
  const navigate = useNavigate()
  const { hotelId } = useHotel()

  const [loading, setLoading] = useState(true)
  const [scansToday, setScansToday] = useState(0)
  const [scansThisMonth, setScansThisMonth] = useState(0)
  const [scansTotal, setScansTotal] = useState(0)
  const [lastClients, setLastClients] = useState<ClientRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [periodDates, setPeriodDates] = useState<string[]>([])

  useEffect(() => {
    if (!hotelId) return

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const now = new Date()
        const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0)
        const endOfToday = new Date(now); endOfToday.setHours(23, 59, 59, 999)
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)

        const start30 = new Date(startOfToday); start30.setDate(start30.getDate() - 29)

        const [todayRes, monthRes, totalRes, clientsRes, periodRes] = await Promise.all([
          supabase
            .from('clients')
            .select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId)
            .gte('created_at', startOfToday.toISOString())
            .lte('created_at', endOfToday.toISOString()),
          supabase
            .from('clients')
            .select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId)
            .gte('created_at', startOfMonth.toISOString())
            .lte('created_at', endOfMonth.toISOString()),
          supabase
            .from('clients')
            .select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId),
          supabase
            .from('clients')
            .select('nom, prenoms, chambre, created_at')
            .eq('hotel_id', hotelId)
            .order('created_at', { ascending: false })
            .limit(10),
          // Courbe 30 jours : dates de création uniquement
          supabase
            .from('clients')
            .select('created_at')
            .eq('hotel_id', hotelId)
            .gte('created_at', start30.toISOString())
            .limit(10000),
        ])
        if (!periodRes.error && periodRes.data) {
          setPeriodDates(periodRes.data.map((r) => r.created_at as string).filter(Boolean))
        }

        if (!todayRes.error && todayRes.count !== null) setScansToday(todayRes.count)
        if (!monthRes.error && monthRes.count !== null) setScansThisMonth(monthRes.count)
        if (!totalRes.error && totalRes.count !== null) setScansTotal(totalRes.count)
        if (!clientsRes.error && clientsRes.data) setLastClients(clientsRes.data)

        const firstError = todayRes.error ?? monthRes.error ?? totalRes.error ?? clientsRes.error
        if (firstError) {
          setError(`Erreur Supabase : ${firstError.message}`)
        }
      } catch {
        setError('Réseau indisponible — impossible de charger les statistiques.')
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [hotelId])

  const series = useMemo(() => {
    const counts = new Map<string, number>()
    for (const iso of periodDates) {
      const d = new Date(iso)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (29 - i))
      return {
        day: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        checkins: counts.get(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`) ?? 0,
      }
    })
  }, [periodDates])
  const periodTotal = series.reduce((s, d) => s + d.checkins, 0)
  const busiest = series.reduce((m, d) => (d.checkins > m.checkins ? d : m), series[0])

  const formatDate = (iso: string | null) => {
    if (!iso) return '—'
    const d = new Date(iso)
    return `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })} · ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  }

  return (
    <PageContainer>
      <PageHeader icon={BarChart3} title="Statistiques" subtitle="Activité de votre établissement" />

      {!hotelId && (
        <p className="py-12 text-center text-body-sm text-muted">Chargement du profil hôtel…</p>
      )}

      {hotelId && error && (
        <Alert tone="danger" title="Statistiques indisponibles" className="mb-6">{error}</Alert>
      )}

      {hotelId && !error && (
        <>
          <div className="stagger mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
            <StatCard label="Check-ins aujourd'hui" value={scansToday} icon={Calendar} loading={loading} />
            <StatCard label="Check-ins ce mois" value={scansThisMonth} icon={CalendarRange} loading={loading} />
            <StatCard label="Check-ins au total" value={scansTotal} icon={Users} tone="success" loading={loading} />
          </div>

          <Card
            className="mb-6"
            title="Check-ins des 30 derniers jours"
            description={loading ? undefined : `${periodTotal} check-in${periodTotal > 1 ? 's' : ''}${busiest && busiest.checkins > 0 ? ` · pic le ${busiest.day} (${busiest.checkins})` : ''}`}
            icon={TrendingUp}
          >
            {loading ? (
              <Skeleton className="h-56 w-full" rounded="rounded-control" />
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    {chartDefs()}
                    <CartesianGrid {...chartTheme.grid} />
                    <XAxis dataKey="day" interval="preserveStartEnd" minTickGap={24} {...chartTheme.axis} />
                    <YAxis allowDecimals={false} {...chartTheme.axis} />
                    <Tooltip formatter={(v) => [v, 'Check-ins']} {...chartTheme.tooltip} cursor={chartTheme.cursorLine} />
                    <Area dataKey="checkins" fill={chartFill.area} {...chartTheme.area} name="Check-ins" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card title="Derniers check-ins" icon={Clock} padding="none">
            {loading ? (
              <div className="space-y-4 p-5">
                {[0, 1, 2].map(i => (
                  <Skeleton key={i} className="h-10 w-full" rounded="rounded-control" />
                ))}
              </div>
            ) : lastClients.length === 0 ? (
              <EmptyState
                compact
                illustration="chart"
                title="Pas encore de statistiques"
                description="Vos indicateurs se rempliront au fil des check-ins enregistrés."
                action={{ label: 'Scanner un document', icon: Camera, onClick: () => navigate('/scan') }}
              />
            ) : (
              <Table bare caption="Derniers check-ins">
                <THead>
                  <tr>
                    <TH>Client</TH>
                    <TH>Chambre</TH>
                    <TH className="hidden sm:table-cell">Date</TH>
                  </tr>
                </THead>
                <TBody>
                  {lastClients.map((c, i) => (
                    <TR key={i}>
                      <TD>
                        <p className="font-semibold text-ink">{c.nom ?? '—'} {c.prenoms ?? ''}</p>
                        <p className="text-caption text-muted sm:hidden">{formatDate(c.created_at)}</p>
                      </TD>
                      <TD className="text-muted">{c.chambre ?? '—'}</TD>
                      <TD className="hidden whitespace-nowrap text-muted sm:table-cell">{formatDate(c.created_at)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </>
      )}
    </PageContainer>
  )
}

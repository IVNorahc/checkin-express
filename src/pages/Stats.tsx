import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useHotel } from '../contexts/HotelContext'
import { BarChart3, Calendar, CalendarRange, Users, Clock, Camera } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import StatCard from '../components/ui/StatCard'
import EmptyState from '../components/ui/EmptyState'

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

        const [todayRes, monthRes, totalRes, clientsRes] = await Promise.all([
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
        ])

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

  const formatDate = (iso: string | null) => {
    if (!iso) return '—'
    const d = new Date(iso)
    return `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })} · ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  }

  return (
    <PageContainer>
      <PageHeader icon={BarChart3} title="Statistiques" subtitle="Activité de votre établissement" />

      {!hotelId && (
        <p className="py-12 text-center text-sm text-slate-500">Chargement du profil hôtel…</p>
      )}

      {hotelId && error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {hotelId && !error && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <StatCard label="Check-ins aujourd'hui" value={scansToday} icon={Calendar} loading={loading} />
            <StatCard label="Check-ins ce mois" value={scansThisMonth} icon={CalendarRange} loading={loading} />
            <StatCard label="Check-ins au total" value={scansTotal} icon={Users} tone="emerald" loading={loading} />
          </div>

          <Card title="Derniers check-ins" icon={Clock} padding="none">
            {loading ? (
              <div className="space-y-4 p-5">
                {[0, 1, 2].map(i => (
                  <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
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
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Client</th>
                    <th className="px-5 py-2.5">Chambre</th>
                    <th className="hidden px-5 py-2.5 sm:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lastClients.map((c, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{c.nom ?? '—'} {c.prenoms ?? ''}</p>
                        <p className="text-xs text-slate-400 sm:hidden">{formatDate(c.created_at)}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{c.chambre ?? '—'}</td>
                      <td className="hidden whitespace-nowrap px-5 py-3 text-slate-600 sm:table-cell">{formatDate(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
    </PageContainer>
  )
}

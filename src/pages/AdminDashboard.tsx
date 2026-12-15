import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2, Users, Camera, TrendingUp, Clock, AlertCircle, BarChart2, Settings, Download, RefreshCw,
  MoreHorizontal, Pause, Play, CalendarPlus, Trash2, LayoutDashboard, ArrowRight, Briefcase, Rocket, type LucideIcon,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import AdminHeader from '../components/AdminHeader'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, AnimatedNumber, Badge, Button, Card, Dropdown, EmptyState, Modal, Skeleton, Table, TBody, TD, TH, THead, TR, useToast, type DropdownItem } from '../components/ui'
import { buttonClasses, cx, surfaceCard, toneSoft, type Tone } from '../components/ui/styles'
import { formatFCFA } from '../utils/currency'

// ── API helper ─────────────────────────────────────────────────────────────────

async function callAdminApi(action: string, params?: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action, ...params },
  })
  if (error) throw error
  return data
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

interface KPICardProps {
  title: string
  value: string | number
  icon: LucideIcon
  tone?: Tone
  sub?: string
  loading?: boolean
}

const KPICard: React.FC<KPICardProps> = ({ title, value, icon: Icon, tone = 'primary', sub, loading = false }) => {
  if (loading) {
    return (
      <div className={cx(surfaceCard, 'space-y-2.5 p-4')} aria-busy>
        <Skeleton className="h-8 w-8" rounded="rounded-control" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    )
  }
  return (
    <div className={cx(surfaceCard, 'p-4 transition duration-base ease-smooth hover:-translate-y-0.5 hover:shadow-md')}>
      <div className={cx('mb-3 flex h-8 w-8 items-center justify-center rounded-control', toneSoft[tone])}>
        <Icon size={16} aria-hidden />
      </div>
      <p className="truncate font-display text-h3 tabular-nums text-ink">{typeof value === 'number' ? <AnimatedNumber value={value} /> : value}</p>
      <p className="truncate text-caption text-muted">{title}</p>
      {sub && <p className="mt-0.5 truncate text-caption text-subtle">{sub}</p>}
    </div>
  )
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface HotelRow {
  id: string
  hotel_name: string
  email: string
  subscription_status: string
  trial_end: string
  created_at: string
  last_sign_in_at?: string
  last_login?: string
  ocr_scans_used: number
  monthly_scans: number
  status: string
  user_id: string
}

interface DetailedKPIs {
  totalHotels: number
  trialActive: number
  trialExpired: number
  starter: number
  business: number
  todayScans: number
  monthScans: number
  monthlyRevenue: number
}

// ── Component ─────────────────────────────────────────────────────────────────

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate()
  const toast = useToast()

  const [kpis, setKpis]             = useState<DetailedKPIs | null>(null)
  const [kpisLoading, setKpisLoading] = useState(true)
  const [kpisError, setKpisError]   = useState<string | null>(null)

  const [hotels, setHotels]               = useState<HotelRow[]>([])
  const [hotelsLoading, setHotelsLoading] = useState(true)
  const [hotelsError, setHotelsError]     = useState<string | null>(null)

  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'connected' | 'error'>('connecting')

  // ── Fetches (indépendants) ──────────────────────────────────────────────────

  const fetchKPIs = useCallback(async () => {
    setKpisLoading(true)
    setKpisError(null)
    try {
      const data = await callAdminApi('getDetailedKPIs')
      setKpis(data)
    } catch (err) {
      setKpisError(err instanceof Error ? err.message : 'Erreur KPIs')
    } finally {
      setKpisLoading(false)
    }
  }, [])

  const fetchHotels = useCallback(async () => {
    setHotelsLoading(true)
    setHotelsError(null)
    try {
      const { hotels: list } = await callAdminApi('listHotels')
      setHotels(list ?? [])
    } catch (err) {
      setHotelsError(err instanceof Error ? err.message : 'Erreur liste hôtels')
    } finally {
      setHotelsLoading(false)
    }
  }, [])

  const fetchAll = useCallback(() => {
    void fetchKPIs()
    void fetchHotels()
  }, [fetchKPIs, fetchHotels])

  useEffect(() => { fetchAll() }, [fetchAll])

  // ── Supabase Realtime ───────────────────────────────────────────────────────
  // Nécessite la migration 20240604_fix_admin_functions.sql pour que
  // is_admin_user() soit actif et que l'admin puisse voir les changements.

  useEffect(() => {
    const channel = supabase
      .channel('admin-dashboard-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hotels' },
        () => {
          void fetchHotels()
          void fetchKPIs()
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'clients' },
        () => { void fetchKPIs() },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED')   setRealtimeStatus('connected')
        if (status === 'CHANNEL_ERROR') setRealtimeStatus('error')
      })

    return () => { void supabase.removeChannel(channel) }
  }, [fetchHotels, fetchKPIs])

  // Polling 60 s en fallback si le realtime ne reçoit pas d'évènements
  useEffect(() => {
    const timer = window.setInterval(fetchAll, 60_000)
    return () => window.clearInterval(timer)
  }, [fetchAll])

  // ── Actions ────────────────────────────────────────────────────────────────

  const handleAction = async (hotelId: string, newStatus: string) => {
    const msg: Record<string, string> = {
      suspended: 'Suspendre ce compte ?',
      inactive:  'Désactiver définitivement ce compte ?',
      active:    'Réactiver ce compte ?',
    }
    if (!confirm(msg[newStatus] ?? 'Confirmer ?')) return
    const updateData: Record<string, unknown> = { subscription_status: newStatus }
    if (newStatus === 'active') {
      const end = new Date(); end.setDate(end.getDate() + 7)
      updateData.subscription_status = 'trial'
      updateData.trial_end = end.toISOString()
    }
    try {
      await callAdminApi('updateHotel', { hotelId, updateData })
      void fetchAll()
    } catch (err) {
      toast.error('Erreur', String(err))
    }
  }

  const handleExtendTrial = async (hotelId: string, days: number) => {
    if (!confirm(`Prolonger le trial de ${days} jours ?`)) return
    const end = new Date(); end.setDate(end.getDate() + days)
    try {
      await callAdminApi('updateHotel', {
        hotelId,
        updateData: { subscription_status: 'trial', trial_end: end.toISOString() },
      })
      void fetchAll()
    } catch (err) {
      toast.error('Erreur', String(err))
    }
  }

  const handleDelete = async (hotel: HotelRow) => {
    if (!confirm(`⚠️ Supprimer DÉFINITIVEMENT le compte de ${hotel.hotel_name} (${hotel.email}) ?\n\nAction irréversible.`)) return
    try {
      await callAdminApi('deleteHotel', { hotelId: hotel.id, userId: hotel.user_id })
      void fetchAll()
    } catch (err) {
      toast.error('Erreur de suppression', String(err))
    }
  }

  const fmtLogin = (iso?: string) => {
    if (!iso) return '—'
    const d = new Date(iso)
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    if (diffMin < 1)   return 'À l\'instant'
    if (diffMin < 60)  return `Il y a ${diffMin} min`
    const diffH = Math.floor(diffMin / 60)
    if (diffH < 24)    return `Il y a ${diffH} h`
    const diffD = Math.floor(diffH / 24)
    if (diffD < 7)     return `Il y a ${diffD} j`
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  }

  const exportCSV = () => {
    const headers = ['Hôtel', 'Email', 'Abonnement', 'Statut', 'Créé le', 'Fin essai', 'Scans mois', 'Scans total']
    const rows = hotels.map(h => [
      h.hotel_name, h.email, h.subscription_status,
      h.status, h.created_at, h.trial_end, h.monthly_scans, h.ocr_scans_used,
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `hotels-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── Badges ────────────────────────────────────────────────────────────────

  const subBadge = (status: string) => {
    const tones: Record<string, 'warning' | 'success' | 'primary'> = { trial: 'warning', starter: 'success', business: 'primary' }
    const labels: Record<string, string> = { trial: 'Trial', starter: 'Starter', business: 'Business' }
    return <Badge tone={tones[status] ?? 'danger'} size="sm">{labels[status] ?? 'Expiré'}</Badge>
  }

  const statusBadge = (status: string) => {
    const tones: Record<string, 'success' | 'warning' | 'danger'> = { active: 'success', suspended: 'warning', disabled: 'danger' }
    const labels: Record<string, string> = { active: 'Actif', suspended: 'Suspendu', disabled: 'Désactivé' }
    return <Badge tone={tones[status] ?? 'neutral'} size="sm" dot>{labels[status] ?? 'Inconnu'}</Badge>
  }

  const rowActions = (hotel: HotelRow): DropdownItem[] => {
    const isExpiredTrial = hotel.subscription_status === 'trial' && new Date(hotel.trial_end) < new Date()
    const items: DropdownItem[] = []
    if (hotel.status === 'active' && !isExpiredTrial) items.push({ label: 'Suspendre', icon: Pause, onSelect: () => handleAction(hotel.id, 'suspended') })
    if (hotel.status === 'suspended' || isExpiredTrial) items.push({ label: 'Réactiver', icon: Play, onSelect: () => handleAction(hotel.id, 'active') })
    items.push({ label: 'Prolonger le trial de 7 jours', icon: CalendarPlus, onSelect: () => handleExtendTrial(hotel.id, 7) })
    items.push({ label: 'Prolonger le trial de 30 jours', icon: CalendarPlus, onSelect: () => handleExtendTrial(hotel.id, 30) })
    items.push({ type: 'separator' })
    items.push({ label: 'Supprimer le compte', icon: Trash2, danger: true, onSelect: () => handleDelete(hotel) })
    return items
  }

  const realtime = {
    connected: { tone: 'success' as const, label: 'Temps réel actif' },
    error: { tone: 'danger' as const, label: 'Temps réel indisponible' },
    connecting: { tone: 'warning' as const, label: 'Connexion temps réel…' },
  }[realtimeStatus]

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-canvas">
      <AdminHeader />

      <PageContainer>
        <PageHeader
          icon={LayoutDashboard}
          eyebrow="Administration"
          title="Tableau de bord"
          subtitle={<Badge tone={realtime.tone} size="sm" dot>{realtime.label}</Badge>}
          actions={
            <>
              <Button variant="secondary" icon={RefreshCw} onClick={fetchAll} loading={kpisLoading || hotelsLoading}>Actualiser</Button>
              <Button variant="secondary" icon={Download} onClick={exportCSV} disabled={hotels.length === 0}>Exporter CSV</Button>
            </>
          }
        />

        {/* ── KPIs ── */}
        <section aria-label="Métriques en temps réel" className="mb-6">
          {kpisError && (
            <Alert
              tone="danger"
              icon={AlertCircle}
              className="mb-3"
              action={<Button size="sm" variant="secondary" onClick={fetchKPIs}>Réessayer</Button>}
            >
              KPIs : {kpisError}
            </Alert>
          )}

          <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KPICard title="Total hôtels" value={kpis?.totalHotels ?? hotels.length} icon={Building2} loading={kpisLoading && hotels.length === 0} />
            <KPICard title="Trial actif" value={kpis?.trialActive ?? 0} icon={Clock} tone="warning" loading={kpisLoading} />
            <KPICard title="Trial expiré" value={kpis?.trialExpired ?? 0} icon={AlertCircle} tone="danger" loading={kpisLoading} />
            <KPICard title="Starter" value={kpis?.starter ?? 0} icon={Rocket} tone="success" loading={kpisLoading} />
            <KPICard title="Business" value={kpis?.business ?? 0} icon={Briefcase} tone="primary" loading={kpisLoading} />
            <KPICard title="Scans aujourd'hui" value={kpis?.todayScans ?? 0} icon={Camera} tone="info" sub="depuis table clients" loading={kpisLoading} />
            <KPICard title="Scans ce mois" value={kpis?.monthScans ?? 0} icon={BarChart2} tone="info" loading={kpisLoading} />
            <KPICard title="Revenus/mois" value={kpis ? formatFCFA(kpis.monthlyRevenue) : '— FCFA'} icon={TrendingUp} tone="success" sub="40 000 FCFA × abonnés actifs" loading={kpisLoading} />
          </div>
        </section>

        {/* ── Raccourcis ── */}
        <section aria-label="Actions rapides" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: 'Gérer les utilisateurs', desc: 'Comptes, statuts, création', Icon: Users, onClick: () => navigate('/admin/users') },
            { label: 'Analytics', desc: 'Inscriptions et scans', Icon: BarChart2, onClick: () => navigate('/admin/analytics') },
            { label: 'Paramètres', desc: 'Plateforme et diffusion', Icon: Settings, onClick: () => setShowSettingsModal(true) },
          ].map(({ label, desc, Icon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="group flex items-center gap-3 rounded-card border border-line bg-surface p-4 text-left shadow-xs transition duration-base ease-smooth hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                <Icon size={18} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body-sm font-semibold text-ink">{label}</span>
                <span className="block text-caption text-muted">{desc}</span>
              </span>
              <ArrowRight size={16} aria-hidden className="text-subtle transition-transform duration-base group-hover:translate-x-0.5 group-hover:text-primary" />
            </button>
          ))}
        </section>

        {/* ── Hôtels inscrits ── */}
        <Card
          padding="none"
          title={`Hôtels inscrits (${hotelsLoading ? '…' : hotels.length})`}
          icon={Building2}
          action={
            <div className="hidden flex-wrap gap-1.5 sm:flex">
              <Badge tone="success" size="sm">{kpis?.starter ?? '…'} Starter</Badge>
              <Badge tone="primary" size="sm">{kpis?.business ?? '…'} Business</Badge>
              <Badge tone="warning" size="sm">{kpis?.trialActive ?? '…'} Trial</Badge>
              <Badge tone="danger" size="sm">{kpis?.trialExpired ?? '…'} Expirés</Badge>
            </div>
          }
        >
          {hotelsError && (
            <Alert
              tone="danger"
              icon={AlertCircle}
              className="m-4"
              action={<Button size="sm" variant="secondary" onClick={fetchHotels}>Réessayer</Button>}
            >
              {hotelsError}
            </Alert>
          )}

          {hotelsLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" rounded="rounded-control" />)}</div>
          ) : hotels.length === 0 ? (
            <EmptyState compact illustration="list" title="Aucun hôtel inscrit" description="Les nouveaux établissements apparaîtront ici en temps réel." />
          ) : (
            <>
              <div className="hidden lg:block">
                <Table bare caption="Hôtels inscrits">
                  <THead>
                    <tr>
                      <TH>Hôtel</TH>
                      <TH>Abonnement</TH>
                      <TH>Statut</TH>
                      <TH>Créé le</TH>
                      <TH>Fin essai</TH>
                      <TH>Dernière co.</TH>
                      <TH align="right">Scans mois</TH>
                      <TH align="right"><span className="sr-only">Actions</span></TH>
                    </tr>
                  </THead>
                  <TBody>
                    {hotels.map((hotel) => (
                      <TR key={hotel.id}>
                        <TD className="max-w-[16rem]">
                          <p className="truncate font-semibold text-ink">{hotel.hotel_name || '—'}</p>
                          <p className="truncate text-caption text-muted">{hotel.email}</p>
                        </TD>
                        <TD>{subBadge(hotel.subscription_status)}</TD>
                        <TD>{statusBadge(hotel.status)}</TD>
                        <TD className="whitespace-nowrap text-caption text-muted">{new Date(hotel.created_at).toLocaleDateString('fr-FR')}</TD>
                        <TD className="whitespace-nowrap text-caption text-muted">{hotel.trial_end ? new Date(hotel.trial_end).toLocaleDateString('fr-FR') : '—'}</TD>
                        <TD className="whitespace-nowrap text-caption text-muted">{fmtLogin(hotel.last_login)}</TD>
                        <TD align="right" className="whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-ink">{hotel.monthly_scans}</span>
                          {hotel.ocr_scans_used > 0 && <span className="ml-1 text-caption text-muted">/ {hotel.ocr_scans_used}</span>}
                        </TD>
                        <TD align="right">
                          <Dropdown
                            trigger={<MoreHorizontal size={16} />}
                            triggerLabel={`Actions pour ${hotel.hotel_name}`}
                            triggerClassName={buttonClasses({ variant: 'ghost', size: 'sm' }) + ' !px-2'}
                            items={rowActions(hotel)}
                          />
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>

              <ul className="divide-y divide-line lg:hidden">
                {hotels.map((hotel) => (
                  <li key={hotel.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{hotel.hotel_name || '—'}</p>
                        <p className="truncate text-caption text-muted">{hotel.email}</p>
                        <p className="mt-0.5 text-caption text-muted">{hotel.monthly_scans} scans ce mois · Connexion : {fmtLogin(hotel.last_login)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {subBadge(hotel.subscription_status)}
                        {statusBadge(hotel.status)}
                      </div>
                    </div>
                    <Dropdown
                      trigger={<><MoreHorizontal size={16} /> Actions</>}
                      triggerLabel={`Actions pour ${hotel.hotel_name}`}
                      triggerClassName={buttonClasses({ variant: 'secondary', size: 'sm' })}
                      items={rowActions(hotel)}
                      align="start"
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </PageContainer>

      {/* ── Modale Paramètres ── */}
      <Modal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        size="sm"
        title="Paramètres système"
        description="Les paramètres globaux sont gérés dans la page dédiée."
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowSettingsModal(false)}>Fermer</Button>
            <Button iconRight={ArrowRight} onClick={() => { setShowSettingsModal(false); navigate('/admin/parametres') }}>Ouvrir les paramètres</Button>
          </>
        }
      />
    </div>
  )
}

export default AdminDashboard

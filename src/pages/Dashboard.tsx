import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Camera, ClipboardList, Calendar, Users, BarChart3, RefreshCw,
  HelpCircle, MessageCircle, ScanLine, Pencil, FileText, X, Clock,
  Mail, Shield, Sparkles, Lock, Gauge, ChevronRight, LogOut, TrendingUp, Building2, Phone,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { initDB } from '../lib/db'
import { useHotel } from '../contexts/HotelContext'
import { isAdminUser } from '../utils/isAdmin'
import LogoutConfirmModal from '../components/LogoutConfirmModal'
import { BrandPanel } from '../components/ui/Decor'
import { PageContainer } from '../components/ui/PageHeader'
import { buttonClasses } from '../components/ui/styles'
import { Alert, Badge, Button, Card, EmptyState, Input, Skeleton, StatCard, Table, TBody, TD, TH, THead, TR, useToast } from '../components/ui'
import { chartDefs, chartFill, chartTheme } from '../design/chartTheme'

type HotelInfo = {
  subscription_status: string | null
  status: string | null
  trial_end: string | null
  ocr_scans_limit: number | null
  ocr_scans_period_used: number | null
  hotel_name: string | null
  phone: string | null
  logo_url: string | null
}

type DashboardProps = { onRequireLogin: () => void }

type RecentClient = {
  id: string
  name: string
  room: string
  nationality: string
  date: string
  present: boolean
}

// ─── Animated counter 0 → target, respects prefers-reduced-motion ───────────
function useCountUp(target: number, duration = 600, active = true) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!active) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || target === 0) {
      setCount(target)
      return
    }
    const start = performance.now()
    let raf: number
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1)
      setCount(Math.round(target * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, active])
  return count
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function Dashboard({ onRequireLogin }: DashboardProps) {
  const navigate = useNavigate()
  // hotel_id résolu par ProtectedRouteWrapper : fonctionne pour le propriétaire ET les employés
  const { hotelId, isEmployee } = useHotel()

  const [session, setSession] = useState<Session | null>(null)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [lastClients, setLastClients] = useState<RecentClient[]>([])
  const [scansToday, setScansToday] = useState(0)
  const [scansThisMonth, setScansThisMonth] = useState(0)
  const [clientsPresents, setClientsPresents] = useState(0)
  const [hotelInfo, setHotelInfo] = useState<HotelInfo | null>(null)
  const [welcomeDismissed, setWelcomeDismissed] = useState(
    () => localStorage.getItem('checkin_welcome_v1') === 'dismissed'
  )
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [showLogout, setShowLogout] = useState(false)
  const [clientsLoading, setClientsLoading] = useState(true)
  const [weekDates, setWeekDates] = useState<string[]>([])
  const toast = useToast()

  const dismissWelcome = () => {
    localStorage.setItem('checkin_welcome_v1', 'dismissed')
    setWelcomeDismissed(true)
  }

  const handleRefresh = () => {
    setIsRefreshing(true)
    setRefreshKey(k => k + 1)
    setTimeout(() => setIsRefreshing(false), 1500)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.replace(window.location.origin + '/login')
  }

  // ── Session ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession()
      if (!data.session) { onRequireLogin(); return }

      const isAdmin = isAdminUser(data.session.user)
      if (isAdmin) { navigate('/admin', { replace: true }); return }

      setSession(data.session)
      initDB(data.session.user.id)

      if (!hotelId) return

      const { data: hotelData, error } = await supabase
        .from('hotels')
        .select('subscription_status, status, trial_end, ocr_scans_limit, ocr_scans_period_used, hotel_name, phone, logo_url')
        .eq('id', hotelId)
        .maybeSingle()

      if (error) {
        console.error('Erreur récupération hôtel:', error)
        return
      }

      if (hotelData) {
        // Bascule côté serveur d'un essai échu en 'expired' (et remise à zéro mensuelle)
        const { data: access } = await supabase.rpc('check_scan_access', { p_consume: false })
        const acc = access as { reason: string | null } | null
        if (acc?.reason === 'expired') hotelData.subscription_status = 'expired'
        setHotelInfo(hotelData)
        // Seul le propriétaire peut compléter les infos de l'établissement
        if (!hotelData.hotel_name && !isEmployee) setNeedsOnboarding(true)
      }
    }
    void loadSession()
  }, [onRequireLogin, navigate, hotelId, isEmployee])

  // ── Clients ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    const loadClients = async () => {
      if (!session || !hotelId) { setClientsLoading(false); return }
      try {
        const { data: supabaseClients } = await supabase
          .from('clients')
          .select('id, nom, prenoms, chambre, nationalite, created_at, checkout_status')
          .eq('hotel_id', hotelId)
          .order('created_at', { ascending: false }).limit(8)

        if (supabaseClients) {
          setLastClients(supabaseClients.map(c => ({
            id: c.id,
            name: `${c.nom ?? ''} ${c.prenoms ?? ''}`.trim() || '—',
            room: c.chambre ?? '',
            nationality: c.nationalite ?? '',
            date: c.created_at ?? '',
            present: (c.checkout_status ?? 'present') === 'present',
          })))
        }

        const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0)
        const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0)
        const startOfWeek = new Date(startOfToday); startOfWeek.setDate(startOfWeek.getDate() - 6)

        const [{ count: todayC }, { count: monthC }, { count: presentsC }, { data: weekRows }] = await Promise.all([
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId).gte('created_at', startOfToday.toISOString()),
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId).gte('created_at', startOfMonth.toISOString()),
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId).eq('checkout_status', 'present'),
          // Activité des 7 derniers jours (graphique) : dates seules
          supabase.from('clients').select('created_at')
            .eq('hotel_id', hotelId).gte('created_at', startOfWeek.toISOString()).limit(5000),
        ])
        setWeekDates((weekRows ?? []).map((r) => r.created_at as string).filter(Boolean))
        setScansToday(todayC ?? 0)
        setScansThisMonth(monthC ?? 0)
        setClientsPresents(presentsC ?? 0)
      } finally {
        setClientsLoading(false)
      }
    }
    void loadClients()
  }, [session, hotelId, refreshKey])

  // ── Misc ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  // ── Derived ───────────────────────────────────────────────────────────────────
  const email = session?.user.email ?? ''
  const hotelName = hotelInfo?.hotel_name || email || 'Mon hôtel'

  // Compte suspendu : accès bloqué. Essai expiré : seul le scan OCR est bloqué.
  const isSuspended = hotelInfo?.status === 'suspended' || hotelInfo?.status === 'disabled' || hotelInfo?.subscription_status === 'suspended'
  const isExpired = useMemo(() => {
    if (!hotelInfo) return false
    if (hotelInfo.subscription_status === 'expired') return true
    return hotelInfo.subscription_status === 'trial'
      && (!hotelInfo.trial_end || new Date(hotelInfo.trial_end) <= new Date())
  }, [hotelInfo])
  const isTrial = hotelInfo?.subscription_status === 'trial' && !isExpired
  const trialDaysLeft = useMemo(() => {
    if (!isTrial || !hotelInfo?.trial_end) return 0
    return Math.max(0, Math.ceil((new Date(hotelInfo.trial_end).getTime() - Date.now()) / 86_400_000))
  }, [isTrial, hotelInfo])
  const scansLeft = hotelInfo?.ocr_scans_limit != null
    ? Math.max(0, hotelInfo.ocr_scans_limit - (hotelInfo.ocr_scans_period_used ?? 0))
    : null

  // ── Animated counters ─────────────────────────────────────────────────────────
  const countToday    = useCountUp(scansToday,      600, !clientsLoading)
  const countPresents = useCountUp(clientsPresents, 600, !clientsLoading)
  const countMonth    = useCountUp(scansThisMonth,  600, !clientsLoading)

  const weekSeries = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i))
      return d
    })
    return days.map((d) => {
      const next = new Date(d); next.setDate(next.getDate() + 1)
      const n = weekDates.filter((iso) => { const t = new Date(iso); return t >= d && t < next }).length
      return { day: d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }), checkins: n }
    })
  }, [weekDates])
  const weekTotal = weekSeries.reduce((sum, d) => sum + d.checkins, 0)
  const hour = new Date().getHours()
  const greeting = hour < 5 || hour >= 18 ? 'Bonsoir' : 'Bonjour'
  const quotaPct = hotelInfo?.ocr_scans_limit ? Math.min(100, Math.round(((hotelInfo.ocr_scans_period_used ?? 0) / hotelInfo.ocr_scans_limit) * 100)) : 0

  const todayLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const goScan = () => navigate(isExpired && !isEmployee ? '/subscribe' : '/scan')

  // ── Guards ────────────────────────────────────────────────────────────────────
  if (isSuspended) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        {showLogout && <LogoutConfirmModal onConfirm={handleSignOut} onCancel={() => setShowLogout(false)} />}
        <Card className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft">
            <Shield size={28} className="text-danger" aria-hidden />
          </div>
          <h1 className="mb-2 text-h2 text-ink">Votre compte a été suspendu</h1>
          <p className="mb-6 text-body-sm text-muted">Contactez-nous pour réactiver votre accès.</p>
          <a
            href="mailto:perceptasn@gmail.com?subject=R%C3%A9activation%20de%20mon%20acc%C3%A8s%20Check-in%20Express"
            className={buttonClasses({ fullWidth: true }) + ' mb-3'}
          >
            <Mail size={16} aria-hidden /> perceptasn@gmail.com
          </a>
          <Button variant="secondary" fullWidth icon={LogOut} onClick={() => setShowLogout(true)}>
            Déconnexion
          </Button>
        </Card>
      </div>
    )
  }

  if (needsOnboarding && session) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <div className="mb-6 text-center">
            <img src="/percepta-logo.png" alt="Check-in Express by Percepta" className="mx-auto mb-4 h-14 w-auto object-contain" />
            <h1 className="mb-1 text-h2 text-ink">Bienvenue dans Check-in Express !</h1>
            <p className="text-body-sm text-muted">Complétez vos informations pour commencer</p>
          </div>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const hotelNameVal = fd.get('hotelName') as string
              const phone = fd.get('phone') as string
              if (!hotelNameVal || !phone) { toast.warning('Veuillez remplir tous les champs'); return }
              if (!hotelId) { toast.error('Établissement introuvable', 'Reconnectez-vous.'); return }
              try {
                const { data: existing, error: chk } = await supabase.from('hotels').select('id')
                  .eq('phone', phone).neq('id', hotelId).maybeSingle()
                if (chk) { toast.error('Erreur lors de la vérification du téléphone'); return }
                if (existing) { toast.error('Ce numéro de téléphone est déjà associé à un compte.'); return }
                const { error: upd } = await supabase.from('hotels')
                  .update({ hotel_name: hotelNameVal, phone }).eq('id', hotelId)
                if (upd) { toast.error('Erreur', upd.message); return }
                window.location.replace(window.location.origin + '/dashboard')
              } catch { toast.error('Erreur lors de la mise à jour') }
            }}
          >
            <Input label="Nom de l’hôtel" name="hotelName" required leftIcon={Building2} placeholder="Ex : Hôtel de la Plage" />
            <Input label="Téléphone" type="tel" name="phone" required leftIcon={Phone} placeholder="Ex : +221 33 123 45 67" />
            <Button type="submit" size="lg" fullWidth className="!mt-6">Commencer avec Check-in Express</Button>
          </form>
        </Card>
      </div>
    )
  }

  const shortcuts = [
    { label: isExpired ? 'Scan désactivé' : 'Scanner', desc: 'Pièce d’identité', Icon: isExpired ? Lock : Camera, onClick: goScan, primary: true },
    { label: 'Fiches', desc: 'Fiches de contrôle', Icon: ClipboardList, onClick: () => navigate('/fiches') },
    { label: 'Historique', desc: 'Tous les clients', Icon: Clock, onClick: () => navigate('/historique') },
    { label: 'Statistiques', desc: 'Activité détaillée', Icon: BarChart3, onClick: () => navigate('/stats') },
  ]

  // ── Main render ───────────────────────────────────────────────────────────────
  return (
    <PageContainer>
      {/* ── Bandeau hôtel ── */}
      <BrandPanel intensity="subtle" className="mb-6 shadow-md">
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6">
          <div className="flex min-w-0 items-center gap-4">
            {hotelInfo?.logo_url ? (
              <img src={hotelInfo.logo_url} alt="" className="h-12 w-12 flex-shrink-0 rounded-control object-cover ring-2 ring-white/25" />
            ) : (
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-control bg-white/15 font-display text-xl font-bold text-white ring-1 ring-white/25">
                {hotelName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-caption font-medium text-white/75">{greeting} 👋</p>
              <h1 className="truncate text-h2 text-white">{hotelName}</h1>
              <p className="text-caption capitalize text-white/70">{todayLabel}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="glass" icon={RefreshCw} onClick={handleRefresh} disabled={isRefreshing} className={isRefreshing ? '[&>svg]:animate-spin' : ''}>
              Actualiser
            </Button>
            <Button variant="inverse" icon={isExpired ? Lock : Camera} onClick={goScan}>
              {isExpired ? 'Scan désactivé' : 'Scanner un document'}
            </Button>
          </div>
        </div>
      </BrandPanel>

      {/* ── Essai gratuit / essai terminé ── */}
      {isTrial && (
        <Alert
          tone="primary"
          icon={Sparkles}
          className="mb-6"
          title={`Essai gratuit : ${trialDaysLeft} jour${trialDaysLeft > 1 ? 's' : ''} restant${trialDaysLeft > 1 ? 's' : ''}`}
          action={!isEmployee && <Button size="sm" onClick={() => navigate('/subscribe')}>Passer à l’abonnement</Button>}
        >
          {scansLeft !== null && hotelInfo?.ocr_scans_limit ? (
            <div className="mt-1 max-w-xs">
              <div className="flex justify-between text-caption">
                <span>{scansLeft} scan{scansLeft > 1 ? 's' : ''} restant{scansLeft > 1 ? 's' : ''}</span>
                <span>{hotelInfo.ocr_scans_period_used ?? 0} / {hotelInfo.ocr_scans_limit}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary/15" role="progressbar" aria-valuenow={quotaPct} aria-valuemin={0} aria-valuemax={100} aria-label="Quota de scans utilisé">
                <div className="h-full rounded-full bg-brand-gradient transition-[width] duration-slow ease-smooth" style={{ width: `${quotaPct}%` }} />
              </div>
            </div>
          ) : null}
        </Alert>
      )}
      {isExpired && (
        <Alert
          tone="danger"
          icon={Lock}
          className="mb-6"
          title="Votre essai gratuit est terminé"
          action={!isEmployee && <Button size="sm" variant="danger" onClick={() => navigate('/subscribe')}>Passer à l’abonnement</Button>}
        >
          {isEmployee
            ? 'Le scan est désactivé. Demandez au responsable de l’établissement de souscrire un abonnement.'
            : 'Le scan est désactivé. Abonnez-vous pour continuer — vos données sont conservées.'}
        </Alert>
      )}

      {/* ── Indicateurs ── */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Check-ins aujourd'hui" value={countToday} icon={Calendar} loading={clientsLoading} />
        <StatCard label="Clients présents" value={countPresents} icon={Users} tone="success" loading={clientsLoading} />
        <StatCard label="Check-ins ce mois" value={countMonth} icon={BarChart3} tone="info" loading={clientsLoading} />
        <StatCard
          label={scansLeft !== null ? 'Scans restants' : 'Scans'}
          value={scansLeft !== null ? scansLeft : 'Illimités'}
          icon={Gauge}
          tone={scansLeft !== null && scansLeft <= 10 ? 'danger' : 'primary'}
          loading={!hotelInfo}
        />
      </div>

      {/* ── Onboarding (aucun scan, non masqué) ── */}
      {!welcomeDismissed && lastClients.length === 0 && hotelInfo !== null && !clientsLoading && (
        <Card
          className="mb-6"
          title="Bienvenue sur Check-in Express !"
          description="3 étapes pour votre premier check-in en 30 secondes"
          icon={Sparkles}
          action={
            <Button variant="ghost" size="sm" onClick={dismissWelcome} aria-label="Fermer" className="!px-2">
              <X size={16} />
            </Button>
          }
        >
          <ol className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              { step: '1', Icon: ScanLine, title: 'Scannez le document', desc: "Photographiez la pièce d'identité avec la caméra arrière" },
              { step: '2', Icon: Pencil, title: 'Vérifiez les données', desc: "L'OCR remplit automatiquement — corrigez si besoin" },
              { step: '3', Icon: FileText, title: 'Signez & générez', desc: 'Signature sur écran, fiche PDF créée instantanément' },
            ].map(({ step, Icon, title, desc }) => (
              <li key={step} className="relative flex gap-3 rounded-control border border-line bg-surface-muted/60 p-4">
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-gradient text-body-sm font-bold text-white shadow-primary">
                  {step}
                </span>
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-1.5">
                    <Icon size={14} className="flex-shrink-0 text-primary" aria-hidden />
                    <p className="text-body-sm font-semibold text-ink">{title}</p>
                  </div>
                  <p className="text-caption text-muted">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
          <Button icon={Camera} onClick={() => { dismissWelcome(); goScan() }}>
            Faire mon premier scan
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* ── Activité 7 jours ── */}
          <Card
            title="Activité des 7 derniers jours"
            description={clientsLoading ? undefined : `${weekTotal} check-in${weekTotal > 1 ? 's' : ''} sur la période`}
            icon={TrendingUp}
          >
            {clientsLoading ? (
              <Skeleton className="h-48 w-full" rounded="rounded-control" />
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekSeries} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    {chartDefs()}
                    <CartesianGrid {...chartTheme.grid} />
                    <XAxis dataKey="day" {...chartTheme.axis} />
                    <YAxis allowDecimals={false} {...chartTheme.axis} />
                    <Tooltip formatter={(v) => [v, 'Check-ins']} {...chartTheme.tooltip} cursor={chartTheme.cursorBar} />
                    <Bar dataKey="checkins" fill={chartFill.bar} {...chartTheme.bar} name="Check-ins" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* ── Derniers clients ── */}
          <Card
            title="Derniers clients scannés"
            icon={Clock}
            padding="none"
            action={
              lastClients.length > 0 && (
                <Button variant="ghost" size="sm" iconRight={ChevronRight} onClick={() => navigate('/historique')} className="text-primary">
                  Voir tout
                </Button>
              )
            }
          >
            {clientsLoading ? (
              <div className="space-y-4 p-5">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-6 w-16" rounded="rounded-full" />
                  </div>
                ))}
              </div>
            ) : lastClients.length === 0 ? (
              <EmptyState
                compact
                illustration="scan"
                title="Aucun check-in pour l'instant"
                description="Vos clients apparaîtront ici dès votre premier scan de pièce d'identité."
                action={isExpired ? undefined : { label: 'Démarrer mon premier scan', icon: Camera, onClick: goScan }}
              />
            ) : (
              <>
                {/* Mobile : liste compacte */}
                <ul className="divide-y divide-line sm:hidden">
                  {lastClients.map((c) => {
                    const d = new Date(c.date)
                    return (
                      <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-body-sm font-semibold text-ink">{c.name}</p>
                          <p className="text-caption text-muted">
                            {d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} {d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · Chambre {c.room || '—'}
                          </p>
                        </div>
                        <Badge tone={c.present ? 'success' : 'neutral'} dot size="sm">{c.present ? 'Présent' : 'Parti'}</Badge>
                      </li>
                    )
                  })}
                </ul>
                {/* Desktop : tableau */}
                <div className="hidden sm:block">
                  <Table bare caption="Derniers clients scannés" className="[&_table]:min-w-0">
                    <THead>
                      <tr>
                        <TH>Client</TH>
                        <TH>Chambre</TH>
                        <TH className="hidden md:table-cell">Nationalité</TH>
                        <TH>Arrivée</TH>
                        <TH align="right">Statut</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {lastClients.map((c) => {
                        const d = new Date(c.date)
                        return (
                          <TR key={c.id}>
                            <TD className="max-w-[14rem] truncate font-semibold">{c.name}</TD>
                            <TD className="text-muted">{c.room || '—'}</TD>
                            <TD className="hidden text-muted md:table-cell">{c.nationality || '—'}</TD>
                            <TD className="whitespace-nowrap text-muted">
                              {d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} · {d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                            </TD>
                            <TD align="right">
                              <Badge tone={c.present ? 'success' : 'neutral'} dot>{c.present ? 'Présent' : 'Parti'}</Badge>
                            </TD>
                          </TR>
                        )
                      })}
                    </TBody>
                  </Table>
                </div>
              </>
            )}
          </Card>
        </div>

        {/* ── Colonne latérale ── */}
        <div className="space-y-6">
          <Card title="Raccourcis">
            <div className="grid grid-cols-2 gap-3">
              {shortcuts.map(({ label, desc, Icon, onClick, primary }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className={`group flex flex-col items-start gap-3 rounded-control border p-3.5 text-left transition duration-base ease-smooth hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    primary ? 'border-transparent bg-brand-gradient text-white shadow-primary' : 'border-line bg-surface hover:border-primary/30'
                  }`}
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-control ${primary ? 'bg-white/15' : 'bg-primary-soft text-primary'}`}>
                    <Icon size={18} aria-hidden />
                  </span>
                  <span>
                    <span className={`block text-body-sm font-semibold ${primary ? 'text-white' : 'text-ink'}`}>{label}</span>
                    <span className={`block text-caption ${primary ? 'text-white/75' : 'text-muted'}`}>{desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Besoin d'aide ?" icon={HelpCircle}>
            <p className="mb-4 text-body-sm text-muted">
              Guides pas à pas, questions fréquentes et contact direct avec notre équipe.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="sm" icon={HelpCircle} onClick={() => navigate('/aide')}>Aide</Button>
              <Button variant="secondary" size="sm" icon={MessageCircle} onClick={() => navigate('/support')}>Support</Button>
            </div>
          </Card>
        </div>
      </div>

      {/* ── Liens légaux ── */}
      <footer className="mt-8 border-t border-line pt-4 text-center text-caption text-muted">
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
          {[
            { label: 'CGU', path: '/cgu' },
            { label: 'Confidentialité', path: '/confidentialite' },
            { label: 'Mentions légales', path: '/mentions-legales' },
          ].map(({ label, path }) => (
            <button key={path} onClick={() => navigate(path)} className="hover:text-ink hover:underline">
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2">© 2026 Percepta SUARL · Tous droits réservés</p>
      </footer>
    </PageContainer>
  )
}

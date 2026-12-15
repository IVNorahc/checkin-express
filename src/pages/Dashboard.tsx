import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Camera, ClipboardList, Calendar, Users, BarChart3, RefreshCw,
  HelpCircle, MessageCircle, ScanLine, Pencil, FileText, X, Clock,
  Mail, Shield, Sparkles, Lock, Gauge, ChevronRight, LogOut,
} from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { initDB } from '../lib/db'
import { useHotel } from '../contexts/HotelContext'
import { isAdminUser } from '../utils/isAdmin'
import LogoutConfirmModal from '../components/LogoutConfirmModal'
import { BrandPanel } from '../components/ui/Decor'
import { PageContainer } from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import StatCard from '../components/ui/StatCard'
import EmptyState from '../components/ui/EmptyState'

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

        const [{ count: todayC }, { count: monthC }, { count: presentsC }] = await Promise.all([
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId).gte('created_at', startOfToday.toISOString()),
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId).gte('created_at', startOfMonth.toISOString()),
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelId).eq('checkout_status', 'present'),
        ])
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

  const todayLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const goScan = () => navigate(isExpired && !isEmployee ? '/subscribe' : '/scan')

  // ── Guards ────────────────────────────────────────────────────────────────────
  if (isSuspended) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        {showLogout && <LogoutConfirmModal onConfirm={handleSignOut} onCancel={() => setShowLogout(false)} />}
        <Card className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-danger/10">
            <Shield size={28} className="text-danger" />
          </div>
          <h1 className="mb-3 text-2xl font-bold text-ink">Votre compte a été suspendu</h1>
          <p className="mb-6 text-sm leading-relaxed text-muted">
            Contactez-nous pour réactiver votre accès.
          </p>
          <a href="mailto:perceptasn@gmail.com?subject=R%C3%A9activation%20de%20mon%20acc%C3%A8s%20Check-in%20Express"
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-primary-dark">
            <Mail size={16} /> perceptasn@gmail.com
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
            <img src="/percepta-logo.png" alt="Check-in Express by Percepta"
              className="grayscale mx-auto mb-4 h-16 w-auto object-contain" />
            <h1 className="mb-2 text-2xl font-bold text-ink">Bienvenue dans Check-in Express !</h1>
            <p className="text-muted">Complétez vos informations pour commencer</p>
          </div>
          <form onSubmit={async (e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const hotelNameVal = fd.get('hotelName') as string
            const phone = fd.get('phone') as string
            if (!hotelNameVal || !phone) { alert('Veuillez remplir tous les champs'); return }
            if (!hotelId) { alert('Établissement introuvable. Reconnectez-vous.'); return }
            try {
              const { data: existing, error: chk } = await supabase.from('hotels').select('id')
                .eq('phone', phone).neq('id', hotelId).maybeSingle()
              if (chk) { alert('Erreur lors de la vérification du téléphone'); return }
              if (existing) { alert('Ce numéro de téléphone est déjà associé à un compte.'); return }
              const { error: upd } = await supabase.from('hotels')
                .update({ hotel_name: hotelNameVal, phone }).eq('id', hotelId)
              if (upd) { alert('Erreur: ' + upd.message); return }
              window.location.replace(window.location.origin + '/dashboard')
            } catch { alert('Erreur lors de la mise à jour') }
          }}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-ink mb-2">Nom de l'hôtel *</label>
              <input type="text" name="hotelName" required
                className="w-full px-3 py-2 border border-line rounded-xl bg-white text-ink focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Ex: Hôtel de la Plage" />
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-ink mb-2">Téléphone *</label>
              <input type="tel" name="phone" required
                className="w-full px-3 py-2 border border-line rounded-xl bg-white text-ink focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Ex: +221 33 123 45 67" />
            </div>
            <button type="submit"
              className="w-full bg-primary text-white py-3 px-6 rounded-xl font-semibold hover:bg-primary-dark transition-colors">
              Commencer avec Check-in Express
            </button>
          </form>
        </Card>
      </div>
    )
  }

  // ── Main render ───────────────────────────────────────────────────────────────
  return (
    <PageContainer>
      {/* ── Bandeau hôtel ── */}
      <BrandPanel intensity="subtle" className="mb-6 shadow-md">
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6">
        <div className="flex min-w-0 items-center gap-4">
          {hotelInfo?.logo_url ? (
            <img src={hotelInfo.logo_url} alt="" className="h-12 w-12 flex-shrink-0 rounded-xl object-cover ring-2 ring-white/25" />
          ) : (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 text-xl font-bold text-white ring-1 ring-white/25">
              {hotelName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight text-white">{hotelName}</h1>
            <p className="text-sm capitalize text-white/75">{todayLabel}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/20 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            Actualiser
          </button>
          <Button variant="inverse" icon={isExpired ? Lock : Camera} onClick={goScan}>
            {isExpired ? 'Scan désactivé' : 'Scanner un document'}
          </Button>
        </div>
      </div>
      </BrandPanel>

      {/* ── Bandeau essai gratuit / essai terminé ── */}
      {isTrial && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary-soft">
              <Sparkles size={18} className="text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-primary">
                Essai gratuit : {trialDaysLeft} jour{trialDaysLeft > 1 ? 's' : ''} restant{trialDaysLeft > 1 ? 's' : ''}
              </p>
              {scansLeft !== null && (
                <p className="text-xs text-primary">{scansLeft} scan{scansLeft > 1 ? 's' : ''} restant{scansLeft > 1 ? 's' : ''} sur {hotelInfo?.ocr_scans_limit}</p>
              )}
            </div>
          </div>
          {!isEmployee && (
            <Button size="sm" onClick={() => navigate('/subscribe')}>Passer à l'abonnement</Button>
          )}
        </div>
      )}
      {isExpired && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-danger/10">
              <Lock size={18} className="text-danger" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-danger">Votre essai gratuit est terminé</p>
              <p className="text-xs text-danger">
                {isEmployee
                  ? 'Le scan est désactivé. Demandez au responsable de l\'établissement de souscrire un abonnement.'
                  : 'Le scan est désactivé. Abonnez-vous pour continuer — vos données sont conservées.'}
              </p>
            </div>
          </div>
          {!isEmployee && (
            <Button size="sm" variant="danger" onClick={() => navigate('/subscribe')}>Passer à l'abonnement</Button>
          )}
        </div>
      )}

      {/* ── Indicateurs ── */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Check-ins aujourd'hui" value={countToday} icon={Calendar} loading={clientsLoading} />
        <StatCard label="Clients présents" value={countPresents} icon={Users} tone="success" loading={clientsLoading} />
        <StatCard label="Check-ins ce mois" value={countMonth} icon={BarChart3} loading={clientsLoading} />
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
          action={
            <button onClick={dismissWelcome}
              className="rounded-xl p-1.5 text-muted transition-colors hover:bg-canvas hover:text-muted"
              aria-label="Fermer">
              <X size={16} />
            </button>
          }
        >
          <p className="mb-4 text-sm text-muted">3 étapes pour votre premier check-in en 30 secondes</p>
          <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              { step: '1', Icon: ScanLine, title: 'Scannez le document', desc: "Photographiez la pièce d'identité avec la caméra arrière" },
              { step: '2', Icon: Pencil, title: 'Vérifiez les données', desc: "L'OCR remplit automatiquement — corrigez si besoin" },
              { step: '3', Icon: FileText, title: 'Signez & générez', desc: 'Signature sur écran, fiche PDF créée instantanément' },
            ].map(({ step, Icon, title, desc }) => (
              <div key={step} className="flex gap-3 rounded-xl bg-canvas p-4">
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                  {step}
                </span>
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-1.5">
                    <Icon size={14} className="flex-shrink-0 text-primary" />
                    <p className="text-sm font-semibold text-ink">{title}</p>
                  </div>
                  <p className="text-sm leading-snug text-muted">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <Button icon={Camera} onClick={() => { dismissWelcome(); goScan() }}>
            Faire mon premier scan
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Derniers clients ── */}
        <Card
          className="lg:col-span-2"
          title="Derniers clients scannés"
          icon={Clock}
          padding="none"
          action={
            lastClients.length > 0 && (
              <button onClick={() => navigate('/historique')}
                className="flex items-center gap-0.5 text-sm font-semibold text-primary hover:underline">
                Voir tout <ChevronRight size={14} />
              </button>
            )
          }
        >
          {clientsLoading ? (
            <div className="space-y-4 p-5">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 animate-pulse rounded-xl bg-line" />
                    <div className="h-3 w-1/2 animate-pulse rounded-xl bg-line" />
                  </div>
                  <div className="h-6 w-16 flex-shrink-0 animate-pulse rounded-full bg-line" />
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
            <table className="w-full text-sm">
              <thead className="hidden bg-canvas text-left text-xs font-semibold uppercase tracking-wide text-muted sm:table-header-group">
                <tr>
                  <th className="px-5 py-2.5">Client</th>
                  <th className="px-5 py-2.5">Chambre</th>
                  <th className="hidden px-5 py-2.5 md:table-cell">Nationalité</th>
                  <th className="px-5 py-2.5">Arrivée</th>
                  <th className="px-5 py-2.5 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {lastClients.map((c) => {
                  const d = new Date(c.date)
                  const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
                  const timeStr = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-canvas">
                      <td className="px-5 py-3">
                        <p className="truncate font-semibold text-ink">{c.name}</p>
                        <p className="text-xs text-muted sm:hidden">{dateStr} {timeStr} · Chambre {c.room || '—'}</p>
                      </td>
                      <td className="hidden px-5 py-3 text-muted sm:table-cell">{c.room || '—'}</td>
                      <td className="hidden px-5 py-3 text-muted md:table-cell">{c.nationality || '—'}</td>
                      <td className="hidden whitespace-nowrap px-5 py-3 text-muted sm:table-cell">{dateStr} · {timeStr}</td>
                      <td className="px-5 py-3 text-right">
                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          c.present
                            ? 'border-success/30 bg-success/10 text-success'
                            : 'border-muted/20 bg-muted/10 text-muted'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${c.present ? 'bg-success' : 'bg-muted'}`} />
                          {c.present ? 'Présent' : 'Parti'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </Card>

        {/* ── Colonne latérale ── */}
        <div className="space-y-6">
          <Card title="Actions rapides">
            <div className="space-y-2.5">
              <Button fullWidth icon={isExpired ? Lock : Camera} onClick={goScan}>
                {isExpired ? 'Scan désactivé' : 'Scanner un document'}
              </Button>
              <Button fullWidth variant="secondary" icon={ClipboardList} onClick={() => navigate('/fiches')}>
                Fiches de contrôle
              </Button>
              <Button fullWidth variant="secondary" icon={Clock} onClick={() => navigate('/historique')}>
                Historique des clients
              </Button>
              <Button fullWidth variant="secondary" icon={BarChart3} onClick={() => navigate('/stats')}>
                Statistiques
              </Button>
            </div>
          </Card>

          <Card title="Besoin d'aide ?" icon={HelpCircle}>
            <p className="mb-4 text-sm text-muted">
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
      <footer className="mt-8 border-t border-line pt-4 text-center text-xs text-muted">
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
          {[
            { label: 'CGU', path: '/cgu' },
            { label: 'Confidentialité', path: '/confidentialite' },
            { label: 'Mentions légales', path: '/mentions-legales' },
          ].map(({ label, path }) => (
            <button key={path} onClick={() => navigate(path)} className="hover:text-muted hover:underline">
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2">© 2026 Percepta SUARL · Tous droits réservés</p>
      </footer>
    </PageContainer>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion, type Variants } from 'framer-motion'
import {
  Camera, ClipboardList, Calendar, Users, BarChart3,
  Settings, RefreshCw, Wifi, WifiOff, LogOut,
  HelpCircle, MessageCircle, Building2,
  ScanLine, Pencil, FileText, X, CheckCircle2, Clock,
  Mail, Shield, Home, Sparkles, Lock,
} from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { initDB, type Client } from '../lib/db'
import { useHotel } from '../contexts/HotelContext'
import { isAdminUser } from '../utils/isAdmin'
import LogoutConfirmModal from '../components/LogoutConfirmModal'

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

// ─── Skeleton placeholder ────────────────────────────────────────────────────
function Sk({ className = '' }: { className?: string }) {
  return <div className={`bg-slate-200 animate-pulse rounded-xl ${className}`} />
}

// ─── Framer-motion variants ───────────────────────────────────────────────────
const cardIn: Variants = {
  hidden: { opacity: 0, y: 14 },
  show:   { opacity: 1, y: 0,  transition: { duration: 0.32, ease: 'easeOut' } },
}
const stagger: Variants = { show: { transition: { staggerChildren: 0.05 } } }

// ─── Component ────────────────────────────────────────────────────────────────
export default function Dashboard({ onRequireLogin }: DashboardProps) {
  const navigate = useNavigate()
  const prefersReduced = useReducedMotion()
  // hotel_id résolu par ProtectedRouteWrapper : fonctionne pour le propriétaire ET les employés
  const { hotelId, isEmployee } = useHotel()

  const [session, setSession] = useState<Session | null>(null)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [lastClients, setLastClients] = useState<Client[]>([])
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
          .from('clients').select('*').eq('hotel_id', hotelId)
          .order('created_at', { ascending: false }).limit(10)

        if (supabaseClients) {
          setLastClients(supabaseClients.map(c => ({
            id: c.id, surname: c.nom ?? '', givenNames: c.prenoms ?? '',
            dateOfBirth: c.date_naissance ?? '', documentType: c.document_type ?? '',
            documentNumber: c.numero_document ?? '', nationality: c.nationalite ?? '',
            sex: '', expiryDate: c.date_expiration ?? '', roomNumber: c.chambre ?? '',
            scanDate: c.created_at ?? '', printed: false, syncStatus: 'synced' as const,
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

  // ── Online / offline ─────────────────────────────────────────────────────────
  useEffect(() => {
    const on = () => setIsOnline(true)
    const off = () => setIsOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  // ── Derived ───────────────────────────────────────────────────────────────────
  const email = session?.user.email ?? ''
  const hotelName = hotelInfo?.hotel_name || email || 'Mon hôtel'
  const isAdmin = isAdminUser(session?.user)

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

  const stats = [
    { icon: Calendar, value: countToday,    label: "Aujourd'hui",  color: 'text-[#1e3a8a]',  bg: 'bg-blue-50' },
    { icon: Users,    value: countPresents, label: 'Présents',      color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { icon: BarChart3,value: countMonth,    label: 'Ce mois',       color: 'text-[#1e3a8a]',  bg: 'bg-blue-50' },
  ]

  // ── Desktop nav items ─────────────────────────────────────────────────────────
  const desktopNav = [
    { path: '/dashboard',  label: 'Accueil',          Icon: Home          },
    { path: '/scanner',   label: 'Scanner',          Icon: Camera        },
    { path: '/historique', label: 'Historique',       Icon: Clock         },
    { path: '/fiches',    label: 'Fiches de contrôle',Icon: ClipboardList },
    { path: '/stats',     label: 'Statistiques',      Icon: BarChart3     },
  ]

  // ── Guards ────────────────────────────────────────────────────────────────────
  if (isSuspended) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-4">
        {showLogout && <LogoutConfirmModal onConfirm={handleSignOut} onCancel={() => setShowLogout(false)} />}
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <Shield size={28} className="text-red-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-3">
            Votre compte a été suspendu
          </h1>
          <p className="text-gray-600 mb-6 leading-relaxed text-sm">
            Contactez-nous pour réactiver votre accès.
          </p>
          <a href="mailto:perceptasn@gmail.com?subject=R%C3%A9activation%20de%20mon%20acc%C3%A8s%20Check-in%20Express"
            className="flex items-center justify-center gap-2 w-full bg-[#1e3a8a] text-white py-3 px-6 rounded-xl font-semibold hover:bg-[#162f6b] transition-colors mb-3">
            <Mail size={16} /> perceptasn@gmail.com
          </a>
          <button onClick={() => setShowLogout(true)}
            className="w-full border border-gray-200 text-gray-600 py-3 px-6 rounded-xl font-medium hover:bg-gray-50 transition-colors text-sm">
            Déconnexion
          </button>
        </div>
      </div>
    )
  }

  if (needsOnboarding && session) {
    return (
      <div className="min-h-screen bg-[#e8f4fd] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <img src="/percepta-logo.png" alt="Check-in Express by Percepta"
              className="h-16 w-auto object-contain mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Bienvenue dans Check-in Express !</h1>
            <p className="text-gray-600">Complétez vos informations pour commencer</p>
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
              <label className="block text-sm font-medium text-gray-700 mb-2">Nom de l'hôtel *</label>
              <input type="text" name="hotelName" required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Hôtel de la Plage" />
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone *</label>
              <input type="tel" name="phone" required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: +221 33 123 45 67" />
            </div>
            <button type="submit"
              className="w-full bg-[#1e3a8a] text-white py-3 px-6 rounded-xl font-semibold hover:bg-[#162f6b] transition-colors">
              Commencer avec Check-in Express
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ── Main render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50">
      {showLogout && <LogoutConfirmModal onConfirm={handleSignOut} onCancel={() => setShowLogout(false)} />}

      {/* ── Sticky top block: brand header + desktop nav ── */}
      <div className="sticky top-0 z-20 bg-white shadow-sm">

        {/* Row 1 — Brand bar */}
        <header className="flex items-center justify-between px-4 md:px-6 py-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <img src="/percepta-logo.png" alt="Check-in Express" className="h-7 w-auto object-contain" />
            <span className="font-bold text-[#1e3a8a] text-sm hidden sm:block">Check-in Express</span>
          </div>

          <div className="flex items-center gap-1">
            {/* Network */}
            <span className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full border ${
              isOnline ? 'text-green-700 bg-green-50 border-green-200' : 'text-red-700 bg-red-50 border-red-200 animate-pulse'
            }`}>
              {isOnline ? <Wifi size={11} /> : <WifiOff size={11} />}
              <span className="hidden xs:inline">{isOnline ? 'En ligne' : 'Hors ligne'}</span>
            </span>

            {/* Refresh */}
            <button onClick={handleRefresh} disabled={isRefreshing} title="Actualiser"
              className="text-slate-500 hover:text-[#1e3a8a] p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            </button>

            {/* Settings */}
            <button onClick={() => navigate('/parametres')} title="Paramètres"
              className="text-slate-500 hover:text-[#1e3a8a] p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
              <Settings size={15} />
            </button>

            {isAdmin && (
              <button onClick={() => navigate('/admin')}
                className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Admin
              </button>
            )}

            {/* Logout */}
            <button onClick={() => setShowLogout(true)}
              className="flex items-center gap-1.5 bg-[#1e3a8a] text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#162f6b] transition-colors">
              <LogOut size={13} />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </header>

        {/* Row 2 — Desktop horizontal nav (hidden on mobile, mobile uses bottom tabs from Layout) */}
        <nav className="hidden sm:flex items-center gap-0 px-2 md:px-4 overflow-x-auto">
          {desktopNav.map(({ path, label, Icon }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex items-center gap-1.5 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                path === '/dashboard'
                  ? 'border-[#1e3a8a] text-[#1e3a8a]'
                  : 'border-transparent text-slate-500 hover:text-[#1e3a8a] hover:border-[#1e3a8a]/40'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* ── Content ── */}
      <main className="max-w-3xl mx-auto px-4 md:px-6 pb-10 pt-5">

        {/* Brand hero banner — solid gradient, no photo */}
        <div
          className="rounded-2xl mb-4 px-5 py-4 flex items-center gap-4"
          style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 60%, #3b82f6 100%)' }}
        >
          {/* Logo or initials */}
          {hotelInfo?.logo_url ? (
            <img
              src={hotelInfo.logo_url}
              alt={hotelName}
              className="h-12 w-12 rounded-xl object-cover flex-shrink-0 ring-2 ring-white/30"
            />
          ) : (
            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 ring-2 ring-white/20">
              <span className="text-white font-bold text-xl">
                {hotelName.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h1 className="text-white font-bold text-base sm:text-lg truncate leading-tight">
              {hotelName}
            </h1>
          </div>
        </div>

        {/* ── Bandeau essai gratuit / essai terminé ── */}
        {isTrial && (
          <div className="rounded-2xl mb-4 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 bg-amber-50 border border-amber-200">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Sparkles size={18} className="text-amber-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-900">
                  Essai gratuit : {trialDaysLeft} jour{trialDaysLeft > 1 ? 's' : ''} restant{trialDaysLeft > 1 ? 's' : ''}
                </p>
                {scansLeft !== null && (
                  <p className="text-xs text-amber-700">{scansLeft} scan{scansLeft > 1 ? 's' : ''} restant{scansLeft > 1 ? 's' : ''} sur {hotelInfo?.ocr_scans_limit}</p>
                )}
              </div>
            </div>
            {!isEmployee && (
              <button onClick={() => navigate('/subscribe')}
                className="text-sm font-semibold px-4 py-2 rounded-xl bg-[#1e3a8a] text-white hover:bg-[#162f6b] transition-colors whitespace-nowrap">
                Passer à l'abonnement
              </button>
            )}
          </div>
        )}
        {isExpired && (
          <div className="rounded-2xl mb-4 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 bg-red-50 border border-red-200">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <Lock size={18} className="text-red-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-red-900">Votre essai gratuit est terminé</p>
                <p className="text-xs text-red-700">
                  {isEmployee
                    ? 'Le scan est désactivé. Demandez au responsable de l\'établissement de souscrire un abonnement.'
                    : 'Le scan est désactivé. Abonnez-vous pour continuer — vos données sont conservées.'}
                </p>
              </div>
            </div>
            {!isEmployee && (
              <button onClick={() => navigate('/subscribe')}
                className="text-sm font-semibold px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap">
                Passer à l'abonnement
              </button>
            )}
          </div>
        )}

        {/* ── Action buttons ── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <motion.button
            onClick={() => navigate(isExpired && !isEmployee ? '/subscribe' : '/scanner')}
            whileHover={prefersReduced ? {} : { scale: 1.02 }}
            whileTap={prefersReduced ? {} : { scale: 0.97 }}
            className="flex-1 flex items-center justify-center gap-2.5 py-4 rounded-2xl text-white font-bold text-base sm:text-lg shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)', boxShadow: '0 6px 20px rgba(30,58,138,0.28)' }}
          >
            {isExpired ? <Lock size={22} strokeWidth={2.5} /> : <Camera size={22} strokeWidth={2.5} />}
            {isExpired ? 'Scan désactivé' : 'Scanner un document'}
          </motion.button>

          <motion.button
            onClick={() => navigate('/fiches')}
            whileHover={prefersReduced ? {} : { scale: 1.02 }}
            whileTap={prefersReduced ? {} : { scale: 0.97 }}
            className="flex items-center justify-center gap-2 py-4 px-6 rounded-2xl font-semibold text-[#1e3a8a] border-2 border-[#1e3a8a]/25 bg-white hover:bg-blue-50 hover:border-[#1e3a8a]/50 transition-colors text-sm sm:text-base"
          >
            <ClipboardList size={18} />
            Fiche de contrôle
          </motion.button>
        </div>

        {/* ── Stats strip ── */}
        <motion.div
          className="grid grid-cols-3 gap-2 mb-5"
          variants={prefersReduced ? {} : stagger}
          initial="hidden"
          animate="show"
        >
          {stats.map(({ icon: Icon, value, label, color, bg }) => (
            <motion.div
              key={label}
              variants={prefersReduced ? {} : cardIn}
              className="bg-white rounded-2xl px-2 py-4 text-center border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-default"
            >
              {clientsLoading ? (
                <div className="flex flex-col items-center gap-2">
                  <Sk className="w-7 h-7 !rounded-lg mx-auto" />
                  <Sk className="w-10 h-6 mx-auto" />
                  <Sk className="w-14 h-3 mx-auto" />
                </div>
              ) : (
                <>
                  <div className={`${bg} w-7 h-7 rounded-lg flex items-center justify-center mx-auto mb-2`}>
                    <Icon size={15} className={color} />
                  </div>
                  <p className={`text-2xl font-bold tabular-nums ${color}`}>{value}</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-tight">{label}</p>
                </>
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* ── Onboarding (no scans yet, not dismissed) ── */}
        {!welcomeDismissed && lastClients.length === 0 && hotelInfo !== null && !clientsLoading && (
          <motion.div
            variants={prefersReduced ? {} : cardIn}
            initial="hidden"
            animate="show"
            className="bg-white border border-blue-100 rounded-2xl shadow-sm p-5 mb-5"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#1e3a8a]">Bienvenue sur Check-in Express !</h2>
                <p className="text-xs text-slate-500 mt-0.5">3 étapes pour votre premier check-in en 30 secondes</p>
              </div>
              <button onClick={dismissWelcome}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors flex-shrink-0"
                aria-label="Fermer">
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
              {[
                { step: '1', Icon: ScanLine,  title: 'Scannez le document',  desc: "Photographiez la pièce d'identité avec la caméra arrière" },
                { step: '2', Icon: Pencil,    title: 'Vérifiez les données',  desc: "L'OCR remplit automatiquement — corrigez si besoin" },
                { step: '3', Icon: FileText,  title: 'Signez & générez',      desc: 'Signature sur écran, fiche PDF créée instantanément' },
              ].map(({ step, Icon, title, desc }) => (
                <div key={step} className="flex gap-3 bg-slate-50 rounded-xl p-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#1e3a8a] text-white text-xs font-bold flex items-center justify-center">
                    {step}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Icon size={13} className="text-[#1e3a8a] flex-shrink-0" />
                      <p className="font-semibold text-slate-800 text-xs">{title}</p>
                    </div>
                    <p className="text-xs text-slate-500 leading-snug">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Besoin d'aide ?{' '}
                <a href="mailto:perceptasn@gmail.com" className="text-[#1e3a8a] hover:underline">
                  perceptasn@gmail.com
                </a>
              </p>
              <button onClick={() => { dismissWelcome(); navigate('/scanner') }}
                className="flex items-center gap-2 w-full sm:w-auto bg-[#1e3a8a] text-white text-sm font-bold px-5 py-2.5 rounded-xl hover:bg-[#162f6b] transition-colors">
                <Camera size={15} />
                Faire mon premier scan
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Recent clients ── */}
        <motion.section
          variants={prefersReduced ? {} : cardIn}
          initial="hidden"
          animate="show"
          className="rounded-2xl border border-[#e2e8f0] bg-white shadow-sm overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Clock size={16} className="text-[#1e3a8a]" />
            <h2 className="font-bold text-[#1e3a8a] text-sm">Derniers clients scannés</h2>
          </div>

          {clientsLoading ? (
            <div className="p-5 space-y-3">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1 space-y-2">
                    <Sk className="h-4 w-3/4" />
                    <Sk className="h-3 w-1/2" />
                  </div>
                  <Sk className="h-6 w-16 rounded-full flex-shrink-0" />
                </div>
              ))}
            </div>
          ) : lastClients.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-3">
                <Building2 size={24} className="text-[#1e3a8a]" />
              </div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-1">Aucun check-in pour l'instant</h3>
              <p className="text-xs text-slate-500 mb-5">
                Votre historique apparaîtra ici après votre premier scan
              </p>
              <button onClick={() => navigate('/scanner')}
                className="flex items-center gap-2 mx-auto bg-gradient-to-br from-[#1e3a8a] to-[#4a90d9] text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md hover:shadow-lg transition-shadow">
                <Camera size={15} />
                Démarrer mon premier scan
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lastClients.map((client, index) => {
                const d = new Date(client.scanDate)
                const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
                const timeStr = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

                return (
                  <motion.div
                    key={client.id}
                    initial={prefersReduced ? {} : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04, duration: 0.28, ease: 'easeOut' }}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#1e293b] text-sm truncate">
                        {client.surname} {client.givenNames}
                      </p>
                      <p className="text-xs text-[#94a3b8] mt-0.5">
                        {dateStr} {timeStr} · Chambre {client.roomNumber || '—'}
                      </p>
                    </div>
                    <span className={`flex items-center gap-1 text-xs font-semibold rounded-full px-2.5 py-1 flex-shrink-0 whitespace-nowrap ${
                      client.printed
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {client.printed ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                      {client.printed ? 'Imprimé' : 'En attente'}
                    </span>
                  </motion.div>
                )
              })}
            </div>
          )}
        </motion.section>

        {/* ── Footer — légal uniquement ── */}
        <footer className="mt-6 pb-2">
          <div className="flex flex-wrap justify-center items-center gap-x-1 gap-y-1">
            {[
              { label: 'Aide',             path: '/aide',             Icon: HelpCircle    },
              { label: 'Support',          path: '/support',          Icon: MessageCircle },
              { label: 'CGU',              path: '/cgu',              Icon: null          },
              { label: 'Confidentialité',  path: '/confidentialite',  Icon: null          },
              { label: 'Mentions légales', path: '/mentions-legales', Icon: null          },
            ].map(({ label, path, Icon }, i, arr) => (
              <span key={path} className="flex items-center">
                <button onClick={() => navigate(path)}
                  className="flex items-center gap-1 text-slate-400 hover:text-slate-600 hover:underline text-xs px-1 py-0.5 transition-colors">
                  {Icon && <Icon size={11} />}
                  {label}
                </button>
                {i < arr.length - 1 && <span className="text-slate-300 select-none ml-1 text-xs">·</span>}
              </span>
            ))}
          </div>
          <p className="text-center text-xs text-slate-400 mt-2">© 2026 Percepta SUARL · Tous droits réservés</p>
        </footer>
      </main>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion, type Variants } from 'framer-motion'
import {
  Camera, ClipboardList, Calendar, Users, BarChart3,
  Settings, RefreshCw, Wifi, WifiOff, LogOut,
  HelpCircle, BarChart2, MessageCircle, Building2,
  ScanLine, Pencil, FileText, X, CheckCircle2, Clock,
  Mail, Shield,
} from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { initDB, type Client } from '../lib/db'
import LogoutConfirmModal from '../components/LogoutConfirmModal'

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

  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<{ status: string; trial_end: string | null; subscription_id: string | null } | null>(null)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [lastClients, setLastClients] = useState<Client[]>([])
  const [scansToday, setScansToday] = useState(0)
  const [scansThisMonth, setScansThisMonth] = useState(0)
  const [clientsPresents, setClientsPresents] = useState(0)
  const [hotelInfo, setHotelInfo] = useState<any>(null)
  const [daysLeft, setDaysLeft] = useState(0)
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

      const isAdmin = data.session.user?.user_metadata?.is_admin === true
      if (isAdmin) { navigate('/admin', { replace: true }); return }

      setSession(data.session)
      initDB(data.session.user.id)

      const { data: hotelData, error } = await supabase
        .from('hotels')
        .select('subscription_status, trial_end, hotel_name, phone')
        .eq('user_id', data.session.user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Erreur récupération hôtel:', error)
        setNeedsOnboarding(true)
        return
      }

      if (hotelData) {
        setProfile({ status: hotelData.subscription_status, trial_end: hotelData.trial_end, subscription_id: null })
        setHotelInfo(hotelData)
        if (!hotelData.hotel_name) setNeedsOnboarding(true)
      } else {
        setNeedsOnboarding(true)
      }
    }
    void loadSession()
  }, [onRequireLogin, navigate])

  // ── Clients ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    const loadClients = async () => {
      if (!session) { setClientsLoading(false); return }
      try {
        const { data: hotelData } = await supabase
          .from('hotels').select('id').eq('user_id', session.user.id).single()
        if (!hotelData?.id) return

        const { data: supabaseClients } = await supabase
          .from('clients').select('*').eq('hotel_id', hotelData.id)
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
            .eq('hotel_id', hotelData.id).gte('created_at', startOfToday.toISOString()),
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelData.id).gte('created_at', startOfMonth.toISOString()),
          supabase.from('clients').select('*', { count: 'exact', head: true })
            .eq('hotel_id', hotelData.id).eq('checkout_status', 'present'),
        ])
        setScansToday(todayC ?? 0)
        setScansThisMonth(monthC ?? 0)
        setClientsPresents(presentsC ?? 0)
      } finally {
        setClientsLoading(false)
      }
    }
    void loadClients()
  }, [session, refreshKey])

  // ── Misc ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  useEffect(() => {
    const update = () => {
      const trialEnd = profile?.trial_end ? new Date(profile.trial_end) : null
      setDaysLeft(trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / 86400000)) : 0)
    }
    update()
    const id = setInterval(update, 3600000)
    return () => clearInterval(id)
  }, [profile])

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
  const isAdmin = session?.user?.user_metadata?.is_admin === true

  const trialBanner = useMemo(() => {
    if (profile?.status !== 'trial' || daysLeft <= 0) return null
    if (daysLeft >= 3) return { text: `${daysLeft} jours d'essai restants`, cls: 'bg-blue-50 border-blue-200 text-blue-700', pulse: false }
    if (daysLeft === 2) return { text: 'Votre essai se termine bientôt !', cls: 'bg-yellow-50 border-yellow-200 text-yellow-700', pulse: false }
    return { text: "Dernier jour d'essai !", cls: 'bg-red-50 border-red-200 text-red-700', pulse: true }
  }, [profile, daysLeft])

  // ── Animated counters ─────────────────────────────────────────────────────────
  const countToday    = useCountUp(scansToday,      600, !clientsLoading)
  const countPresents = useCountUp(clientsPresents, 600, !clientsLoading)
  const countMonth    = useCountUp(scansThisMonth,  600, !clientsLoading)

  const stats = [
    { icon: Calendar, value: countToday,    label: "Aujourd'hui",  color: 'text-[#1e3a8a]',  bg: 'bg-blue-50' },
    { icon: Users,    value: countPresents, label: 'Présents',      color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { icon: BarChart3,value: countMonth,    label: 'Ce mois',       color: 'text-[#1e3a8a]',  bg: 'bg-blue-50' },
  ]

  // ── Guards ────────────────────────────────────────────────────────────────────
  if (profile?.status === 'expired') { navigate('/subscribe', { replace: true }); return null }

  if (profile?.status === 'suspended') {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-4">
        {showLogout && <LogoutConfirmModal onConfirm={handleSignOut} onCancel={() => setShowLogout(false)} />}
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <Shield size={28} className="text-red-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-3">Votre compte a été suspendu</h1>
          <p className="text-gray-600 mb-6 leading-relaxed text-sm">
            Contactez-nous pour réactiver votre accès.
          </p>
          <a href="mailto:contact@percepta.io"
            className="flex items-center justify-center gap-2 w-full bg-[#1e3a8a] text-white py-3 px-6 rounded-xl font-semibold hover:bg-[#162f6b] transition-colors mb-3">
            <Mail size={16} /> contact@percepta.io
          </a>
          <button onClick={() => setShowLogout(true)}
            className="w-full border border-gray-200 text-gray-600 py-3 px-6 rounded-xl font-medium hover:bg-gray-50 transition-colors text-sm">
            Déconnexion
          </button>
        </div>
      </div>
    )
  }

  if (profile?.status === 'trial' && (!profile.trial_end || new Date(profile.trial_end) <= new Date())) {
    navigate('/subscribe', { replace: true }); return null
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
            try {
              const { data: existing, error: chk } = await supabase.from('hotels').select('phone').eq('phone', phone).single()
              if (chk && chk.code !== 'PGRST116') { alert('Erreur lors de la vérification du téléphone'); return }
              if (existing) { alert('Ce numéro de téléphone est déjà associé à un compte.'); return }
              const nowDate = new Date()
              const trialEnd = new Date(nowDate.getTime() + 7 * 24 * 60 * 60 * 1000)
              const { error: insertError } = await supabase.from('hotels').insert({
                user_id: session.user.id, hotel_name: hotelNameVal, phone,
                subscription_status: 'trial', trial_start: nowDate.toISOString(), trial_end: trialEnd.toISOString(),
              })
              if (insertError?.code === '23505') {
                const { error: upd } = await supabase.from('hotels').update({ hotel_name: hotelNameVal, phone }).eq('user_id', session.user.id)
                if (upd) { alert('Erreur: ' + upd.message); return }
              } else if (insertError) { alert('Erreur: ' + insertError.message); return }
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

      {/* ── Compact sticky header ── */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-2.5 bg-white shadow-sm">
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

      {/* ── Content ── */}
      <main className="max-w-2xl mx-auto px-4 md:px-6 pb-10 pt-4">

        {/* Compact hero banner */}
        <div className="relative rounded-2xl overflow-hidden mb-4" style={{ height: 80 }}>
          <img src="/hotel-bg.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.08), rgba(0,0,0,0.62))' }} />
          <div className="absolute inset-0 flex items-center justify-center px-4">
            <h1 className="text-white font-bold text-base sm:text-lg truncate max-w-full"
              style={{ textShadow: '0 1px 8px rgba(0,0,0,0.7)' }}>
              {hotelName}
            </h1>
          </div>
        </div>

        {/* Trial banner */}
        {trialBanner && (
          <motion.div
            className={`border rounded-xl px-4 py-2.5 text-center text-sm font-medium mb-4 ${trialBanner.cls}`}
            animate={trialBanner.pulse ? { opacity: [1, 0.7, 1] } : {}}
            transition={trialBanner.pulse ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' } : {}}
          >
            {trialBanner.text}
          </motion.div>
        )}

        {/* ── Action buttons ── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <motion.button
            onClick={() => navigate('/scanner')}
            whileHover={prefersReduced ? {} : { scale: 1.02 }}
            whileTap={prefersReduced ? {} : { scale: 0.97 }}
            className="flex-1 flex items-center justify-center gap-2.5 py-4 rounded-2xl text-white font-bold text-base sm:text-lg shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)', boxShadow: '0 6px 20px rgba(30,58,138,0.28)' }}
          >
            <Camera size={22} strokeWidth={2.5} />
            Scanner un document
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
        {!welcomeDismissed && lastClients.length === 0 && profile !== null && !clientsLoading && (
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
                <a href="mailto:contact@percepta.io" className="text-[#1e3a8a] hover:underline">
                  contact@percepta.io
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

        {/* ── Footer nav ── */}
        <footer className="mt-6 pb-2">
          <div className="flex flex-wrap justify-center items-center gap-x-1 gap-y-1">
            {[
              { label: 'Fiches de contrôle', path: '/fiches',     Icon: ClipboardList },
              { label: 'Historique',          path: '/historique', Icon: Clock         },
              { label: 'Statistiques',        path: '/stats',      Icon: BarChart2     },
              { label: 'Aide',                path: '/aide',       Icon: HelpCircle    },
              { label: 'Support',             path: '/support',    Icon: MessageCircle },
              { label: 'CGU',                 path: '/cgu',        Icon: null          },
              { label: 'Confidentialité',     path: '/confidentialite', Icon: null     },
              { label: 'Mentions légales',    path: '/mentions-legales', Icon: null    },
            ].map(({ label, path, Icon }, i, arr) => (
              <span key={path} className="flex items-center">
                <button onClick={() => navigate(path)}
                  className="flex items-center gap-1 text-[#1e3a8a] hover:text-[#162f6b] hover:underline text-xs px-1 py-0.5 transition-colors">
                  {Icon && <Icon size={11} />}
                  {label}
                </button>
                {i < arr.length - 1 && <span className="text-slate-300 select-none ml-1 text-xs">·</span>}
              </span>
            ))}
          </div>
          <p className="text-center text-xs text-slate-400 mt-3">© 2026 Percepta SUARL · Tous droits réservés</p>
        </footer>
      </main>
    </div>
  )
}

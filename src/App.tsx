import { Component, Suspense, lazy, useEffect, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { authRedirect, supabase } from './lib/supabase'
import { HotelContext, useHotel, type HotelContextValue } from './contexts/HotelContext'
import type { OCRData } from './types/ocr'
import Login from './pages/Login'
const Register = lazy(() => import('./pages/Register'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Subscribe = lazy(() => import('./pages/Subscribe'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Scan = lazy(() => import('./pages/Scan'))
const Confirm = lazy(() => import('./pages/Confirm'))
const ConfirmEmail = lazy(() => import('./pages/ConfirmEmail'))
const SetupHotel = lazy(() => import('./pages/SetupHotel'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminAnalytics = lazy(() => import('./pages/AdminAnalytics'))
const AdminParametres = lazy(() => import('./pages/AdminParametres'))
const AdminUsers = lazy(() => import('./pages/AdminUsers'))
const AdminPaiements = lazy(() => import('./pages/AdminPaiements'))
const Historique = lazy(() => import('./pages/Historique'))
const FichesControle = lazy(() => import('./pages/FichesControle'))
const Parametres = lazy(() => import('./pages/Parametres'))
const Support = lazy(() => import('./pages/Support'))
const Aide = lazy(() => import('./pages/Aide'))
const Stats = lazy(() => import('./pages/Stats'))
const CGU = lazy(() => import('./pages/CGU'))
const Confidentialite = lazy(() => import('./pages/Confidentialite'))
const MentionsLegales = lazy(() => import('./pages/MentionsLegales'))
import LandingPage from './pages/LandingPage'
import Layout from './components/Layout'
import { isAdminUser } from './utils/isAdmin'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw } from 'lucide-react'
import { LoadingState, Spinner } from './components/ui'

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', alignItems: 'center',
          justifyContent: 'center', background: 'rgb(var(--color-canvas))', padding: '24px',
        }}>
          <div style={{
            maxWidth: '480px', width: '100%', background: '#fff',
            borderRadius: '16px', padding: '40px', textAlign: 'center',
            boxShadow: '0 4px 24px rgb(var(--color-ink) / 0.10)',
            border: '1px solid rgb(var(--color-line))',
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h2 style={{ color: 'rgb(var(--color-ink))', fontWeight: 800, marginBottom: '12px' }}>
              Une erreur est survenue
            </h2>
            <p style={{ color: 'rgb(var(--color-muted))', marginBottom: '24px', lineHeight: 1.6 }}>
              L'application a rencontré un problème inattendu. Rechargez la page pour continuer.
            </p>
            {this.state.message && (
              <p style={{
                color: 'rgb(var(--color-muted))', fontSize: '12px', fontFamily: 'monospace',
                background: 'rgb(var(--color-canvas))', borderRadius: '8px', padding: '8px 12px',
                marginBottom: '24px', wordBreak: 'break-word',
              }}>
                {this.state.message}
              </p>
            )}
            <button
              onClick={() => window.location.reload()}
              style={{
                background: 'rgb(var(--color-primary))', color: '#fff', border: 'none',
                borderRadius: '12px', padding: '12px 28px',
                fontWeight: 700, fontSize: '15px', cursor: 'pointer',
              }}
            >
              Recharger la page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const OCR_SESSION_KEY = 'pending_ocr_data'

// Écran de chargement des gardes de route (design system)
function RouteLoadingSpinner({ label = 'Chargement de votre espace…' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div role="status" className="flex flex-col items-center gap-4 rounded-modal border border-line bg-surface px-12 py-10 text-center shadow-md">
        <span className="flex h-12 w-12 items-center justify-center rounded-control bg-brand-gradient font-display text-xl font-extrabold text-white shadow-primary" aria-hidden>C</span>
        <div>
          <p className="font-display text-h4 text-ink">Check-in Express</p>
          <p className="text-caption text-muted">by Percepta</p>
        </div>
        <Spinner size={28} className="text-primary" />
        <span className="sr-only">{label}</span>
      </div>
    </div>
  )
}

// Bouton retour des pages /admin/* (hors cadre d'application)
function AdminBackButton() {
  const navigate = useNavigate()
  return (
    <div style={{
      background: 'white',
      borderBottom: '1px solid rgb(var(--color-line))',
      padding: '2px 16px',
    }}>
      <button
        onClick={() => navigate(-1)}
        style={{
          background: 'none',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '14px',
          fontWeight: '600',
          color: 'rgb(var(--color-ink))',
          cursor: 'pointer',
          minHeight: '44px', // cible tactile
          padding: '0 8px',
          marginLeft: '-8px',
        }}
      >
        ← Retour
      </button>
    </div>
  )
}

// ── SetupHotel guard ──────────────────────────────────────────────────────────
// Defined at module level so React never remounts it on parent re-renders.

function SetupHotelRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<any>(null)
  const [hasHotel, setHasHotel] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAuthAndHotel = async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !sessionData.session) {
          window.location.href = '/login'
          return
        }

        setSession(sessionData.session)

        if (!sessionData.session.user.email_confirmed_at) {
          window.location.href = '/confirm-email-pending'
          return
        }

        // Tout utilisateur authentifié sans hôtel peut créer son établissement.
        const userId = sessionData.session.user.id
        const { data: hotel } = await supabase
          .from('hotels')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle()

        // Un employé déjà rattaché à un hôtel n'a pas à en créer un.
        const { data: empRow } = hotel ? { data: null } : await supabase
          .from('hotel_employees')
          .select('hotel_id')
          .eq('user_id', userId)
          .eq('status', 'active')
          .maybeSingle()

        if (hotel || empRow) {
          window.location.href = '/dashboard'
        } else {
          setHasHotel(false)
        }
      } catch (error) {
        console.error('SetupHotelRoute error:', error)
        window.location.href = '/login'
      } finally {
        setLoading(false)
      }
    }

    checkAuthAndHotel()
  }, [])

  if (loading) return <RouteLoadingSpinner label="Vérification…" />

  if (!session?.user || hasHotel === null) return null
  return <>{children}</>
}

// ── Admin guard ───────────────────────────────────────────────────────────────
// Empêche l'affichage de l'interface /admin/* aux non-admins. Les données restent
// protégées côté serveur (edge function admin-api + RLS is_admin_user()).

function AdminRoute({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'loading' | 'allowed' | 'login' | 'denied'>('loading')

  useEffect(() => {
    let cancelled = false
    supabase.auth.getSession()
      .then(({ data }) => {
        if (cancelled) return
        if (!data.session) setState('login')
        else setState(isAdminUser(data.session.user) ? 'allowed' : 'denied')
      })
      .catch(() => { if (!cancelled) setState('login') })
    return () => { cancelled = true }
  }, [])

  if (state === 'loading') return <RouteLoadingSpinner />
  if (state === 'login') return <Navigate to="/login" replace />
  if (state === 'denied') return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

// ── Main protected-route guard ────────────────────────────────────────────────
// Defined at module level to keep a stable component identity across re-renders.
// Calling setHotelCtx (parent state) inside a component defined *inside* the
// parent would cause that parent to re-render, produce a new component reference,
// and trigger an infinite unmount/remount loop. This fixes that.

function ProtectedRouteWrapper({
  children,
  setHotelCtx,
}: {
  children: React.ReactNode
  setHotelCtx: (ctx: HotelContextValue) => void
}) {
  const [isLoading, setIsLoading] = useState(true)
  const [redirect, setRedirect] = useState<string | null>(null)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !sessionData.session) {
          setRedirect('/login')
          setIsLoading(false)
          return
        }

        const user = sessionData.session.user
        const isAdmin = isAdminUser(user)

        if (isAdmin) {
          setRedirect('/admin')
          setIsLoading(false)
          return
        }

        if (!user.email_confirmed_at) {
          setRedirect('/confirm-email-pending')
          setIsLoading(false)
          return
        }


        // ── 1. Try owner path ────────────────────────────────────────────────
        const { data: hotel } = await supabase
          .from('hotels')
          .select('id, hotel_name')
          .eq('user_id', user.id)
          .single()


        if (hotel) {
          setHotelCtx({ hotelId: hotel.id, hotelName: hotel.hotel_name, isEmployee: false })
          void logLogin(user.id, hotel.id)
          setIsLoading(false)
          return
        }

        // ── 2. Try employee path (already linked) ────────────────────────────
        const { data: empRow } = await supabase
          .from('hotel_employees')
          .select('hotel_id, status, hotels(id, hotel_name)')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .maybeSingle()

        if (empRow?.hotel_id) {
          const empHotel = empRow.hotels as any
          setHotelCtx({
            hotelId: empRow.hotel_id,
            hotelName: empHotel?.hotel_name ?? null,
            isEmployee: true,
          })
          setIsLoading(false)
          return
        }

        // ── 3. Try pending employee (first login after invite) ───────────────
        const { data: pendingRow } = await supabase
          .from('hotel_employees')
          .select('hotel_id, hotels(id, hotel_name)')
          // Une invitation en attente n'a pas encore de user_id (rempli par
          // link_employee_account) : on la retrouve par l'email du compte.
          .eq('email', (user.email ?? '').toLowerCase())
          .is('user_id', null)
          .eq('status', 'pending')
          .maybeSingle()

        if (pendingRow?.hotel_id) {
          await supabase.rpc('link_employee_account')

          const pendingHotel = pendingRow.hotels as any
          setHotelCtx({
            hotelId: pendingRow.hotel_id,
            hotelName: pendingHotel?.hotel_name ?? null,
            isEmployee: true,
          })
          setIsLoading(false)
          return
        }

        // ── 4. Aucun hôtel rattaché → création de l'établissement ──────────────
        setRedirect('/setup-hotel')

      } catch (error) {
        console.error('Session error:', error)
        setRedirect('/login')
      }

      setIsLoading(false)
    }

    checkAuth()
  }, [setHotelCtx])

  if (isLoading) return <RouteLoadingSpinner />
  if (redirect) return <Navigate to={redirect} replace />
  return <>{children}</>
}

// ── Cadre des routes protégées ───────────────────────────────────────────────
// Pages interdites aux employés (redirigés vers le tableau de bord).
const EMPLOYEE_RESTRICTED = new Set(['/parametres'])

function ProtectedShell({ setHotelCtx }: { setHotelCtx: (ctx: HotelContextValue) => void }) {
  return (
    <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
      <Layout>
        <EmployeeGuard />
      </Layout>
    </ProtectedRouteWrapper>
  )
}

function EmployeeGuard() {
  const { pathname } = useLocation()
  const { isEmployee } = useHotel()
  if (isEmployee && EMPLOYEE_RESTRICTED.has(pathname)) return <Navigate to="/dashboard" replace />
  // Pages chargées à la demande : la barre latérale / les onglets restent affichés pendant le chargement
  return (
    <Suspense fallback={<LoadingState className="min-h-[60vh]" />}>
      <Outlet />
    </Suspense>
  )
}

// Chemins rendus dans le cadre d'application : pas de fondu global entre eux
// (le Layout anime seulement la zone de contenu).
const SHELL_PATHS = new Set([
  '/dashboard', '/scan', '/confirm', '/historique', '/fiches',
  '/parametres', '/support', '/aide', '/stats',
])

function detectDevice(): string {
  return /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
}

function detectBrowser(): string {
  const ua = navigator.userAgent
  if (/Edge|Edg/i.test(ua)) return 'Edge'
  if (/Chrome/i.test(ua)) return 'Chrome'
  if (/Firefox/i.test(ua)) return 'Firefox'
  if (/Safari/i.test(ua)) return 'Safari'
  return 'Autre'
}

const LOGIN_LOG_KEY = '_login_logged_at'
const LOGIN_LOG_THRESHOLD_MS = 60 * 60 * 1000 // 1 heure

async function logLogin(userId: string, hotelId: string) {
  // Guard: ne loggue pas si une session a déjà été enregistrée il y a moins d'1h
  // localStorage persist sur PWA mobile contrairement à sessionStorage
  const lastLogged = localStorage.getItem(LOGIN_LOG_KEY)
  if (lastLogged && Date.now() - Number(lastLogged) < LOGIN_LOG_THRESHOLD_MS) return
  localStorage.setItem(LOGIN_LOG_KEY, String(Date.now()))

  const now = new Date().toISOString()
  const [updateRes, insertRes] = await Promise.all([
    supabase.from('hotels').update({ last_login: now }).eq('id', hotelId),
    supabase.from('login_logs').insert({
      hotel_id: hotelId,
      user_id: userId,
      device: detectDevice(),
      browser: detectBrowser(),
    }),
  ])

  if (updateRes.error) console.error('[LoginLog] hotels.last_login update error:', updateRes.error)
  if (insertRes.error) console.error('[LoginLog] login_logs insert error:', insertRes.error)
}

function AppContent() {
  const location = useLocation()
  const [ocrData, setOCRData] = useState<OCRData | null>(() => {
    try {
      const stored = sessionStorage.getItem(OCR_SESSION_KEY)
      return stored ? (JSON.parse(stored) as OCRData) : null
    } catch {
      return null
    }
  })

  const [hotelCtx, setHotelCtx] = useState<HotelContextValue>({
    hotelId: null,
    hotelName: null,
    isEmployee: false,
  })

  // Lien de réinitialisation arrivé ailleurs que sur /reset-password (ex. URL du site
  // par défaut de Supabase) : on y renvoie avant toute autre redirection.
  // La page marque le lien comme traité (authRedirect.handled) une fois ouverte.
  // Le fragment #access_token… est conservé : Supabase peut ne pas l'avoir encore lu.
  if (authRedirect.isRecovery && !authRedirect.handled && location.pathname !== '/reset-password') {
    return <Navigate to={{ pathname: '/reset-password', search: location.search, hash: location.hash }} replace />
  }


  return (
    <HotelContext.Provider value={hotelCtx}>
      <AnimatePresence mode="wait">
        <motion.div
          key={SHELL_PATHS.has(location.pathname) ? 'app-shell' : location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ minHeight: '100vh' }}
        >
      {/* location figée : pendant le fondu de sortie, la page sortante reste l'ancienne
          (sinon la nouvelle route se monte deux fois et relance ses requêtes) */}
      <Suspense fallback={<RouteLoadingSpinner />}>
      <Routes location={location}>
        {/* ── Public routes ──────────────────────────────────────────────────── */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/subscribe" element={<Subscribe />} />
        <Route path="/pricing" element={<Subscribe />} />
        <Route path="/confirm-email" element={<ConfirmEmail />} />
        <Route path="/confirm-email-pending" element={<ConfirmEmail />} />
        <Route path="/cgu" element={<CGU />} />
        <Route path="/confidentialite" element={<Confidentialite />} />
        <Route path="/mentions-legales" element={<MentionsLegales />} />
        <Route path="/" element={<LandingPage />} />

        {/* ── Setup hotel (tout compte sans établissement) ────────────────────── */}
        <Route path="/setup-hotel" element={
          <SetupHotelRoute>
            <SetupHotel />
          </SetupHotelRoute>
        } />

        {/* ── Admin routes ────────────────────────────────────────────────────── */}
        <Route path="/admin" element={<AdminRoute><AdminBackButton /><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/analytics" element={<AdminRoute><AdminBackButton /><AdminAnalytics /></AdminRoute>} />
        <Route path="/admin/parametres" element={<AdminRoute><AdminBackButton /><AdminParametres /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminBackButton /><AdminUsers /></AdminRoute>} />
        <Route path="/admin/paiements" element={<AdminRoute><AdminBackButton /><AdminPaiements /></AdminRoute>} />

        {/* ── Routes protégées (propriétaires + employés) ─────────────────────────
             Une seule route parente : la session est vérifiée une fois et le cadre
             d'application (barre latérale / onglets mobiles) reste monté d'une page
             à l'autre. */}
        <Route element={<ProtectedShell setHotelCtx={setHotelCtx} />}>
          <Route path="/dashboard" element={
            <Dashboard onRequireLogin={() => window.location.href = '/login'} />
          } />
          <Route path="/scan" element={
            <Scan
              onBack={() => window.location.href = '/dashboard'}
              onCapture={(data) => {
                try { sessionStorage.setItem(OCR_SESSION_KEY, JSON.stringify(data)) } catch { /* quota */ }
                setOCRData(data)
                window.location.href = '/confirm'
              }}
            />
          } />
          <Route path="/confirm" element={
            <Confirm
              data={ocrData}
              onRestart={() => {
                sessionStorage.removeItem(OCR_SESSION_KEY)
                setOCRData(null)
                window.location.href = '/scan'
              }}
              onConfirm={() => {
                sessionStorage.removeItem(OCR_SESSION_KEY)
                window.location.href = '/dashboard'
              }}
            />
          } />
          <Route path="/historique" element={<Historique />} />
          <Route path="/fiches" element={<FichesControle />} />
          {/* Paramètres : réservé au propriétaire (voir EMPLOYEE_RESTRICTED) */}
          <Route path="/parametres" element={<Parametres />} />
          <Route path="/support" element={<Support />} />
          <Route path="/aide" element={<Aide />} />
          <Route path="/stats" element={<Stats />} />
        </Route>

        {/* Ancienne URL du scanner : redirection pour les favoris existants */}
        <Route path="/scanner" element={<Navigate to="/scan" replace />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
        </motion.div>
      </AnimatePresence>
    </HotelContext.Provider>
  )
}

export default function App() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()
  return (
    <ErrorBoundary>
      <BrowserRouter>
        {needRefresh && (
          <div
            role="status"
            className="fixed left-1/2 z-[95] flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-control bg-primary py-2.5 pl-4 pr-2.5 text-body-sm font-semibold text-white shadow-lg bottom-[calc(6rem+env(safe-area-inset-bottom))] lg:bottom-4"
          >
            <RefreshCw size={16} aria-hidden />
            Mise à jour disponible
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="h-9 rounded-lg bg-white px-3.5 text-caption font-bold text-ink transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Mettre à jour
            </button>
          </div>
        )}
        <div style={{ minHeight: '100vh' }}>
          <AppContent />
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .page-transition {
            animation: fadeIn 0.3s ease-in-out;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

import { Component, useEffect, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { supabase } from './lib/supabase'
import { HotelContext, type HotelContextValue } from './contexts/HotelContext'
import type { OCRData } from './types/ocr'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Scan from './pages/Scan'
import Confirm from './pages/Confirm'
import ConfirmEmail from './pages/ConfirmEmail'
import SetupHotel from './pages/SetupHotel'
import AdminDashboard from './pages/AdminDashboard'
import AdminAnalytics from './pages/AdminAnalytics'
import AdminParametres from './pages/AdminParametres'
import AdminUsers from './pages/AdminUsers'
import AdminPaiements from './pages/AdminPaiements'
import Historique from './pages/Historique'
import FichesControle from './pages/FichesControle'
import Parametres from './pages/Parametres'
import Support from './pages/Support'
import Aide from './pages/Aide'
import Stats from './pages/Stats'
import CGU from './pages/CGU'
import Confidentialite from './pages/Confidentialite'
import MentionsLegales from './pages/MentionsLegales'
import LandingPage from './pages/LandingPage'
import Register from './pages/Register'
import Subscribe from './pages/Subscribe'
import Layout from './components/Layout'
import { useRegisterSW } from 'virtual:pwa-register/react'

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
          justifyContent: 'center', background: '#f8fafc', padding: '24px',
        }}>
          <div style={{
            maxWidth: '480px', width: '100%', background: '#fff',
            borderRadius: '16px', padding: '40px', textAlign: 'center',
            boxShadow: '0 4px 24px rgba(30,58,138,0.10)',
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h2 style={{ color: '#1e3a8a', fontWeight: 800, marginBottom: '12px' }}>
              Une erreur est survenue
            </h2>
            <p style={{ color: '#64748b', marginBottom: '24px', lineHeight: 1.6 }}>
              L'application a rencontré un problème inattendu. Rechargez la page pour continuer.
            </p>
            {this.state.message && (
              <p style={{
                color: '#94a3b8', fontSize: '12px', fontFamily: 'monospace',
                background: '#f1f5f9', borderRadius: '8px', padding: '8px 12px',
                marginBottom: '24px', wordBreak: 'break-word',
              }}>
                {this.state.message}
              </p>
            )}
            <button
              onClick={() => window.location.reload()}
              style={{
                background: '#1e3a8a', color: '#fff', border: 'none',
                borderRadius: '10px', padding: '12px 28px',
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

// Loading spinner shared by route guards
function RouteLoadingSpinner() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#e8f4fd",
      backgroundImage: "url('/hotel-bg.png')",
      backgroundSize: "cover",
      backgroundPosition: "center",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <div style={{
        background: "rgba(255,255,255,0.95)",
        borderRadius: "20px",
        padding: "48px",
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(30,58,138,0.15)"
      }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>🏨</div>
        <h2 style={{ color: "#1e3a8a", fontWeight: "800", margin: "0 0 8px" }}>Check-in Express</h2>
        <p style={{ color: "#64748b", margin: "0 0 24px" }}>by Percepta</p>
        <div style={{
          width: "40px", height: "40px",
          border: "4px solid #bfdbfe",
          borderTop: "4px solid #1e3a8a",
          borderRadius: "50%",
          animation: "spin 1s linear infinite",
          margin: "0 auto"
        }} />
      </div>
    </div>
  )
}

function BackButton() {
  const navigate = useNavigate()
  return (
    <div style={{
      background: 'white',
      borderBottom: '1px solid #e2e8f0',
      padding: '10px 16px',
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
          color: '#1e3a8a',
          cursor: 'pointer',
          padding: '4px 0',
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

        // Seul l'admin peut accéder à /setup-hotel
        const isAdmin = sessionData.session.user?.user_metadata?.is_admin === true
        if (!isAdmin) {
          window.location.href = '/dashboard'
          return
        }

        const { data: hotel } = await supabase
          .from('hotels')
          .select('id')
          .eq('user_id', sessionData.session.user.id)
          .single()

        if (hotel) {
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

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh", background: "#e8f4fd",
        backgroundImage: "url('/hotel-bg.png')",
        backgroundSize: "cover", backgroundPosition: "center",
        display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        <div style={{
          background: "rgba(255,255,255,0.95)", borderRadius: "20px",
          padding: "48px", textAlign: "center",
          boxShadow: "0 20px 60px rgba(30,58,138,0.15)"
        }}>
          <div style={{
            width: "40px", height: "40px",
            border: "4px solid #bfdbfe", borderTop: "4px solid #1e3a8a",
            borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto"
          }} />
          <p style={{ color: "#1e3a8a", marginTop: "16px" }}>Vérification...</p>
        </div>
      </div>
    )
  }

  if (!session?.user || hasHotel === null) return null
  return <>{children}</>
}

// ── Main protected-route guard ────────────────────────────────────────────────
// Defined at module level to keep a stable component identity across re-renders.
// Calling setHotelCtx (parent state) inside a component defined *inside* the
// parent would cause that parent to re-render, produce a new component reference,
// and trigger an infinite unmount/remount loop. This fixes that.

function PendingSetupScreen() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#e8f4fd",
      backgroundImage: "url('/hotel-bg.png')",
      backgroundSize: "cover",
      backgroundPosition: "center",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <div style={{
        background: "rgba(255,255,255,0.97)",
        borderRadius: "20px",
        padding: "48px 40px",
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(30,58,138,0.15)",
        maxWidth: "440px",
        width: "100%",
        margin: "16px"
      }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔐</div>
        <h2 style={{ color: "#1e3a8a", fontWeight: 800, fontSize: "22px", margin: "0 0 12px" }}>
          Votre accès n'est pas encore activé
        </h2>
        <p style={{ color: "#64748b", fontSize: "15px", lineHeight: "1.6", margin: "0 0 24px" }}>
          Votre compte a bien été créé, mais il doit être rattaché à un établissement avant de pouvoir être utilisé.
          Contactez-nous et nous l'activons rapidement.
        </p>
        <a
          href="mailto:perceptasn@gmail.com?subject=Activation%20de%20mon%20compte%20Check-in%20Express"
          style={{
            display: "inline-block",
            background: "linear-gradient(135deg, #1e3a8a, #4a90d9)",
            color: "white",
            borderRadius: "10px",
            padding: "12px 28px",
            fontWeight: 700,
            fontSize: "15px",
            textDecoration: "none"
          }}
        >
          📧 Contacter l'administrateur
        </a>
        <div style={{ marginTop: "20px" }}>
          <button
            onClick={() => { supabase.auth.signOut().then(() => { window.location.href = '/login' }) }}
            style={{
              background: "none",
              border: "none",
              color: "#94a3b8",
              fontSize: "13px",
              cursor: "pointer",
              textDecoration: "underline"
            }}
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  )
}

function ProtectedRouteWrapper({
  children,
  employeeRestricted = false,
  setHotelCtx,
}: {
  children: React.ReactNode
  employeeRestricted?: boolean
  setHotelCtx: (ctx: HotelContextValue) => void
}) {
  const [isLoading, setIsLoading] = useState(true)
  const [redirect, setRedirect] = useState<string | null>(null)
  const [pendingSetup, setPendingSetup] = useState(false)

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
        const isAdmin = user?.user_metadata?.is_admin === true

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

        console.log('[Auth] user.id:', user.id, '| email:', user.email)

        // ── 1. Try owner path ────────────────────────────────────────────────
        const { data: hotel, error: hotelError } = await supabase
          .from('hotels')
          .select('id, hotel_name')
          .eq('user_id', user.id)
          .single()

        console.log('[Auth] owner hotel lookup → id:', hotel?.id ?? null, '| error:', hotelError?.code ?? 'none')

        if (hotel) {
          setHotelCtx({ hotelId: hotel.id, hotelName: hotel.hotel_name, isEmployee: false })
          console.log('[Auth] resolved as OWNER — hotel_id:', hotel.id)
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
          console.log('[Auth] resolved as EMPLOYEE (active) — hotel_id:', empRow.hotel_id)
          if (employeeRestricted) {
            setRedirect('/dashboard')
          }
          setIsLoading(false)
          return
        }

        // ── 3. Try pending employee (first login after invite) ───────────────
        const { data: pendingRow } = await supabase
          .from('hotel_employees')
          .select('hotel_id, hotels(id, hotel_name)')
          .eq('user_id', user.id)   // ← filtre user_id ajouté (était absent)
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
          console.log('[Auth] resolved as EMPLOYEE (pending→active) — hotel_id:', pendingRow.hotel_id)
          if (employeeRestricted) {
            setRedirect('/dashboard')
          }
          setIsLoading(false)
          return
        }

        // ── 4. Nouvel utilisateur sans hôtel : auto-création si hotel_name en metadata ──
        const hotelNameMeta = user.user_metadata?.hotel_name as string | undefined
        if (hotelNameMeta) {
          console.log('[Auth] hotel_name in metadata → auto-creating hotel for', user.id)
          const now = new Date()
          const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
          const { data: newHotel } = await supabase.from('hotels').insert({
            user_id: user.id,
            hotel_name: hotelNameMeta,
            subscription_status: 'trial',
            trial_start: now.toISOString(),
            trial_end: trialEnd.toISOString(),
          }).select('id, hotel_name').single()

          if (newHotel) {
            setHotelCtx({ hotelId: newHotel.id, hotelName: newHotel.hotel_name, isEmployee: false })
            console.log('[Auth] hotel auto-created — hotel_id:', newHotel.id)
            void logLogin(user.id, newHotel.id)
            setIsLoading(false)
            return
          }
        }

        // ── 5. Aucun hôtel, aucune métadonnée → écran d'attente (filet de sécurité) ──
        console.log('[Auth] no hotel found → showing pending setup screen')
        setPendingSetup(true)

      } catch (error) {
        console.error('Session error:', error)
        setRedirect('/login')
      }

      setIsLoading(false)
    }

    checkAuth()
  }, [employeeRestricted, setHotelCtx])

  if (isLoading) return <RouteLoadingSpinner />
  if (pendingSetup) return <PendingSetupScreen />
  if (redirect) return <Navigate to={redirect} replace />
  return <>{children}</>
}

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


  return (
    <HotelContext.Provider value={hotelCtx}>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{ minHeight: '100vh' }}
        >
      <Routes>
        {/* ── Public routes ──────────────────────────────────────────────────── */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/subscribe" element={<Subscribe />} />
        <Route path="/confirm-email" element={<><BackButton /><ConfirmEmail /></>} />
        <Route path="/confirm-email-pending" element={<><BackButton /><ConfirmEmail /></>} />
        <Route path="/cgu" element={<><BackButton /><CGU /></>} />
        <Route path="/confidentialite" element={<><BackButton /><Confidentialite /></>} />
        <Route path="/mentions-legales" element={<><BackButton /><MentionsLegales /></>} />
        <Route path="/" element={<LandingPage />} />

        {/* ── Setup hotel (owner-only, before first hotel) ────────────────────── */}
        <Route path="/setup-hotel" element={
          <>
            <BackButton />
            <SetupHotelRoute>
              <SetupHotel />
            </SetupHotelRoute>
          </>
        } />

        {/* ── Admin routes ────────────────────────────────────────────────────── */}
        <Route path="/admin" element={<><BackButton /><AdminDashboard /></>} />
        <Route path="/admin/analytics" element={<><BackButton /><AdminAnalytics /></>} />
        <Route path="/admin/parametres" element={<><BackButton /><AdminParametres /></>} />
        <Route path="/admin/users" element={<><BackButton /><AdminUsers /></>} />
        <Route path="/admin/paiements" element={<><BackButton /><AdminPaiements /></>} />

        {/* ── Protected routes (owners + employees) ──────────────────────────── */}
        <Route path="/dashboard" element={
          <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
            <Layout currentPage="dashboard">
              <Dashboard
                onRequireLogin={() => window.location.href = '/login'}
              />
            </Layout>
          </ProtectedRouteWrapper>
        } />

        <Route path="/scan" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="scan">
                <Scan
                  onBack={() => window.location.href = '/dashboard'}
                  onCapture={(data) => {
                    try { sessionStorage.setItem(OCR_SESSION_KEY, JSON.stringify(data)) } catch { /* quota */ }
                    setOCRData(data)
                    window.location.href = '/confirm'
                  }}
                />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />
        <Route path="/scanner" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="scan">
                <Scan
                  onBack={() => window.location.href = '/dashboard'}
                  onCapture={(data) => {
                    try { sessionStorage.setItem(OCR_SESSION_KEY, JSON.stringify(data)) } catch { /* quota */ }
                    setOCRData(data)
                    window.location.href = '/confirm'
                  }}
                />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/confirm" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="scan">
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
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/historique" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="historique">
                <Historique />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/fiches" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="fiches">
                <FichesControle />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        {/* Paramètres: employees are redirected back to dashboard */}
        <Route path="/parametres" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper employeeRestricted setHotelCtx={setHotelCtx}>
              <Layout currentPage="parametres">
                <Parametres />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/support" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="support">
                <Support />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/aide" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Layout currentPage="aide">
                <Aide />
              </Layout>
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/stats" element={
          <>
            <BackButton />
            <ProtectedRouteWrapper setHotelCtx={setHotelCtx}>
              <Stats />
            </ProtectedRouteWrapper>
          </>
        } />

        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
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
          <div style={{
            position: 'fixed',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#1e3a8a',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '12px',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            fontSize: '14px',
            fontWeight: '600',
            whiteSpace: 'nowrap',
          }}>
            🔄 Mise à jour disponible
            <button
              onClick={() => updateServiceWorker(true)}
              style={{
                background: 'white',
                color: '#1e3a8a',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 14px',
                fontWeight: '700',
                cursor: 'pointer',
                fontSize: '13px',
              }}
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

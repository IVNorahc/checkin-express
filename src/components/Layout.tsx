import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Home, Camera, Clock, ClipboardList, BarChart3, Settings, MessageCircle, HelpCircle,
  LogOut, Menu, X, ScanLine, Wifi, WifiOff, type LucideIcon,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useHotel } from '../contexts/HotelContext'
import Navigation from './Navigation'
import LogoutConfirmModal from './LogoutConfirmModal'
import { Disc, Ring } from './ui/Decor'
import { motionTokens } from '../design/tokens'

type NavItem = { path: string; label: string; Icon: LucideIcon; ownerOnly?: boolean }

// Mêmes entrées qu'auparavant, regroupées par usage.
const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Activité',
    items: [
      { path: '/dashboard', label: 'Accueil', Icon: Home },
      { path: '/scan', label: 'Scanner', Icon: Camera },
      { path: '/historique', label: 'Historique', Icon: Clock },
      { path: '/fiches', label: 'Fiches de contrôle', Icon: ClipboardList },
      { path: '/stats', label: 'Statistiques', Icon: BarChart3 },
    ],
  },
  {
    title: 'Compte',
    items: [{ path: '/parametres', label: 'Paramètres', Icon: Settings, ownerOnly: true }],
  },
  {
    title: 'Assistance',
    items: [
      { path: '/support', label: 'Support', Icon: MessageCircle },
      { path: '/aide', label: 'Aide', Icon: HelpCircle },
    ],
  },
]

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return online
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-control bg-brand-gradient font-display text-sm font-extrabold text-white shadow-primary">C</span>
      <span className="font-display text-base font-bold text-white">Check-in Express</span>
    </div>
  )
}

/** Menu + bloc établissement, partagé par la barre latérale desktop et le tiroir mobile. */
function SidebarContent({ onNavigate, onLogout, layoutId }: { onNavigate: () => void; onLogout: () => void; layoutId: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { hotelName, isEmployee } = useHotel()
  const online = useOnline()
  const go = (path: string) => { navigate(path); onNavigate() }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Raccourci principal */}
      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={() => go('/scan')}
          className="flex w-full items-center justify-center gap-2 rounded-control bg-white px-3 py-2.5 text-body-sm font-semibold text-primary shadow-sm transition duration-base ease-smooth hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <ScanLine size={17} aria-hidden />
          Nouveau scan
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Navigation principale">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter((i) => !(i.ownerOnly && isEmployee))
          if (items.length === 0) return null
          return (
            <div key={section.title}>
              <p className="mb-1.5 px-3 text-overline uppercase text-white/40">{section.title}</p>
              <div className="space-y-0.5">
                {items.map(({ path, label, Icon }) => {
                  const active = pathname === path || (path === '/scan' && pathname === '/confirm')
                  return (
                    <button
                      key={path}
                      type="button"
                      onClick={() => go(path)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex min-h-[2.75rem] w-full items-center gap-3 rounded-control px-3 py-2 text-body-sm lg:min-h-0 font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                        active ? 'text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={layoutId}
                          className="absolute inset-0 rounded-control bg-white/10 ring-1 ring-inset ring-white/10"
                          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                          aria-hidden
                        />
                      )}
                      <span
                        className={`relative flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                          active ? 'bg-brand-gradient text-white shadow-primary' : 'text-white/70'
                        }`}
                      >
                        <Icon size={16} strokeWidth={active ? 2.4 : 2} aria-hidden />
                      </span>
                      <span className="relative">{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3 rounded-control bg-white/5 px-3 py-2.5">
          <div className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-control bg-white/10 font-display text-sm font-bold text-white">
            {(hotelName || 'M').charAt(0).toUpperCase()}
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-ink ${online ? 'bg-success' : 'bg-danger'}`}
              aria-hidden
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-body-sm font-semibold text-white">{hotelName || 'Mon établissement'}</p>
            <p className="flex items-center gap-1 text-caption text-white/55">
              {online ? <Wifi size={11} aria-hidden /> : <WifiOff size={11} aria-hidden />}
              {isEmployee ? 'Employé' : 'Propriétaire'} · {online ? 'En ligne' : 'Hors ligne'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[2.75rem] w-full items-center gap-3 rounded-control px-3 py-2 text-body-sm font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white lg:min-h-0"
        >
          <span className="flex h-7 w-7 items-center justify-center"><LogOut size={16} aria-hidden /></span>
          Déconnexion
        </button>
      </div>
    </div>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [showLogout, setShowLogout] = useState(false)
  const online = useOnline()

  // Tiroir ouvert : page figée derrière, Échap ferme, fermeture si on passe en largeur desktop.
  useEffect(() => {
    if (!drawerOpen) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawerOpen(false) }
    const mq = window.matchMedia('(min-width: 1024px)')
    const onMq = () => { if (mq.matches) setDrawerOpen(false) }
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [drawerOpen])

  const signOut = async () => {
    await supabase.auth.signOut()
    window.location.replace(window.location.origin + '/login')
  }
  const askLogout = () => { setDrawerOpen(false); setShowLogout(true) }

  return (
    <div className="min-h-screen w-full bg-canvas text-ink">
      {showLogout && <LogoutConfirmModal onConfirm={() => void signOut()} onCancel={() => setShowLogout(false)} />}

      {/* ── Desktop : barre latérale fixe 240px ─────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 isolate flex-col overflow-hidden bg-ink lg:flex">
        {/* Rappel discret de l'univers graphique : lumière diffuse + anneau partiel */}
        <Disc size={320} tone="glow" className="-left-40 -top-40 opacity-60" />
        <Ring size={260} tone="white" thickness={1} className="-bottom-28 -right-32 opacity-70" />
        <div className="flex h-16 items-center border-b border-white/10 px-5">
          <Brand />
        </div>
        <SidebarContent onNavigate={() => {}} onLogout={askLogout} layoutId="nav-active-desktop" />
      </aside>

      {/* ── Mobile / tablette : en-tête compact + menu hamburger ────────── */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-ink/95 px-4 backdrop-blur-md lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          {!online && (
            <span role="status" className="flex items-center gap-1 rounded-full bg-danger px-2 py-1 text-caption font-medium text-white">
              <WifiOff size={11} /> Hors ligne
            </span>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="-mr-1.5 flex h-11 w-11 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            aria-label="Ouvrir le menu"
            aria-expanded={drawerOpen}
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div
              className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 right-0 isolate flex w-72 max-w-[85vw] flex-col overflow-hidden bg-ink shadow-xl"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
            >
              <Disc size={280} tone="glow" className="-right-32 -top-32 opacity-50" />
              <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
                <Brand />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="-mr-1.5 flex h-11 w-11 items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
                  aria-label="Fermer le menu"
                >
                  <X size={20} />
                </button>
              </div>
              <SidebarContent onNavigate={() => setDrawerOpen(false)} onLogout={askLogout} layoutId="nav-active-drawer" />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── Contenu : à côté de la barre latérale, espace réservé à la barre d'onglets mobile ── */}
      <main className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-60">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
        >
          {children}
        </motion.div>
      </main>

      {/* Barre d'onglets mobile (masquée en lg+) */}
      <Navigation />
    </div>
  )
}

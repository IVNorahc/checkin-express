import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Home, Camera, Clock, ClipboardList, BarChart3, Settings, MessageCircle, HelpCircle,
  LogOut, Menu, X, Building2, Wifi, WifiOff, type LucideIcon,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useHotel } from '../contexts/HotelContext'
import Navigation from './Navigation'
import LogoutConfirmModal from './LogoutConfirmModal'
import { Disc, Ring } from './ui/Decor'

type NavItem = { path: string; label: string; Icon: LucideIcon; ownerOnly?: boolean }

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', label: 'Accueil', Icon: Home },
  { path: '/scan', label: 'Scanner', Icon: Camera },
  { path: '/historique', label: 'Historique', Icon: Clock },
  { path: '/fiches', label: 'Fiches de contrôle', Icon: ClipboardList },
  { path: '/stats', label: 'Statistiques', Icon: BarChart3 },
  { path: '/parametres', label: 'Paramètres', Icon: Settings, ownerOnly: true },
  { path: '/support', label: 'Support', Icon: MessageCircle },
  { path: '/aide', label: 'Aide', Icon: HelpCircle },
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
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-black text-white">C</span>
      <span className="text-base font-bold tracking-tight text-white">Check-in Express</span>
    </div>
  )
}

/** Menu + bloc établissement, partagé par la barre latérale desktop et le tiroir mobile. */
function SidebarContent({ onNavigate, onLogout }: { onNavigate: () => void; onLogout: () => void }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { hotelName, isEmployee } = useHotel()
  const online = useOnline()
  const items = NAV_ITEMS.filter((i) => !(i.ownerOnly && isEmployee))

  return (
    <div className="flex h-full flex-col">
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigation principale">
        {items.map(({ path, label, Icon }) => {
          const active = pathname === path || (path === '/scan' && pathname === '/confirm')
          return (
            <button
              key={path}
              type="button"
              onClick={() => { navigate(path); onNavigate() }}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-r-xl border-l-[3px] px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                active
                  ? 'border-primary bg-white/5 text-white'
                  : 'border-transparent text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 2} aria-hidden />
              {label}
            </button>
          )
        })}
      </nav>

      <div className="space-y-3 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/20">
            <Building2 size={18} className="text-primary" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{hotelName || 'Mon établissement'}</p>
            <p className={`flex items-center gap-1 text-xs ${online ? 'text-white/60' : 'text-[#FF6B6B]'}`}>
              {online ? <Wifi size={11} /> : <WifiOff size={11} />}
              {isEmployee ? 'Employé' : 'Propriétaire'} · {online ? 'En ligne' : 'Hors ligne'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut size={18} aria-hidden />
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
        <SidebarContent onNavigate={() => {}} onLogout={askLogout} />
      </aside>

      {/* ── Mobile / tablette : en-tête compact + menu hamburger ────────── */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-ink px-4 lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          {!online && (
            <span className="flex items-center gap-1 rounded-full bg-danger px-2 py-1 text-xs font-medium text-white">
              <WifiOff size={11} /> Hors ligne
            </span>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl p-2 text-white transition-colors hover:bg-white/10"
            aria-label="Ouvrir le menu"
            aria-expanded={drawerOpen}
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true">
            <motion.div
              className="absolute inset-0 bg-ink/50"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-ink shadow-2xl"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
            >
              <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
                <Brand />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-xl p-2 text-white/70 hover:bg-white/10 hover:text-white"
                  aria-label="Fermer le menu"
                >
                  <X size={20} />
                </button>
              </div>
              <SidebarContent onNavigate={() => setDrawerOpen(false)} onLogout={askLogout} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── Contenu : à côté de la barre latérale, espace réservé à la barre d'onglets mobile ── */}
      <main className="pb-20 lg:pb-0 lg:pl-60">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
      </main>

      {/* Barre d'onglets mobile (masquée en lg+) */}
      <Navigation />
    </div>
  )
}

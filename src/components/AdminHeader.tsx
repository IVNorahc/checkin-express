import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BarChart3, CreditCard, LayoutDashboard, LogOut, Settings, Users, type LucideIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { motionTokens } from '../design/tokens'
import LogoutConfirmModal from './LogoutConfirmModal'

const ADMIN_NAV: { label: string; path: string; Icon: LucideIcon }[] = [
  { label: 'Tableau de bord', path: '/admin', Icon: LayoutDashboard },
  { label: 'Utilisateurs', path: '/admin/users', Icon: Users },
  { label: 'Analytics', path: '/admin/analytics', Icon: BarChart3 },
  { label: 'Paiements', path: '/admin/paiements', Icon: CreditCard },
  { label: 'Paramètres', path: '/admin/parametres', Icon: Settings },
]

/**
 * En-tête commun des pages /admin/* : marque, déconnexion (avec confirmation)
 * et navigation entre les sections. Interface dense : pas de motifs décoratifs.
 */
export default function AdminHeader() {
  const [showLogout, setShowLogout] = useState(false)
  const doSignOut = async () => {
    await supabase.auth.signOut()
    window.location.replace('/login')
  }

  return (
    <>
      {showLogout && <LogoutConfirmModal onConfirm={() => void doSignOut()} onCancel={() => setShowLogout(false)} />}

      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-control bg-brand-gradient font-display text-body-sm font-bold shadow-primary">
              CE
            </span>
            <div className="min-w-0">
              <p className="text-overline uppercase text-white/60">Administration</p>
              <p className="truncate font-display text-body font-semibold leading-tight">Check-in Express</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLogout(true)}
            className="inline-flex items-center gap-2 rounded-control border border-white/15 bg-white/5 px-3 py-2 text-body-sm font-medium text-white/90 transition-colors duration-base hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <LogOut size={16} aria-hidden />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </div>
      </header>

      <nav aria-label="Sections d'administration" className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {ADMIN_NAV.map(({ label, path, Icon }) => (
            <li key={path} className="flex-shrink-0">
              <NavLink
                to={path}
                end
                className={({ isActive }) =>
                  `relative flex items-center gap-2 px-3 py-3 text-body-sm font-medium transition-colors duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${
                    isActive ? 'text-primary' : 'text-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={16} aria-hidden />
                    {label}
                    {isActive && (
                      <motion.span
                        layoutId="admin-nav-active"
                        className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                        transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

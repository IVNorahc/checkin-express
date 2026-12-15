import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Camera, Clock, ClipboardList, BarChart3 } from 'lucide-react'

const mobileItems = [
  { path: '/dashboard',  label: 'Accueil',    Icon: Home          },
  { path: '/historique', label: 'Historique', Icon: Clock         },
  { path: '/scan',      label: 'Scanner',    Icon: Camera,        center: true  },
  { path: '/fiches',    label: 'Fiches',      Icon: ClipboardList },
  { path: '/stats',     label: 'Stats',       Icon: BarChart3     },
] as const

// Barre d'onglets mobile et tablette (< lg). Le menu complet est dans le tiroir du Layout.
export default function Navigation() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const isActive = (path: string) =>
    pathname === path || (path === '/scan' && pathname === '/confirm')

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-surface/90 shadow-[0_-8px_24px_-12px_rgb(var(--color-ink)/0.18)] backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Navigation rapide"
    >
      <div className="flex h-16 items-end justify-around px-1">
        {mobileItems.map((item) => {
          const active = isActive(item.path)
          const isCenter = 'center' in item && item.center

          if (isCenter) {
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="-mt-5 flex flex-col items-center pb-1.5 focus-visible:outline-none"
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient shadow-primary ring-4 ring-surface transition-transform duration-base ease-smooth active:scale-95">
                  <item.Icon size={24} className="text-white" strokeWidth={2.4} aria-hidden />
                </span>
                <span className="mt-1 text-[10px] font-bold text-primary">{item.label}</span>
              </button>
            )
          }

          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`relative flex min-w-[56px] flex-col items-center justify-center px-2 py-2 transition-colors duration-fast ${
                active ? 'text-primary' : 'text-muted hover:text-ink'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              {active && (
                <motion.span
                  layoutId="tab-active"
                  className="absolute inset-x-2 top-1 bottom-1 rounded-control bg-primary-soft"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  aria-hidden
                />
              )}
              <item.Icon size={20} strokeWidth={active ? 2.4 : 1.8} className="relative" aria-hidden />
              <span className={`relative mt-0.5 text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

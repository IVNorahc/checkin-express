import { useNavigate, useLocation } from 'react-router-dom'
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
    <>
      {/* ── Mobile fixed bottom tab bar ───────────────────────────────── */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-end justify-around px-1 h-16">
          {mobileItems.map((item) => {
            const active = isActive(item.path)
            const isCenter = 'center' in item && item.center

            if (isCenter) {
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="flex flex-col items-center pb-1"
                  style={{ marginTop: '-20px' }}
                  aria-label={item.label}
                >
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg"
                    style={{ background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)' }}
                  >
                    <item.Icon size={26} className="text-white" strokeWidth={2.5} />
                  </div>
                  <span className="text-[10px] font-bold text-brand mt-1">{item.label}</span>
                </button>
              )
            }

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center py-2 px-2 min-w-[48px] transition-colors ${
                  active ? 'text-brand' : 'text-slate-400 hover:text-slate-600'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <item.Icon size={21} strokeWidth={active ? 2.5 : 1.8} />
                <span className={`text-[10px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}

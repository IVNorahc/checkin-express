import { useLocation } from 'react-router-dom'

interface NavLinkProps {
  to: string
  icon: string
  label: string
  isActive?: boolean
}

export default function NavLink({ to, icon, label, isActive }: NavLinkProps) {
  const location = useLocation()
  const active = isActive || location.pathname === to

  return (
    <a
      href={to}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
        active
          ? 'bg-brand text-white shadow-lg'
          : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      <span className="text-xl">{icon}</span>
      <span className="font-medium">{label}</span>
    </a>
  )
}

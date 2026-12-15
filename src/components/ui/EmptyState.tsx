import type { LucideIcon } from 'lucide-react'
import Button from './Button'
import { palette } from '../../design/tokens'

const { ink: INK, primary: ACCENT, primarySoft: TINT, line: LINE } = palette

type Illustration = 'scan' | 'list' | 'chart' | 'document'

type EmptyStateProps = {
  title: string
  description?: string
  illustration?: Illustration
  action?: { label: string; onClick: () => void; icon?: LucideIcon }
  /** Variante compacte pour l'intérieur d'une carte. */
  compact?: boolean
}

// Illustrations SVG légères, couleurs issues des design tokens.
function Art({ kind }: { kind: Illustration }) {
  const common = { width: 120, height: 96, viewBox: '0 0 120 96', fill: 'none', 'aria-hidden': true } as const
  switch (kind) {
    case 'scan':
      return (
        <svg {...common}>
          <circle cx="60" cy="48" r="44" fill={TINT} />
          <rect x="30" y="28" width="60" height="40" rx="6" fill="#fff" stroke={INK} strokeWidth="2" />
          <circle cx="46" cy="46" r="7" fill={ACCENT} opacity=".35" />
          <rect x="58" y="40" width="24" height="4" rx="2" fill={INK} opacity=".7" />
          <rect x="58" y="49" width="18" height="4" rx="2" fill={ACCENT} opacity=".6" />
          <path d="M24 34v-8a4 4 0 0 1 4-4h8M84 22h8a4 4 0 0 1 4 4v8M96 62v8a4 4 0 0 1-4 4h-8M36 74h-8a4 4 0 0 1-4-4v-8" stroke={ACCENT} strokeWidth="3" strokeLinecap="round" />
          <rect x="22" y="47" width="76" height="2.5" rx="1.25" fill={ACCENT} />
        </svg>
      )
    case 'chart':
      return (
        <svg {...common}>
          <circle cx="60" cy="48" r="44" fill={TINT} />
          <rect x="32" y="52" width="10" height="20" rx="3" fill={ACCENT} opacity=".5" />
          <rect x="48" y="40" width="10" height="32" rx="3" fill={ACCENT} opacity=".75" />
          <rect x="64" y="30" width="10" height="42" rx="3" fill={INK} />
          <rect x="80" y="46" width="10" height="26" rx="3" fill={ACCENT} opacity=".6" />
          <path d="M28 74h66" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'document':
      return (
        <svg {...common}>
          <circle cx="60" cy="48" r="44" fill={TINT} />
          <path d="M40 18h28l14 14v46a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4Z" fill="#fff" stroke={INK} strokeWidth="2" />
          <path d="M68 18v10a4 4 0 0 0 4 4h10" stroke={INK} strokeWidth="2" />
          <rect x="44" y="42" width="30" height="3.5" rx="1.75" fill={ACCENT} opacity=".7" />
          <rect x="44" y="51" width="24" height="3.5" rx="1.75" fill={ACCENT} opacity=".5" />
          <rect x="44" y="60" width="28" height="3.5" rx="1.75" fill={ACCENT} opacity=".5" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="60" cy="48" r="44" fill={TINT} />
          {[26, 44, 62].map((y) => (
            <g key={y}>
              <rect x="30" y={y} width="60" height="12" rx="4" fill="#fff" stroke={LINE} strokeWidth="1.5" />
              <circle cx="38" cy={y + 6} r="3" fill={ACCENT} />
              <rect x="45" y={y + 4.5} width="32" height="3" rx="1.5" fill={INK} opacity=".55" />
            </g>
          ))}
        </svg>
      )
  }
}

export default function EmptyState({ title, description, illustration = 'list', action, compact = false }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'px-4 py-8' : 'px-6 py-14'}`}>
      <Art kind={illustration} />
      <h3 className="mt-4 text-h4 text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-body-sm text-muted">{description}</p>}
      {action && (
        <Button className="mt-5" icon={action.icon} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}

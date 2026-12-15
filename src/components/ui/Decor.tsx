import { useId } from 'react'
import { palette } from '../../design/tokens'
import { cx } from './styles'

/**
 * Éléments décoratifs de l'identité visuelle : sphères « 3D » en dégradé
 * radial et formes organiques. Purement CSS/SVG (aucune bibliothèque 3D) pour
 * préserver les performances mobiles, notamment pendant le scan caméra.
 * Toujours décoratifs : aria-hidden, non cliquables, figés si l'utilisateur
 * demande moins d'animations.
 */

type SphereProps = {
  /** Diamètre en pixels. */
  size?: number
  tone?: 'primary' | 'light' | 'glass'
  float?: boolean
  className?: string
}

const SPHERES = {
  primary: `radial-gradient(circle at 30% 28%, #ffffff 0%, ${palette.primaryLight} 22%, ${palette.primary} 55%, ${palette.primaryDark} 100%)`,
  light: `radial-gradient(circle at 30% 28%, #ffffff 0%, #CFE0F8 30%, ${palette.primaryLight} 100%)`,
  glass: `radial-gradient(circle at 30% 28%, rgba(255,255,255,0.95) 0%, rgba(207,224,248,0.6) 40%, rgba(54,121,213,0.25) 100%)`,
}

export function Sphere({ size = 120, tone = 'primary', float = true, className = '' }: SphereProps) {
  return (
    <span
      aria-hidden
      className={cx('pointer-events-none absolute block rounded-full', float && 'animate-float', className)}
      style={{
        width: size,
        height: size,
        backgroundImage: SPHERES[tone],
        boxShadow: `inset -${size * 0.08}px -${size * 0.1}px ${size * 0.2}px rgba(16,65,143,0.35), 0 ${size * 0.18}px ${size * 0.35}px -${size * 0.12}px rgba(24,83,181,0.45)`,
      }}
    />
  )
}

const BLOB_PATHS = [
  'M421 311Q387 372 330 410Q273 448 205 425Q137 402 96 343Q55 284 77 214Q99 144 160 101Q221 58 292 78Q363 98 409 159Q455 220 421 311Z',
  'M438 296Q402 342 361 391Q320 440 256 438Q192 436 140 397Q88 358 70 290Q52 222 96 165Q140 108 207 82Q274 56 335 92Q396 128 435 189Q474 250 438 296Z',
]

/** Forme organique en dégradé, à placer en fond de section (position absolue). */
export function Blob({ variant = 0, className = '', opacity = 0.12 }: { variant?: 0 | 1; className?: string; opacity?: number }) {
  const gradientId = useId()
  return (
    <svg aria-hidden viewBox="0 0 500 500" className={cx('pointer-events-none absolute', className)}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.primaryLight} />
          <stop offset="100%" stopColor={palette.primary} />
        </linearGradient>
      </defs>
      <path d={BLOB_PATHS[variant]} fill={`url(#${gradientId})`} opacity={opacity} />
    </svg>
  )
}

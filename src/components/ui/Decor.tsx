import { useId, type CSSProperties, type ReactNode } from 'react'
import { cx } from './styles'

/**
 * Univers graphique Check-in Express : sphères « 3D », cercles partiels,
 * courbes asymétriques, panneaux bleus.
 *
 * Règles communes à tous les éléments de ce fichier :
 * - 100 % CSS/SVG, aucune image ni moteur 3D (chargement nul, GPU léger) ;
 * - décoratifs : aria-hidden, pointer-events-none, jamais au-dessus du contenu
 *   (placer dans un parent `relative isolate` : les décors sont en -z-10) ;
 * - seules des transformations sont animées, et figées si l'utilisateur
 *   demande moins d'animations (cf. index.css) ;
 * - les plus grands éléments sont masqués sur mobile via les props / classes.
 */

export type DecorIntensity = 'subtle' | 'visible' | 'expressive'

const decorBase = 'pointer-events-none absolute -z-10 block select-none'

/* ── Sphère 3D ────────────────────────────────────────────────────────────── */

type SphereTone = 'primary' | 'light' | 'glass' | 'deep'

const SPHERE_BODY: Record<SphereTone, string> = {
  primary:
    'radial-gradient(circle at 32% 28%, rgb(var(--color-primary-light)) 0%, rgb(var(--color-primary)) 46%, rgb(var(--color-primary-dark)) 78%, rgb(var(--color-primary-deep)) 100%)',
  light:
    'radial-gradient(circle at 32% 28%, #F5F9FF 0%, #C4D8F6 34%, rgb(var(--color-primary-light)) 78%, rgb(var(--color-primary)) 100%)',
  glass:
    'radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.92) 0%, rgb(214 228 250 / 0.55) 36%, rgb(var(--color-primary-light) / 0.28) 74%, rgb(var(--color-primary) / 0.4) 100%)',
  deep:
    'radial-gradient(circle at 32% 28%, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-dark)) 48%, rgb(var(--color-primary-deep)) 100%)',
}

type SphereProps = {
  /** Diamètre en pixels. */
  size?: number
  tone?: SphereTone
  /** Lévitation lente (8 s). */
  float?: boolean
  /** Décalage de l'animation, pour désynchroniser plusieurs sphères. */
  delay?: number
  /** Ombre portée au sol, pour renforcer le volume. */
  groundShadow?: boolean
  className?: string
  style?: CSSProperties
}

/**
 * Sphère en volume : corps en dégradé radial, ombre propre (inset),
 * reflet spéculaire, lumière réfléchie en bas et halo portant.
 */
export function Sphere({ size = 120, tone = 'primary', float = false, delay = 0, groundShadow = false, className = '', style }: SphereProps) {
  const s = size
  return (
    <span
      aria-hidden
      className={cx(decorBase, float && 'animate-float', className)}
      style={{ width: s, height: s, animationDelay: delay ? `${delay}s` : undefined, ...style }}
    >
      {groundShadow && (
        <span
          className="absolute left-1/2 top-full block -translate-x-1/2 rounded-[50%]"
          style={{
            width: s * 0.78,
            height: s * 0.14,
            marginTop: s * 0.08,
            background: 'radial-gradient(closest-side, rgb(var(--color-primary-deep) / 0.28), transparent)',
          }}
        />
      )}
      <span
        className="absolute inset-0 block rounded-full"
        style={{
          backgroundImage: SPHERE_BODY[tone],
          boxShadow: [
            `inset ${-s * 0.07}px ${-s * 0.09}px ${s * 0.18}px rgb(var(--color-primary-deep) / ${tone === 'glass' ? 0.18 : 0.42})`,
            `inset ${s * 0.04}px ${s * 0.05}px ${s * 0.1}px rgb(255 255 255 / 0.32)`,
            `0 ${s * 0.22}px ${s * 0.42}px ${-s * 0.18}px rgb(var(--color-primary) / ${tone === 'glass' ? 0.25 : 0.5})`,
          ].join(', '),
        }}
      />
      {/* reflet spéculaire */}
      <span
        className="absolute block rounded-full"
        style={{
          left: '17%',
          top: '11%',
          width: '40%',
          height: '30%',
          transform: 'rotate(-28deg)',
          background: 'radial-gradient(closest-side, rgb(255 255 255 / 0.9), rgb(255 255 255 / 0))',
        }}
      />
      {/* lumière réfléchie */}
      <span
        className="absolute block rounded-full"
        style={{
          left: '30%',
          bottom: '7%',
          width: '50%',
          height: '16%',
          background: 'radial-gradient(closest-side, rgb(255 255 255 / 0.26), rgb(255 255 255 / 0))',
        }}
      />
    </span>
  )
}

/* ── Cercles partiels ─────────────────────────────────────────────────────── */

type CircleProps = { size: number; className?: string; style?: CSSProperties }

/** Anneau fin, à placer en partie hors cadre pour un effet « partiellement visible ». */
export function Ring({ size, className = '', tone = 'primary', thickness = 1.5, style }: CircleProps & { tone?: 'primary' | 'white'; thickness?: number }) {
  return (
    <span
      aria-hidden
      className={cx(decorBase, 'rounded-full', className)}
      style={{
        width: size,
        height: size,
        border: `${thickness}px solid ${tone === 'white' ? 'rgb(255 255 255 / 0.16)' : 'rgb(var(--color-primary) / 0.12)'}`,
        ...style,
      }}
    />
  )
}

/** Disque plein en dégradé doux (halo lumineux ou teinte bleue). */
export function Disc({ size, className = '', tone = 'primary', style }: CircleProps & { tone?: 'primary' | 'white' | 'glow' }) {
  const background =
    tone === 'white'
      ? 'radial-gradient(circle at 30% 30%, rgb(255 255 255 / 0.18), rgb(255 255 255 / 0.04) 70%)'
      : tone === 'glow'
        ? 'radial-gradient(closest-side, rgb(var(--color-primary-light) / 0.35), rgb(var(--color-primary-light) / 0))'
        : 'radial-gradient(circle at 30% 30%, rgb(var(--color-primary-light) / 0.16), rgb(var(--color-primary) / 0.05) 70%)'
  // Le halo « respire » lentement (opacity seule) ; coupé sur mobile et en mouvement réduit (index.css)
  return <span aria-hidden className={cx(decorBase, 'rounded-full', tone === 'glow' && 'animate-glow', className)} style={{ width: size, height: size, background, ...style }} />
}

/* ── Formes organiques ────────────────────────────────────────────────────── */

const BLOB_PATHS = [
  'M421 311Q387 372 330 410Q273 448 205 425Q137 402 96 343Q55 284 77 214Q99 144 160 101Q221 58 292 78Q363 98 409 159Q455 220 421 311Z',
  'M438 296Q402 342 361 391Q320 440 256 438Q192 436 140 397Q88 358 70 290Q52 222 96 165Q140 108 207 82Q274 56 335 92Q396 128 435 189Q474 250 438 296Z',
]

/** Forme organique en dégradé, à placer en fond de section (position absolue). */
export function Blob({ variant = 0, className = '', opacity = 0.12, drift = true }: { variant?: 0 | 1; className?: string; opacity?: number; drift?: boolean }) {
  const gradientId = useId()
  // Dérive très lente (transform seul, 28 s) ; coupée sur mobile et en mouvement réduit (index.css)
  return (
    <svg aria-hidden viewBox="0 0 500 500" className={cx(decorBase, drift && 'animate-drift', className)} style={variant === 1 ? { animationDelay: '-9s' } : undefined}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: 'rgb(var(--color-primary-light))' }} />
          <stop offset="100%" style={{ stopColor: 'rgb(var(--color-primary))' }} />
        </linearGradient>
      </defs>
      <path d={BLOB_PATHS[variant]} fill={`url(#${gradientId})`} opacity={opacity} />
    </svg>
  )
}

/**
 * Bord courbe asymétrique : se superpose au bord d'un panneau, rempli de la
 * couleur du fond voisin (text-canvas par défaut), pour « découper » une vague.
 */
export function CurveEdge({ side = 'right', className = '' }: { side?: 'right' | 'bottom'; className?: string }) {
  return side === 'right' ? (
    <svg aria-hidden viewBox="0 0 120 1000" preserveAspectRatio="none" className={cx('pointer-events-none absolute inset-y-0 right-0 h-full', className)}>
      <path d="M120 0H70C18 170 112 330 58 520C14 676 96 840 46 1000H120Z" fill="currentColor" />
    </svg>
  ) : (
    <svg aria-hidden viewBox="0 0 1000 120" preserveAspectRatio="none" className={cx('pointer-events-none absolute inset-x-0 bottom-0 w-full', className)}>
      <path d="M0 120V64C170 8 330 104 520 58C690 18 850 98 1000 36V120Z" fill="currentColor" />
    </svg>
  )
}

/* ── Panneau bleu organique ───────────────────────────────────────────────── */

type BrandPanelProps = {
  intensity?: DecorIntensity
  className?: string
  /** Rayons asymétriques (défaut) ou rayon carte standard. */
  shape?: 'organic' | 'card' | 'none'
  children?: ReactNode
}

const PANEL_SHAPES = {
  organic: 'rounded-tl-[2rem] rounded-tr-card rounded-br-[2rem] rounded-bl-card',
  card: 'rounded-card',
  none: '',
}

/**
 * Grande surface bleue en dégradé, aux angles asymétriques, avec un décor dont
 * la densité suit `intensity`. Le contenu reste au-dessus (z-auto) et lisible.
 */
export function BrandPanel({ intensity = 'subtle', shape = 'organic', className = '', children }: BrandPanelProps) {
  return (
    <div className={cx('relative isolate overflow-hidden bg-brand-gradient text-white', PANEL_SHAPES[shape], className)}>
      {/* lumière diffuse en haut à gauche, profondeur en bas à droite */}
      <Disc size={420} tone="white" className="-left-40 -top-48 opacity-70" />
      <span aria-hidden className={cx(decorBase, 'inset-0')} style={{ background: 'radial-gradient(120% 90% at 100% 100%, rgb(var(--color-primary-deep) / 0.45), transparent 60%)' }} />

      {/* reflet lumineux qui traverse lentement le panneau (desktop seulement) */}
      {intensity !== 'subtle' && (
        <span
          aria-hidden
          className={cx(decorBase, 'inset-y-0 left-0 hidden w-1/3 animate-sheen motion-reduce:hidden md:block')}
          style={{ background: 'linear-gradient(90deg, transparent, rgb(255 255 255 / 0.09), transparent)' }}
        />
      )}

      <Ring size={260} tone="white" className="-right-20 -top-24" />
      {intensity !== 'subtle' && <Ring size={180} tone="white" className="-bottom-24 right-1/4 hidden sm:block" />}

      {intensity === 'subtle' && <Sphere size={52} tone="glass" className="-top-6 right-[36%] hidden md:block" />}

      {intensity === 'visible' && (
        <>
          <Sphere size={96} tone="light" float className="-right-6 top-6 hidden sm:block" />
          <Sphere size={40} tone="glass" float delay={2} className="bottom-6 right-1/3 hidden md:block" />
        </>
      )}

      {intensity === 'expressive' && (
        <>
          <Sphere size={300} tone="deep" className="-bottom-28 -left-24 opacity-90" />
          <Sphere size={128} tone="light" float className="right-[12%] top-[14%]" />
          <Sphere size={56} tone="glass" float delay={3} className="bottom-[22%] right-[30%] hidden sm:block" />
          <Sphere size={22} tone="light" float delay={1.5} className="right-[42%] top-[7%] hidden sm:block" />
          <Ring size={520} tone="white" thickness={1} className="-bottom-64 -right-40" />
        </>
      )}

      {children}
    </div>
  )
}

/* ── Fond de page ─────────────────────────────────────────────────────────── */

/**
 * Calque décoratif de section, sur fond clair. À placer comme premier enfant
 * d'un conteneur `relative isolate overflow-hidden`.
 * - subtle : deux cercles teintés, rien sur mobile ;
 * - visible : forme organique, anneaux et sphères (petites sur mobile) ;
 * - expressive : version la plus dense, réservée aux écrans de marque.
 */
export function Backdrop({ intensity = 'subtle', flip = false }: { intensity?: DecorIntensity; flip?: boolean }) {
  const side = flip ? { a: 'left', b: 'right' } : { a: 'right', b: 'left' }
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <Disc size={420} className={cx('-top-32 hidden sm:block', side.a === 'right' ? '-right-32' : '-left-32')} />
      <Disc size={280} className={cx('-bottom-24 hidden sm:block', side.b === 'left' ? '-left-24' : '-right-24')} />

      {intensity !== 'subtle' && (
        <>
          <Blob variant={flip ? 1 : 0} opacity={0.1} className={cx('top-[8%] hidden w-[36rem] max-w-none sm:block', side.a === 'right' ? '-right-40' : '-left-40')} />
          <Ring size={360} className={cx('top-[18%] hidden md:block', side.b === 'left' ? '-left-48' : '-right-48')} />
          <Ring size={220} className={cx('bottom-[10%] hidden lg:block', side.a === 'right' ? 'right-[6%]' : 'left-[6%]')} />
          <Sphere size={34} tone="light" float delay={1} className={cx('top-[14%] hidden sm:block', side.b === 'left' ? 'left-[8%]' : 'right-[8%]')} />
        </>
      )}

      {intensity === 'expressive' && (
        <>
          <Sphere size={150} tone="primary" float groundShadow className={cx('bottom-[12%] hidden lg:block', side.a === 'right' ? 'right-[4%]' : 'left-[4%]')} />
          <Sphere size={64} tone="glass" float delay={2.5} className={cx('top-[40%] hidden md:block', side.b === 'left' ? 'left-[3%]' : 'right-[3%]')} />
        </>
      )}
    </div>
  )
}

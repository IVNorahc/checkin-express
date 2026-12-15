import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Camera, FileText, Lock, Send, ShieldCheck, Zap } from 'lucide-react'
import { BrandPanel, CurveEdge, Sphere } from './ui/Decor'
import { motionTokens } from '../design/tokens'

type AuthShellProps = {
  /** Accroche du panneau de marque (desktop) et du bandeau (mobile). */
  title: string
  subtitle?: string
  children: ReactNode
}

const HIGHLIGHTS = [
  { icon: Camera, label: 'Scan automatique des pièces d’identité' },
  { icon: FileText, label: 'Fiches de police PDF en un clic' },
  { icon: Send, label: 'Export SYNEXIE vers la gendarmerie' },
]

/**
 * Carte de formulaire des écrans d'authentification : en-tête (logo, titre,
 * sous-titre) puis contenu. Entrée animée en glissé, identique sur tous les
 * écrans pour une transition fluide d'un formulaire à l'autre.
 */
export function AuthCard({
  title,
  subtitle,
  showLogo = true,
  children,
  footer,
  topSlot,
}: {
  /** Élément au-dessus de l'en-tête (bouton retour…). */
  topSlot?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  showLogo?: boolean
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: motionTokens.slow * 1.2, ease: motionTokens.ease }}
      className="mx-4 w-full max-w-[440px] rounded-modal border border-line bg-surface p-6 shadow-xl sm:p-8"
    >
      {topSlot && <div className="-mt-2 mb-2">{topSlot}</div>}
      <header className="mb-7 text-center">
        {showLogo && (
          <img src="/percepta-logo.png" alt="Check-in Express by Percepta" className="mx-auto mb-4 h-14 w-auto object-contain" />
        )}
        <h1 className="text-h2 text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-body-sm text-muted">{subtitle}</p>}
      </header>
      {children}
      {footer && <footer className="mt-6 border-t border-line pt-5 text-center">{footer}</footer>}
    </motion.div>
  )
}

/** Mentions de confiance en pied de carte. */
export function TrustRow() {
  return (
    <div className="flex items-center justify-center gap-4 text-caption text-muted">
      <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} aria-hidden /> Sécurisé</span>
      <span className="inline-flex items-center gap-1.5"><Lock size={13} aria-hidden /> Conforme RGPD</span>
      <span className="inline-flex items-center gap-1.5"><Zap size={13} aria-hidden /> 30 secondes</span>
    </div>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-control bg-white font-display text-base font-extrabold text-primary shadow-sm">C</span>
      <span className="font-display text-body font-bold text-white">Check-in Express</span>
    </div>
  )
}

/**
 * Mise en page des écrans d'authentification (connexion, inscription,
 * configuration, confirmation d'e-mail) — intensité graphique « expressive ».
 *
 * Desktop : panneau bleu organique à gauche (sphères, anneaux, bord en vague),
 *           formulaire centré à droite.
 * Mobile  : bandeau bleu compact (≈ 9 rem) à bord courbe ; la carte du
 *           formulaire le chevauche pour garder l'essentiel au-dessus de la ligne de flottaison.
 */
export default function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="relative min-h-screen bg-canvas lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* ── Desktop : panneau de marque ─────────────────────────────── */}
      <BrandPanel intensity="expressive" shape="none" className="sticky top-0 hidden h-screen lg:block">
        <CurveEdge side="right" className="w-16 text-canvas xl:w-24" />
        <div className="relative flex h-full flex-col justify-between p-10 pr-24 xl:p-14 xl:pr-32">
          <Brand />
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: motionTokens.slow * 1.5, ease: motionTokens.ease }}
            className="max-w-md"
          >
            <h2 className="text-display text-white">{title}</h2>
            {subtitle && <p className="mt-4 text-body-lg text-white/80">{subtitle}</p>}
            <ul className="mt-10 space-y-3">
              {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-body-sm text-white/90">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-control border border-white/20 bg-white/10 backdrop-blur-sm">
                    <Icon size={16} aria-hidden />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </motion.div>
          <p className="text-caption text-white/60">by Percepta · Conforme RGPD</p>
        </div>
      </BrandPanel>

      {/* ── Mobile / tablette : bandeau compact ──────────────────────── */}
      <BrandPanel intensity="subtle" shape="none" className="h-36 lg:hidden">
        <Sphere size={64} tone="light" className="right-6 top-5" />
        <Sphere size={22} tone="glass" className="right-[5.5rem] top-3" />
        <div className="relative px-5 pt-5">
          <Brand />
          <p className="mt-3 max-w-[14rem] text-body-sm font-medium leading-snug text-white/85">{title}</p>
        </div>
        <CurveEdge side="bottom" className="h-8 text-canvas" />
      </BrandPanel>

      {/* ── Formulaire ───────────────────────────────────────────────── */}
      <main className="relative -mt-10 flex justify-center pb-10 lg:mt-0 lg:min-h-screen lg:items-center lg:py-12">
        {children}
      </main>
    </div>
  )
}

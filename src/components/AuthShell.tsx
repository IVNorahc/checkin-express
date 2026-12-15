import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Camera, FileText, Send } from 'lucide-react'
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
        <Sphere size={22} tone="glass" className="right-24 top-16" />
        <div className="relative px-5 pt-5">
          <Brand />
          <p className="mt-3 max-w-[15rem] text-body-sm font-medium leading-snug text-white/85">{title}</p>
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

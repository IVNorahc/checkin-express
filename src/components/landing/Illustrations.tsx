// Illustrations SVG inline de la landing — couleurs issues des design tokens.
// Style : traits fins, aplats discrets, aucun élément « cartoon ».

import { palette } from '../../design/tokens'

const INK = palette.ink
const ACCENT = palette.primary
const TINT = palette.primarySoft
const LINE = palette.line
const MUTED = palette.muted
const SUCCESS = palette.success
const DANGER = palette.danger

/* ── QR code stylisé (motif fixe, purement décoratif) ───────────────────────── */

const QR_MATRIX = [
  '1110101',
  '1010011',
  '1110110',
  '0001010',
  '1101111',
  '0110001',
  '1011101',
]

function QrCode({ x, y, size, color = INK }: { x: number; y: number; size: number; color?: string }) {
  const finder = size * 0.3
  const cell = size / 11
  const finderAt = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect x={fx} y={fy} width={finder} height={finder} rx={finder * 0.18} fill="none" stroke={color} strokeWidth={cell * 0.9} />
      <rect x={fx + finder * 0.32} y={fy + finder * 0.32} width={finder * 0.36} height={finder * 0.36} rx={finder * 0.08} fill={color} />
    </g>
  )
  const inner = size - 2 * finder
  const step = inner / QR_MATRIX.length
  return (
    <g>
      {finderAt(x, y)}
      {finderAt(x + size - finder, y)}
      {finderAt(x, y + size - finder)}
      {QR_MATRIX.flatMap((row, r) =>
        row.split('').map((v, c) =>
          v === '1' ? (
            <rect
              key={`${r}-${c}`}
              x={x + finder + c * step + step * 0.12}
              y={y + finder + r * step + step * 0.12}
              width={step * 0.76}
              height={step * 0.76}
              rx={step * 0.15}
              fill={color}
            />
          ) : null,
        ),
      )}
      <rect x={x + size - finder + cell} y={y + size - finder + cell} width={finder - 2 * cell} height={finder - 2 * cell} rx={cell} fill={ACCENT} />
    </g>
  )
}

/* ── Hero : smartphone qui scanne une pièce d'identité + fiche avec QR ──────── */

export function HeroIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 460" fill="none" className={className} role="img" aria-label="Smartphone scannant une pièce d'identité et générant une fiche avec QR code">
      {/* fond */}
      <circle cx="250" cy="230" r="196" fill={LINE} opacity=".35" />
      <circle cx="250" cy="230" r="140" fill="#fff" opacity=".6" />
      <circle cx="402" cy="88" r="5" fill={ACCENT} opacity=".5" />
      <circle cx="74" cy="352" r="4" fill={INK} opacity=".25" />
      <circle cx="96" cy="120" r="3" fill={ACCENT} opacity=".4" />

      {/* pièce d'identité derrière le téléphone */}
      <g transform="rotate(-8 150 300)">
        <rect x="58" y="250" width="196" height="122" rx="14" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="74" y="270" width="48" height="58" rx="8" fill={TINT} stroke={INK} strokeWidth="1.5" />
        <circle cx="98" cy="292" r="10" fill="none" stroke={INK} strokeWidth="1.5" />
        <path d="M80 322c4-12 32-12 36 0" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <rect x="136" y="274" width="96" height="7" rx="3.5" fill={INK} />
        <rect x="136" y="290" width="70" height="5" rx="2.5" fill={MUTED} opacity=".6" />
        <rect x="136" y="303" width="84" height="5" rx="2.5" fill={MUTED} opacity=".6" />
        <rect x="136" y="316" width="56" height="5" rx="2.5" fill={MUTED} opacity=".6" />
        <rect x="74" y="342" width="158" height="5" rx="2.5" fill={ACCENT} opacity=".35" />
        <rect x="74" y="353" width="120" height="5" rx="2.5" fill={ACCENT} opacity=".2" />
      </g>

      {/* smartphone */}
      <g>
        <rect x="196" y="58" width="168" height="330" rx="30" fill={INK} />
        <rect x="205" y="67" width="150" height="312" rx="23" fill="#fff" />
        <rect x="256" y="76" width="48" height="8" rx="4" fill={INK} />

        {/* en-tête de l'app */}
        <rect x="220" y="100" width="64" height="7" rx="3.5" fill={INK} />
        <rect x="220" y="113" width="40" height="5" rx="2.5" fill={MUTED} opacity=".5" />
        <circle cx="336" cy="108" r="9" fill={ACCENT} opacity=".15" />
        <circle cx="336" cy="108" r="3.5" fill={ACCENT} />

        {/* viseur de scan */}
        <rect x="220" y="134" width="120" height="86" rx="12" fill={TINT} />
        <g stroke={ACCENT} strokeWidth="3" strokeLinecap="round">
          <path d="M224 152v-10a6 6 0 0 1 6-6h10" />
          <path d="M320 136h10a6 6 0 0 1 6 6v10" />
          <path d="M336 202v10a6 6 0 0 1-6 6h-10" />
          <path d="M240 218h-10a6 6 0 0 1-6-6v-10" />
        </g>
        <rect x="236" y="152" width="88" height="52" rx="7" fill="#fff" stroke={INK} strokeWidth="1.5" />
        <rect x="243" y="160" width="20" height="24" rx="4" fill={LINE} />
        <rect x="270" y="161" width="46" height="5" rx="2.5" fill={INK} />
        <rect x="270" y="172" width="32" height="4" rx="2" fill={MUTED} opacity=".6" />
        <rect x="270" y="181" width="40" height="4" rx="2" fill={MUTED} opacity=".6" />
        <rect x="243" y="192" width="72" height="4" rx="2" fill={ACCENT} opacity=".4" />
        <rect x="226" y="176" width="108" height="2" rx="1" fill={ACCENT} opacity=".9" />

        {/* champs extraits */}
        {[236, 258, 280].map((y, i) => (
          <g key={y}>
            <rect x="220" y={y} width="120" height="16" rx="5" fill={TINT} />
            <rect x="228" y={y + 5.5} width={[54, 70, 44][i]} height="5" rx="2.5" fill={INK} opacity=".75" />
            <circle cx="330" cy={y + 8} r="4" fill={SUCCESS} opacity=".9" />
          </g>
        ))}

        {/* bouton */}
        <rect x="220" y="318" width="120" height="34" rx="10" fill={ACCENT} />
        <rect x="252" y="332" width="56" height="6" rx="3" fill="#fff" />
      </g>

      {/* fiche générée avec badge QR */}
      <g>
        <rect x="320" y="226" width="132" height="150" rx="16" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="336" y="244" width="62" height="6" rx="3" fill={INK} />
        <rect x="336" y="256" width="44" height="4" rx="2" fill={MUTED} opacity=".6" />
        <rect x="336" y="272" width="100" height="70" rx="10" fill={TINT} />
        <QrCode x={358} y={278} size={58} />
        <rect x="336" y="352" width="70" height="5" rx="2.5" fill={MUTED} opacity=".5" />
        <circle cx="446" cy="230" r="17" fill={SUCCESS} />
        <path d="M438 230l6 6 10-11" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* étiquette « 30 s » */}
      <g>
        <rect x="120" y="150" width="96" height="40" rx="12" fill="#fff" stroke={LINE} strokeWidth="1.5" />
        <circle cx="140" cy="170" r="9" fill={ACCENT} opacity=".12" />
        <path d="M140 165v5l3 3" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
        <rect x="156" y="162" width="44" height="6" rx="3" fill={INK} />
        <rect x="156" y="173" width="30" height="4" rx="2" fill={MUTED} opacity=".5" />
      </g>
    </svg>
  )
}

/* ── Avant : pile de registres désordonnés + croix rouge ────────────────────── */

export function PaperStackIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 150" fill="none" className={className} role="img" aria-label="Pile de fiches papier désorganisées">
      <circle cx="130" cy="78" r="66" fill={TINT} />
      {/* registre fermé */}
      <rect x="54" y="98" width="124" height="22" rx="4" fill="#fff" stroke={INK} strokeWidth="1.8" />
      <path d="M64 98v22M168 98v22" stroke={INK} strokeWidth="1.2" opacity=".4" />
      <rect x="72" y="105" width="60" height="4" rx="2" fill={MUTED} opacity=".5" />
      {/* feuilles en désordre */}
      <g transform="rotate(-12 110 70)">
        <rect x="70" y="36" width="78" height="96" rx="5" fill="#fff" stroke={INK} strokeWidth="1.8" />
        {[52, 62, 72, 82].map((y) => <rect key={y} x="80" y={y} width="56" height="3" rx="1.5" fill={MUTED} opacity=".45" />)}
      </g>
      <g transform="rotate(9 150 64)">
        <rect x="112" y="28" width="78" height="96" rx="5" fill="#fff" stroke={INK} strokeWidth="1.8" />
        {[44, 54, 64, 74, 84].map((y, i) => <rect key={y} x="122" y={y} width={[52, 40, 56, 30, 48][i]} height="3" rx="1.5" fill={MUTED} opacity=".45" />)}
        {/* rature */}
        <path d="M122 96c8-6 14 6 22 0s14 6 22 0" stroke={DANGER} strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
      </g>
      <g transform="rotate(-4 96 40)">
        <rect x="58" y="16" width="62" height="34" rx="4" fill={LINE} stroke={INK} strokeWidth="1.4" />
        <rect x="66" y="26" width="38" height="3" rx="1.5" fill={INK} opacity=".4" />
        <rect x="66" y="35" width="26" height="3" rx="1.5" fill={INK} opacity=".3" />
      </g>
      {/* croix */}
      <circle cx="204" cy="34" r="20" fill={DANGER} />
      <path d="M196 26l16 16M212 26l-16 16" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/* ── Après : smartphone avec QR code + coche verte ──────────────────────────── */

export function PhoneSuccessIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 150" fill="none" className={className} role="img" aria-label="Smartphone affichant une fiche validée avec QR code">
      <circle cx="130" cy="78" r="66" fill={TINT} />
      <rect x="92" y="12" width="76" height="132" rx="16" fill={INK} />
      <rect x="97" y="17" width="66" height="122" rx="12" fill="#fff" />
      <rect x="118" y="22" width="24" height="4" rx="2" fill={INK} />
      <rect x="106" y="36" width="34" height="4" rx="2" fill={INK} />
      <rect x="106" y="44" width="22" height="3" rx="1.5" fill={MUTED} opacity=".5" />
      <rect x="106" y="56" width="48" height="48" rx="8" fill={TINT} />
      <QrCode x={111} y={61} size={38} />
      <rect x="106" y="114" width="48" height="14" rx="5" fill={ACCENT} />
      <rect x="118" y="119" width="24" height="4" rx="2" fill="#fff" />
      {/* coche */}
      <circle cx="176" cy="34" r="20" fill={SUCCESS} />
      <path d="M166 34l7 7 13-14" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* éclats discrets */}
      <path d="M58 52h10M63 47v10" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" opacity=".6" />
      <circle cx="206" cy="104" r="4" fill={ACCENT} opacity=".35" />
      <circle cx="54" cy="110" r="3" fill={INK} opacity=".2" />
    </svg>
  )
}

/* ── Icônes des fonctionnalités ─────────────────────────────────────────────── */

export function FeatureIcon({ kind }: { kind: 'scan' | 'pdf' | 'export' }) {
  const common = { width: 30, height: 30, viewBox: '0 0 32 32', fill: 'none', 'aria-hidden': true } as const
  if (kind === 'scan') {
    return (
      <svg {...common}>
        <path d="M4 10V7a3 3 0 0 1 3-3h3M22 4h3a3 3 0 0 1 3 3v3M28 22v3a3 3 0 0 1-3 3h-3M10 28H7a3 3 0 0 1-3-3v-3" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
        <rect x="8" y="11" width="16" height="11" rx="2.5" stroke={INK} strokeWidth="1.8" />
        <path d="M13 11l1.2-2h3.6L19 11" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="16" cy="16.5" r="3" stroke={INK} strokeWidth="1.8" />
        <circle cx="16" cy="16.5" r="1" fill={ACCENT} />
      </svg>
    )
  }
  if (kind === 'pdf') {
    return (
      <svg {...common}>
        <path d="M9 4h10l6 6v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M19 4v5a1 1 0 0 0 1 1h5" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M11 15h10M11 19h10M11 23h6" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M19 23.5c1.2-1.6 2.4-1.6 3.6 0" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M17 6h7a2 2 0 0 1 2 2v7" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 26H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 20 26 6" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
      <path d="M19 6h7v7" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="23" r="4" stroke={INK} strokeWidth="1.8" />
      <path d="M20.5 23l1 1 2-2" stroke={SUCCESS} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ── Décorations d'arrière-plan : cercles crème et petits amas de points ───── */

export function DotCluster({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" className={className} aria-hidden>
      {Array.from({ length: 4 }).flatMap((_, r) =>
        Array.from({ length: 7 }).map((__, c) => (
          <circle key={`${r}-${c}`} cx={4 + c * 9.3} cy={4 + r * 10.6} r="1.6" fill={MUTED} opacity=".35" />
        )),
      )}
    </svg>
  )
}

/** Cercles et points, positionnés en absolu dans une section `relative overflow-hidden`. */
export function BackgroundDecor({ variant = 'a' }: { variant?: 'a' | 'b' }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {variant === 'a' ? (
        <>
          <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-primary/[0.06]" />
          <div className="absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-primary/[0.06]" />
          <DotCluster className="absolute right-[8%] top-20 hidden w-16 sm:block" />
          <DotCluster className="absolute bottom-16 left-[6%] hidden w-16 sm:block" />
        </>
      ) : (
        <>
          <div className="absolute -right-24 -top-10 h-80 w-80 rounded-full bg-primary/[0.06]" />
          <div className="absolute -left-10 bottom-0 h-44 w-44 rounded-full bg-primary/[0.06]" />
          <DotCluster className="absolute left-[10%] top-12 hidden w-16 sm:block" />
        </>
      )}
    </div>
  )
}

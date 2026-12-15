/**
 * Miroir JavaScript des design tokens (src/styles/tokens.css).
 *
 * À utiliser uniquement là où une variable CSS ne peut pas être lue :
 * canvas (overlay caméra), attributs SVG, graphiques Recharts, HTML généré
 * dans une autre fenêtre, PDF. Partout ailleurs, préférer les classes
 * Tailwind (bg-primary, text-ink…) ou cssVar().
 *
 * Toute modification de valeur doit être reportée dans tokens.css.
 */

export const palette = {
  primary: '#1853B5',
  primaryDark: '#10418F',
  primaryLight: '#3679D5',
  primarySoft: '#EAF1FB',
  primaryDeep: '#0B2A5E',
  canvas: '#F7F8FC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F4F9',
  line: '#E8EDF5',
  lineStrong: '#D5DDEA',
  ink: '#172033',
  muted: '#5B6680',
  subtle: '#8A94A8',
  success: '#15803D',
  successSoft: '#E8F5EC',
  warning: '#B45309',
  warningSoft: '#FEF4E6',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  info: '#0E7490',
  infoSoft: '#E6F4F8',
  disabled: '#EEF1F6',
  disabledFg: '#A0AABB',
} as const

export type ColorToken =
  | 'primary' | 'primary-dark' | 'primary-light' | 'primary-soft' | 'primary-deep' | 'on-primary'
  | 'canvas' | 'surface' | 'surface-muted' | 'line' | 'line-strong'
  | 'ink' | 'muted' | 'subtle'
  | 'success' | 'success-soft' | 'warning' | 'warning-soft'
  | 'danger' | 'danger-soft' | 'info' | 'info-soft' | 'disabled' | 'disabled-fg'

/** Couleur CSS lisant le token : cssVar('primary') → 'rgb(var(--color-primary))'. */
export function cssVar(token: ColorToken, alpha?: number): string {
  return alpha === undefined ? `rgb(var(--color-${token}))` : `rgb(var(--color-${token}) / ${alpha})`
}

/** Transitions framer-motion alignées sur --ease-smooth / --duration-*. */
export const motionTokens = {
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
  fast: 0.15,
  base: 0.2,
  slow: 0.32,
} as const

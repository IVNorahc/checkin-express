/**
 * Recettes de classes partagées par les composants du design system.
 * Elles ne contiennent que des tokens (couleurs, rayons, ombres, durées) :
 * modifier src/styles/tokens.css suffit à faire évoluer tout le système.
 *
 * Utilisables aussi hors composant, ex. pour styler un <a> comme un bouton :
 *   <a href="/register" className={buttonClasses({ variant: 'primary', size: 'lg' })}>…</a>
 */

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/* ── Interaction ──────────────────────────────────────────────────────────── */

export const transition = 'transition duration-base ease-smooth'

export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface'

/* ── Boutons ──────────────────────────────────────────────────────────────── */

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'inverse' | 'glass'
export type ControlSize = 'sm' | 'md' | 'lg'

export const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-fg shadow-sm hover:-translate-y-px hover:bg-primary-dark hover:shadow-primary active:translate-y-0 active:bg-primary-dark disabled:bg-disabled disabled:text-disabled-fg disabled:shadow-none',
  secondary:
    'border border-line-strong bg-surface text-ink shadow-xs hover:border-primary/40 hover:bg-surface-muted disabled:bg-surface-muted disabled:text-disabled-fg disabled:border-line',
  soft: 'bg-primary-soft text-primary hover:bg-primary/15 disabled:bg-disabled disabled:text-disabled-fg',
  ghost: 'text-muted hover:bg-surface-muted hover:text-ink disabled:text-disabled-fg disabled:bg-transparent',
  // Sur fond bleu (panneaux de marque) : bouton blanc, ou translucide
  inverse: 'bg-white text-primary shadow-sm hover:bg-primary-soft disabled:bg-white/60 disabled:text-disabled-fg',
  glass: 'border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 disabled:text-white/50',
  danger:
    'bg-danger text-white shadow-sm hover:-translate-y-px hover:bg-danger/90 active:translate-y-0 disabled:bg-disabled disabled:text-disabled-fg disabled:shadow-none',
}

export const buttonSizes: Record<ControlSize, string> = {
  // 40px de haut sur mobile (cible tactile), 36px à partir de sm
  sm: 'h-10 px-3 text-body-sm gap-1.5 sm:h-9',
  md: 'h-11 px-4 text-body-sm gap-2',
  lg: 'h-12 px-6 text-body gap-2.5',
}

export const iconSizes: Record<ControlSize, number> = { sm: 14, md: 16, lg: 18 }

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
}: { variant?: ButtonVariant; size?: ControlSize; fullWidth?: boolean } = {}): string {
  return cx(
    'inline-flex select-none items-center justify-center whitespace-nowrap rounded-control font-semibold',
    transition,
    'active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed',
    focusRing,
    buttonVariants[variant],
    buttonSizes[size],
    fullWidth && 'w-full',
  )
}

/* ── Champs de saisie ─────────────────────────────────────────────────────── */

export const controlBase = cx(
  'block w-full rounded-control border bg-surface text-ink shadow-xs',
  'placeholder:text-subtle',
  transition,
  'focus:outline-none focus:ring-4',
  'disabled:cursor-not-allowed disabled:border-line disabled:bg-disabled disabled:text-disabled-fg disabled:shadow-none',
)

export const controlStates = {
  default: 'border-line-strong hover:border-primary/40 focus:border-primary focus:ring-primary/15',
  invalid: 'border-danger hover:border-danger focus:border-danger focus:ring-danger/15',
}

export const controlSizes: Record<ControlSize, string> = {
  // text-body (16px) sous sm : iOS zoome sur tout champ < 16px au focus
  sm: 'h-10 px-3 text-body sm:h-9 sm:text-body-sm',
  md: 'h-11 px-3.5 text-body sm:text-body-sm',
  lg: 'h-12 px-4 text-body',
}

/** Attributs ARIA reliant un champ à son aide ou son erreur (cf. <Field>). */
export function fieldAria(id: string, hint?: unknown, error?: unknown) {
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  } as const
}

/* ── Surfaces ─────────────────────────────────────────────────────────────── */

export const surfaceCard = 'rounded-card border border-line bg-surface shadow-sm'
export const surfaceFloating = 'rounded-control border border-line bg-surface shadow-lg'

/* ── Tons sémantiques (badges, notifications, icônes) ─────────────────────── */

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

export const toneSoft: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-muted',
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
}

export const toneSolid: Record<Tone, string> = {
  neutral: 'bg-ink text-white',
  primary: 'bg-primary text-primary-fg',
  success: 'bg-success text-white',
  warning: 'bg-warning text-white',
  danger: 'bg-danger text-white',
  info: 'bg-info text-white',
}

export const toneOutline: Record<Tone, string> = {
  neutral: 'border border-line-strong text-muted',
  primary: 'border border-primary/30 text-primary',
  success: 'border border-success/30 text-success',
  warning: 'border border-warning/30 text-warning',
  danger: 'border border-danger/30 text-danger',
  info: 'border border-info/30 text-info',
}

export const toneDot: Record<Tone, string> = {
  neutral: 'bg-subtle',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
}

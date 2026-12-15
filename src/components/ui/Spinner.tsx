import { cx } from './styles'

type SpinnerProps = {
  /** Diamètre en pixels. */
  size?: number
  className?: string
  /** Texte lu par les lecteurs d'écran. */
  label?: string
}

/** Indicateur de chargement circulaire ; hérite de la couleur du texte (currentColor). */
export default function Spinner({ size = 16, className = '', label }: SpinnerProps) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-hidden={label ? undefined : true}
      className={cx('inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent', className)}
      style={{ width: size, height: size }}
    >
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}

/** Bloc de chargement « squelette » ; dimensionner via className (h-4 w-32…). */
export function Skeleton({ className = '', rounded = 'rounded-md' }: { className?: string; rounded?: string }) {
  return <span aria-hidden className={cx('skeleton block animate-shimmer', rounded, className)} />
}

/** État de chargement centré pour une page ou une carte. */
export function LoadingState({ label = 'Chargement…', className = '' }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cx('flex flex-col items-center justify-center gap-3 py-16 text-muted', className)}>
      <Spinner size={28} className="text-primary" />
      <p className="text-body-sm">{label}</p>
    </div>
  )
}

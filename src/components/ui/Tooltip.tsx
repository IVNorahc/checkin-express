import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import { cx } from './styles'

type TooltipProps = {
  content: ReactNode
  side?: 'top' | 'bottom' | 'left' | 'right'
  /** Un seul élément focusable (bouton, lien, icône cliquable). */
  children: ReactElement<{ 'aria-describedby'?: string }>
  className?: string
}

const SIDES = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'right-full top-1/2 mr-2 -translate-y-1/2',
  right: 'left-full top-1/2 ml-2 -translate-y-1/2',
}

/**
 * Info-bulle légère en CSS : apparaît au survol et au focus clavier,
 * reliée à l'élément par aria-describedby. Pas d'info-bulle au toucher :
 * l'information essentielle ne doit jamais n'être que dans un tooltip.
 */
export default function Tooltip({ content, side = 'top', children, className = '' }: TooltipProps) {
  const id = useId()
  const trigger = isValidElement(children) ? cloneElement(children, { 'aria-describedby': id }) : children
  return (
    <span className="group/tooltip relative inline-flex">
      {trigger}
      <span
        id={id}
        role="tooltip"
        className={cx(
          'pointer-events-none absolute z-[70] w-max max-w-[16rem] rounded-lg bg-ink px-2.5 py-1.5 text-caption font-medium text-white shadow-lg',
          'invisible opacity-0 transition duration-fast ease-smooth',
          'group-hover/tooltip:visible group-hover/tooltip:opacity-100 group-focus-within/tooltip:visible group-focus-within/tooltip:opacity-100',
          SIDES[side],
          className,
        )}
      >
        {content}
      </span>
    </span>
  )
}

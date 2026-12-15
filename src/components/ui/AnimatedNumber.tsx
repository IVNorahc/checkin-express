import { useLayoutEffect, useRef } from 'react'
import { animate, useReducedMotion } from 'framer-motion'
import { motionTokens } from '../../design/tokens'

const defaultFormat = (n: number) => Math.round(n).toLocaleString('fr-FR')

/**
 * Nombre qui s'anime vers sa valeur (0 → valeur au premier affichage,
 * ancienne → nouvelle valeur ensuite, avec un bref repère de couleur).
 *
 * L'animation écrit directement dans le DOM (pas de setState par frame) ;
 * la valeur finale reste lisible par les lecteurs d'écran via un texte masqué.
 * Mouvement réduit : la valeur s'affiche immédiatement.
 */
export default function AnimatedNumber({
  value,
  format = defaultFormat,
  duration = 0.8,
  className = '',
}: {
  value: number
  format?: (n: number) => string
  duration?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef<number | null>(null)
  const reduceMotion = useReducedMotion()

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const from = previous.current ?? 0
    const isUpdate = previous.current !== null && previous.current !== value
    previous.current = value

    if (reduceMotion || from === value) {
      el.textContent = format(value)
      return
    }

    el.textContent = format(from)
    const controls = animate(from, value, {
      duration,
      ease: motionTokens.ease,
      onUpdate: (v) => { el.textContent = format(v) },
    })
    if (isUpdate) {
      el.classList.remove('value-flash')
      void el.offsetWidth // relance l'animation CSS
      el.classList.add('value-flash')
    }
    return () => controls.stop()
  }, [value, format, duration, reduceMotion])

  return (
    <>
      <span ref={ref} aria-hidden className={className} />
      <span className="sr-only">{format(value)}</span>
    </>
  )
}

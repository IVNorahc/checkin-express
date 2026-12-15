import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { motionTokens } from '../../design/tokens'
import { cx, surfaceFloating } from './styles'

export type DropdownItem =
  | { type?: 'item'; label: ReactNode; icon?: LucideIcon; onSelect: () => void; danger?: boolean; disabled?: boolean }
  | { type: 'separator' }

type DropdownProps = {
  /** Contenu du bouton déclencheur (le bouton lui-même est fourni). */
  trigger: ReactNode
  /** Classes du bouton déclencheur, ex. buttonClasses({ variant: 'secondary' }). */
  triggerClassName?: string
  triggerLabel?: string
  items: DropdownItem[]
  align?: 'start' | 'end'
  className?: string
}

const GAP = 8 // écart bouton/menu et marge minimale avec les bords de l'écran

/**
 * Menu déroulant d'actions (motif ARIA « menu button ») :
 * Entrée/Espace/↓ ouvre, ↑↓ naviguent, Échap ferme et rend le focus.
 *
 * Le menu est rendu dans <body> en position fixe : il n'est jamais coupé par
 * un conteneur défilant (tableau) et reste dans l'écran, en s'ouvrant vers le
 * haut quand la place manque en dessous du bouton.
 */
export default function Dropdown({ trigger, triggerClassName = '', triggerLabel, items, align = 'end', className = '' }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' })
  const [up, setUp] = useState(false)

  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const t = triggerRef.current?.getBoundingClientRect()
      const m = menuRef.current
      if (!t || !m) return
      const vw = window.innerWidth
      const vh = window.innerHeight
      const h = m.offsetHeight
      const w = Math.min(m.offsetWidth, vw - GAP * 2)
      const openUp = t.bottom + GAP + h > vh - GAP && t.top - GAP - h >= GAP
      let left = align === 'end' ? t.right - w : t.left
      left = Math.max(GAP, Math.min(left, vw - w - GAP))
      setUp(openUp)
      setPos(openUp ? { left, bottom: vh - t.top + GAP } : { left, top: t.bottom + GAP })
    }
    place()
    // Un défilement ou un redimensionnement ferait décrocher le menu de son bouton : on le ferme.
    const onMove = (e: Event) => { if (!menuRef.current?.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    return () => {
      window.removeEventListener('resize', onMove)
      window.removeEventListener('scroll', onMove, true)
      setPos({ visibility: 'hidden' })
    }
  }, [open, align])

  const focusItem = (index: number) => {
    const els = menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])')
    if (!els || els.length === 0) return
    els[(index + els.length) % els.length].focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    requestAnimationFrame(() => focusItem(0))
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
  }, [open])

  const close = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onMenuKey = (e: KeyboardEvent) => {
    const els = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? [])
    const current = els.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(current + 1) }
    if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(current - 1) }
    if (e.key === 'Home') { e.preventDefault(); focusItem(0) }
    if (e.key === 'End') { e.preventDefault(); focusItem(els.length - 1) }
    if (e.key === 'Escape' || e.key === 'Tab') close()
  }

  return (
    <div ref={rootRef} className={cx('relative inline-block', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={triggerLabel}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true) }
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={menuId}
            role="menu"
            onKeyDown={onMenuKey}
            style={pos}
            initial={{ opacity: 0, y: up ? 4 : -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: up ? 4 : -4, scale: 0.98 }}
            transition={{ duration: motionTokens.fast, ease: motionTokens.ease }}
            className={cx(
              surfaceFloating,
              'fixed z-[85] min-w-[12rem] max-w-[calc(100vw-1rem)] p-1.5',
              // le menu s'ouvre depuis le coin de son bouton
              up
                ? (align === 'end' ? 'origin-bottom-right' : 'origin-bottom-left')
                : (align === 'end' ? 'origin-top-right' : 'origin-top-left'),
            )}
          >
            {items.map((item, i) =>
              item.type === 'separator' ? (
                <div key={`sep-${i}`} role="separator" className="my-1 h-px bg-line" />
              ) : (
                <button
                  key={i}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    item.onSelect()
                    close()
                  }}
                  className={cx(
                    'flex min-h-[2.75rem] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left sm:min-h-0 text-body-sm font-medium outline-none transition-colors duration-fast',
                    item.danger ? 'text-danger hover:bg-danger-soft focus:bg-danger-soft' : 'text-ink hover:bg-surface-muted focus:bg-surface-muted',
                    'disabled:pointer-events-none disabled:text-disabled-fg',
                  )}
                >
                  {item.icon && <item.icon size={16} aria-hidden className={item.danger ? '' : 'text-muted'} />}
                  {item.label}
                </button>
              ),
            )}
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </div>
  )
}

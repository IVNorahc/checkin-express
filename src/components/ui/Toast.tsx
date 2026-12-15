import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle, type LucideIcon } from 'lucide-react'
import { motionTokens } from '../../design/tokens'
import { ToastContext, type ToastApi, type ToastInput, type ToastTone } from './toast-context'
import { cx, focusRing, toneSoft } from './styles'

type ToastItem = ToastInput & { id: number }

const ICONS: Record<ToastTone, LucideIcon> = { success: CheckCircle2, danger: XCircle, warning: AlertTriangle, info: Info }
const ACCENT: Record<ToastTone, string> = { success: 'bg-success', danger: 'bg-danger', warning: 'bg-warning', info: 'bg-info' }

/** Fournit useToast() à toute l'application ; monté une seule fois dans main.tsx. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const show = useCallback(
    (toast: ToastInput) => {
      const id = ++nextId.current
      setToasts((list) => [...list.slice(-3), { ...toast, id }])
      const duration = toast.duration ?? 4500
      if (duration > 0) window.setTimeout(() => dismiss(id), duration)
    },
    [dismiss],
  )

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (title, description) => show({ title, description, tone: 'success' }),
      error: (title, description) => show({ title, description, tone: 'danger' }),
      warning: (title, description) => show({ title, description, tone: 'warning' }),
      info: (title, description) => show({ title, description, tone: 'info' }),
    }),
    [show],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* Au-dessus de la barre d'onglets mobile, en bas à droite sur desktop */}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end lg:bottom-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const tone = t.tone ?? 'info'
            const Icon = ICONS[tone]
            return (
              <motion.div
                key={t.id}
                layout
                role={tone === 'danger' ? 'alert' : 'status'}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, transition: { duration: motionTokens.fast } }}
                transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
                className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-control border border-line bg-surface py-3 pl-4 pr-2 shadow-lg"
              >
                <span aria-hidden className={cx('absolute inset-y-0 left-0 w-1', ACCENT[tone])} />
                <span className={cx('mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full', toneSoft[tone])}>
                  <Icon size={16} aria-hidden />
                </span>
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="text-body-sm font-semibold text-ink">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-caption text-muted">{t.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Fermer la notification"
                  className={cx('rounded-control p-1.5 text-subtle transition-colors hover:bg-surface-muted hover:text-ink', focusRing)}
                >
                  <X size={14} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

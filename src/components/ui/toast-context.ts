import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'danger' | 'warning' | 'info'

export type ToastInput = {
  title: string
  description?: string
  tone?: ToastTone
  /** Durée d'affichage en ms (défaut 4500, 0 = jusqu'à fermeture manuelle). */
  duration?: number
}

export type ToastApi = {
  show: (toast: ToastInput) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  warning: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

/**
 * Affiche une notification éphémère :
 *   const toast = useToast()
 *   toast.success('Fiche enregistrée')
 */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast doit être utilisé sous <ToastProvider>')
  return ctx
}

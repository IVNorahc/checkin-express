import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Lien de réinitialisation du mot de passe : Supabase renvoie vers /reset-password
 * avec `#access_token=…&type=recovery` (ou `#error=…` si le lien a expiré).
 * Le client efface ce fragment en ouvrant la session : on le lit avant sa création.
 */
const initialAuthHash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
export const authRedirect: { isRecovery: boolean; error: string | null; handled: boolean } = {
  isRecovery: initialAuthHash.get('type') === 'recovery',
  /** Passe à true quand /reset-password s'est ouverte (la redirection globale ne se répète pas). */
  handled: false,
  error: initialAuthHash.get('error_description') ?? initialAuthHash.get('error'),
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

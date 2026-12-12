import type { User } from '@supabase/supabase-js'

/**
 * Indique si l'utilisateur est administrateur Percepta.
 *
 * Le drapeau est lu dans `app_metadata`, modifiable uniquement côté serveur
 * (service_role / SQL). Ne JAMAIS utiliser `user_metadata` : l'utilisateur peut
 * le modifier lui-même via `supabase.auth.updateUser({ data })`.
 *
 * Ce contrôle ne sert qu'à l'affichage et aux redirections : la vraie
 * autorisation est appliquée côté serveur (RLS `is_admin_user()` et edge functions).
 */
export function isAdminUser(user: Pick<User, 'app_metadata'> | null | undefined): boolean {
  return user?.app_metadata?.is_admin === true
}

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import BackButton from '../components/BackButton'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, XCircle } from 'lucide-react'
import AuthShell, { AuthCard } from '../components/AuthShell'
import { Button, Spinner } from '../components/ui'
import { motionTokens } from '../design/tokens'

const ConfirmEmail = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const confirmEmail = async () => {

      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const accessToken  = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')

      const tokenHash = searchParams.get('token_hash')
      const token     = searchParams.get('token')
      const queryType = searchParams.get('type')

      try {
        // Cas 1 : access_token dans le hash (Supabase v1 / implicit flow)
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (error) throw error
        }

        // Cas 2 : token_hash dans la query (PKCE flow — Supabase v2)
        else if (tokenHash) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'email',
          })
          if (error) throw error
        }

        // Cas 3 : token classique
        else if (token) {
          const { error } = await supabase.auth.verifyOtp({
            token,
            type: (queryType as any) || 'signup',
            email: searchParams.get('email') || '',
          })
          if (error) throw error
        }

        // Lire la session apres verification
        const { data: { session } } = await supabase.auth.getSession()

        if (!session?.user?.email_confirmed_at) {
          setStatus('error')
          setErrorMsg('Lien de confirmation invalide ou expiré.')
          return
        }

        // Étape suivante : création de l'établissement (démarre l'essai gratuit).
        // /setup-hotel renvoie vers /dashboard si l'hôtel existe déjà.
        setStatus('success')
        setTimeout(() => navigate('/setup-hotel', { replace: true }), 1200)

      } catch (err: any) {
        console.error('[ConfirmEmail] erreur:', err)
        setStatus('error')
        setErrorMsg(err?.message || 'Erreur lors de la confirmation')
      }
    }

    confirmEmail()
  }, [])

  const STATES = {
    loading: { icon: null, tone: 'text-primary bg-primary-soft', title: 'Activation en cours…', text: 'Confirmation de votre email et création de votre espace…' },
    success: { icon: CheckCircle2, tone: 'text-success bg-success-soft', title: 'Compte activé !', text: 'Redirection vers la configuration de votre établissement…' },
    error: { icon: XCircle, tone: 'text-danger bg-danger-soft', title: 'Erreur de confirmation', text: errorMsg },
  } as const
  const current = STATES[(status as keyof typeof STATES)] ?? STATES.loading
  const Icon = current.icon

  return (
    <AuthShell title="Plus qu’une étape." subtitle="Confirmez votre adresse e-mail pour activer votre compte.">
      <AuthCard topSlot={<BackButton />} title="Confirmation de votre email" showLogo={false}>
        <AnimatePresence mode="wait">
          <motion.div
            key={status}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            className="text-center"
            aria-live="polite"
          >
            <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${current.tone}`}>
              {Icon ? <Icon size={30} aria-hidden /> : <Spinner size={28} />}
            </div>
            <h2 className={`text-h3 ${status === 'error' ? 'text-danger' : status === 'success' ? 'text-success' : 'text-ink'}`}>{current.title}</h2>
            <p className="mt-1.5 text-body-sm text-muted">{current.text}</p>
            {status === 'error' && (
              <Button size="lg" fullWidth className="mt-6" onClick={() => (window.location.href = '/login')}>
                Retour à la connexion
              </Button>
            )}
          </motion.div>
        </AnimatePresence>
      </AuthCard>
    </AuthShell>
  )
}

export default ConfirmEmail

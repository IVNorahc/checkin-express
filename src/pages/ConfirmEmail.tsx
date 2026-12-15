import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import BackButton from '../components/BackButton'
import AuthShell from '../components/AuthShell'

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

  return (
    <AuthShell title="Plus qu’une étape." subtitle="Confirmez votre adresse e-mail pour activer votre compte.">
      <div className="flex w-full justify-center">

        <div style={{
          background: '#FFFFFF',
          backdropFilter: 'blur(1px)',
          borderRadius: '20px',
          padding: '32px',
          width: '100%',
          maxWidth: '400px',
          margin: '16px',
          textAlign: 'center',
          boxShadow: '0 10px 30px rgb(var(--color-ink) / 0.08)',
        }}>
          <div style={{ textAlign: 'left' }}>
            <BackButton />
          </div>

          {status === 'loading' && (
            <>
              <div style={{
                width: '60px', height: '60px',
                border: '4px solid rgb(var(--color-line))', borderTop: '4px solid rgb(var(--color-primary))',
                borderRadius: '50%', animation: 'spin 1s linear infinite',
                margin: '0 auto 24px',
              }} />
              <h2 style={{ color: 'rgb(var(--color-ink))', fontWeight: '800', margin: '0 0 8px' }}>
                Activation en cours…
              </h2>
              <p style={{ color: 'rgb(var(--color-muted))', margin: 0 }}>
                Confirmation de votre email et création de votre espace…
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div style={{ fontSize: '60px', marginBottom: '24px' }}>✅</div>
              <h2 style={{ color: 'rgb(var(--color-success))', fontWeight: '800', margin: '0 0 8px' }}>
                Compte activé !
              </h2>
              <p style={{ color: 'rgb(var(--color-success))', margin: 0 }}>
                Redirection vers la configuration de votre établissement…
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <div style={{ fontSize: '60px', marginBottom: '24px' }}>❌</div>
              <h2 style={{ color: 'rgb(var(--color-danger))', fontWeight: '800', margin: '0 0 8px' }}>
                Erreur de confirmation
              </h2>
              <p style={{ color: 'rgb(var(--color-danger))', margin: '0 0 24px' }}>{errorMsg}</p>
              <button
                onClick={() => window.location.href = '/login'}
                style={{
                  background: 'rgb(var(--color-primary))',
                  color: 'white', border: 'none', borderRadius: '12px',
                  padding: '12px 24px', fontSize: '16px', fontWeight: '700',
                  cursor: 'pointer', boxShadow: '0 4px 14px rgb(var(--color-primary) / 0.25)',
                }}
              >
                Retour à la connexion
              </button>
            </>
          )}
        </div>
      </div>
      <style>{`
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>
    </AuthShell>
  )
}

export default ConfirmEmail

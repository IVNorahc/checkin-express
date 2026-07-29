import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import BackButton from '../components/BackButton'

async function createHotelForNewUser(userId: string, hotelName: string): Promise<void> {
  // Vérifier si un hôtel existe déjà pour cet utilisateur
  const { data: existing } = await supabase
    .from('hotels')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (existing) return // Hôtel déjà créé (double-clic sur le lien par exemple)

  const now = new Date()
  const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const { error } = await supabase.from('hotels').insert({
    user_id: userId,
    hotel_name: hotelName,
    subscription_status: 'trial',
    trial_start: now.toISOString(),
    trial_end: trialEnd.toISOString(),
  })

  if (error && error.code !== '23505') {
    // 23505 = unique constraint : hôtel créé entre temps, pas grave
    console.error('[ConfirmEmail] hotel insert error:', error)
  }
}

const ConfirmEmail = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const confirmEmail = async () => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const accessToken = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')

      const tokenHash = searchParams.get('token_hash')
      const token = searchParams.get('token')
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

        // Après vérification (ou si la session PKCE a déjà été échangée automatiquement)
        const { data: { session } } = await supabase.auth.getSession()

        if (!session?.user?.email_confirmed_at) {
          setStatus('error')
          setErrorMsg('Lien de confirmation invalide ou expiré.')
          return
        }

        // Créer l'hôtel automatiquement si un nom est stocké dans les métadonnées
        const hotelName = session.user.user_metadata?.hotel_name as string | undefined
        if (hotelName) {
          await createHotelForNewUser(session.user.id, hotelName)
        }

        setStatus('success')
        setTimeout(() => navigate('/dashboard', { replace: true }), 1200)

      } catch (err: any) {
        console.error('[ConfirmEmail] error:', err)
        setStatus('error')
        setErrorMsg(err?.message || 'Erreur lors de la confirmation')
      }
    }

    confirmEmail()
  }, [])

  return (
    <div className="bg-hotel" style={{ minHeight: '100vh' }}>
      <div className="bg-overlay" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

        <div style={{
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(1px)',
          borderRadius: '20px',
          padding: '32px',
          width: '100%',
          maxWidth: '400px',
          margin: '16px',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(30,58,138,0.15)',
        }}>
          <div style={{ textAlign: 'left' }}>
            <BackButton />
          </div>

          {status === 'loading' && (
            <>
              <div style={{
                width: '60px', height: '60px',
                border: '4px solid #bfdbfe', borderTop: '4px solid #1e3a8a',
                borderRadius: '50%', animation: 'spin 1s linear infinite',
                margin: '0 auto 24px',
              }} />
              <h2 style={{ color: '#1e3a8a', fontWeight: '800', margin: '0 0 8px' }}>
                Activation en cours…
              </h2>
              <p style={{ color: '#64748b', margin: 0 }}>
                Confirmation de votre email et création de votre espace…
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div style={{ fontSize: '60px', marginBottom: '24px' }}>✅</div>
              <h2 style={{ color: '#16a34a', fontWeight: '800', margin: '0 0 8px' }}>
                Compte activé !
              </h2>
              <p style={{ color: '#16a34a', margin: 0 }}>
                Redirection vers votre tableau de bord…
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <div style={{ fontSize: '60px', marginBottom: '24px' }}>❌</div>
              <h2 style={{ color: '#dc2626', fontWeight: '800', margin: '0 0 8px' }}>
                Erreur de confirmation
              </h2>
              <p style={{ color: '#dc2626', margin: '0 0 24px' }}>{errorMsg}</p>
              <button
                onClick={() => window.location.href = '/login'}
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)',
                  color: 'white', border: 'none', borderRadius: '10px',
                  padding: '12px 24px', fontSize: '16px', fontWeight: '700',
                  cursor: 'pointer', boxShadow: '0 4px 16px rgba(30,58,138,0.3)',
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
    </div>
  )
}

export default ConfirmEmail

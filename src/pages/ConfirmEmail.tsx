import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import BackButton from '../components/BackButton'

// Fallback client-side: cree l'hotel si le trigger PostgreSQL ne l'a pas fait
// (hotel_name stocke dans user_metadata au moment du signUp)
async function ensureHotelExists(userId: string, hotelName: string): Promise<void> {
  console.log('[ConfirmEmail] ensureHotelExists — userId:', userId, '| hotelName:', hotelName)

  // Verifier si le trigger a deja cree l'hotel
  const { data: existing, error: lookupErr } = await supabase
    .from('hotels')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (lookupErr) {
    console.warn('[ConfirmEmail] lookup error (non-bloquant):', lookupErr.message)
  }

  if (existing) {
    console.log('[ConfirmEmail] hotel deja existant (cree par trigger) — id:', existing.id)
    return
  }

  console.log('[ConfirmEmail] hotel absent — creation fallback client-side')

  const now = new Date()
  const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const { data: created, error: insertErr } = await supabase
    .from('hotels')
    .insert({
      user_id: userId,
      hotel_name: hotelName,
      subscription_status: 'trial',
      trial_start: now.toISOString(),
      trial_end: trialEnd.toISOString(),
    })
    .select('id')
    .single()

  if (insertErr) {
    if (insertErr.code === '23505') {
      // Unique constraint: cree entre temps (race condition), pas grave
      console.log('[ConfirmEmail] hotel cree en parallele (23505), OK')
    } else {
      console.error('[ConfirmEmail] echec creation hotel:', insertErr.code, insertErr.message)
    }
  } else {
    console.log('[ConfirmEmail] hotel cree en fallback — id:', created?.id)
  }
}

const ConfirmEmail = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const confirmEmail = async () => {
      console.log('[ConfirmEmail] debut de confirmation — hash:', window.location.hash.slice(0, 40), '| search:', window.location.search.slice(0, 80))

      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const accessToken  = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')

      const tokenHash = searchParams.get('token_hash')
      const token     = searchParams.get('token')
      const queryType = searchParams.get('type')

      try {
        // Cas 1 : access_token dans le hash (Supabase v1 / implicit flow)
        if (accessToken && refreshToken) {
          console.log('[ConfirmEmail] cas 1 : setSession via hash tokens')
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (error) throw error
        }

        // Cas 2 : token_hash dans la query (PKCE flow — Supabase v2)
        else if (tokenHash) {
          console.log('[ConfirmEmail] cas 2 : verifyOtp via token_hash')
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'email',
          })
          if (error) throw error
        }

        // Cas 3 : token classique
        else if (token) {
          console.log('[ConfirmEmail] cas 3 : verifyOtp via token classique')
          const { error } = await supabase.auth.verifyOtp({
            token,
            type: (queryType as any) || 'signup',
            email: searchParams.get('email') || '',
          })
          if (error) throw error
        }

        // Lire la session apres verification
        const { data: { session } } = await supabase.auth.getSession()
        console.log('[ConfirmEmail] session apres verification — user.id:', session?.user?.id ?? 'null', '| email_confirmed_at:', session?.user?.email_confirmed_at ?? 'null')

        if (!session?.user?.email_confirmed_at) {
          setStatus('error')
          setErrorMsg('Lien de confirmation invalide ou expiré.')
          return
        }

        // Le trigger PostgreSQL a deja cree l'hotel.
        // ensureHotelExists sert de filet de securite si le trigger n'est pas installe.
        const hotelName = session.user.user_metadata?.hotel_name as string | undefined
        console.log('[ConfirmEmail] hotel_name dans metadata:', hotelName ?? '(absent)')

        if (hotelName) {
          await ensureHotelExists(session.user.id, hotelName)
        } else {
          console.warn('[ConfirmEmail] pas de hotel_name en metadata — l\'hotel devra etre cree manuellement')
        }

        console.log('[ConfirmEmail] succes — redirection vers /dashboard dans 1200ms')
        setStatus('success')
        setTimeout(() => navigate('/dashboard', { replace: true }), 1200)

      } catch (err: any) {
        console.error('[ConfirmEmail] erreur:', err)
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

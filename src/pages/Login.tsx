import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { motion } from 'framer-motion'
import { theme } from '../theme'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [mfaStep, setMfaStep]         = useState<'none' | 'verify'>('none')
  const [mfaCode, setMfaCode]         = useState('')
  const [mfaFactorId, setMfaFactorId] = useState('')
  const [mfaChallengeId, setMfaChallengeId] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setFeedback(null)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      let errorMessage = 'Email ou mot de passe incorrect'
      if (error.message?.includes('Invalid login credentials')) {
        errorMessage = 'Email ou mot de passe incorrect'
      } else if (error.message?.includes('User not found')) {
        errorMessage = 'Ce compte n\'existe pas ou a été supprimé'
      } else if (error.message?.includes('Email not confirmed')) {
        errorMessage = 'Veuillez d\'abord confirmer votre email avant de vous connecter'
      } else if (error.status === 400) {
        errorMessage = 'Identifiants invalides. Vérifiez votre email et mot de passe.'
      } else if (error.status === 422) {
        errorMessage = 'Ce compte a été désactivé ou supprimé. Contactez le support.'
      }
      setFeedback({ type: 'error', text: errorMessage })
      setIsLoading(false)
      return
    }

    if (data.session && !data.session.user.email_confirmed_at) {
      setFeedback({ type: 'error', text: 'Veuillez d\'abord confirmer votre email avant de vous connecter.' })
      setIsLoading(false)
      return
    }

    if (data.session && data.session.user.email_confirmed_at) {
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2') {
        const { data: factors } = await supabase.auth.mfa.listFactors()
        const totpFactor = factors?.totp?.find(f => f.status === 'verified')
        if (totpFactor) {
          const { data: challenge, error: challengeErr } = await supabase.auth.mfa.challenge({ factorId: totpFactor.id })
          if (!challengeErr && challenge) {
            setMfaFactorId(totpFactor.id)
            setMfaChallengeId(challenge.id)
            setMfaStep('verify')
            setIsLoading(false)
            return
          }
        }
      }
      const isAdmin = data.session.user.user_metadata?.is_admin === true
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
      setIsLoading(false)
      return
    }

    setIsLoading(false)
  }

  const handleResendConfirmation = async () => {
    if (!email) {
      setFeedback({ type: 'error', text: 'Veuillez d\'abord entrer votre adresse email.' })
      return
    }
    setIsLoading(true)
    setFeedback(null)
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email })
      if (error) {
        setFeedback({ type: 'error', text: 'Impossible d\'envoyer l\'email de confirmation.' })
      } else {
        setFeedback({ type: 'success', text: `Email de confirmation renvoyé à ${email}. Vérifiez votre boîte de réception.` })
      }
    } catch {
      setFeedback({ type: 'error', text: 'Une erreur est survenue.' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (mfaCode.length !== 6) {
      setFeedback({ type: 'error', text: 'Le code doit contenir 6 chiffres.' })
      return
    }
    setIsLoading(true)
    setFeedback(null)

    const { error } = await supabase.auth.mfa.verify({
      factorId: mfaFactorId,
      challengeId: mfaChallengeId,
      code: mfaCode,
    })

    if (error) {
      setFeedback({ type: 'error', text: 'Code incorrect ou expiré. Réessayez.' })
      const { data: newChallenge } = await supabase.auth.mfa.challenge({ factorId: mfaFactorId })
      if (newChallenge) setMfaChallengeId(newChallenge.id)
      setMfaCode('')
      setIsLoading(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    const isAdmin = user?.user_metadata?.is_admin === true
    navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    setIsLoading(false)
  }

  const inputStyle: React.CSSProperties = {
    background: '#FFFFFF',
    border: `1.5px solid ${theme.colors.border}`,
    borderRadius: theme.radius.sm,
    padding: '12px 16px',
    fontSize: '15px',
    color: theme.colors.textDark,
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
    height: '48px',
  }

  return (
    <div className="bg-hotel" style={{ minHeight: '100vh' }}>
      <div className="bg-overlay" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, rgba(253,246,234,0.92), rgba(6,78,59,0.08))' }}>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{
            background: 'rgba(255,255,255,0.97)',
            backdropFilter: 'blur(1px)',
            borderRadius: theme.radius.lg,
            padding: '24px',
            width: '100%',
            margin: '16px',
            maxWidth: '420px',
            boxShadow: `0 20px 60px rgba(6,78,59,0.15)`,
            border: `1px solid rgba(6,78,59,0.12)`,
          }}
          className="sm:p-8 sm:mx-auto sm:max-w-md"
        >

          <div className="flex flex-col items-center mb-4">
            <motion.img
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              src="/percepta-logo.png"
              alt="Check-in Express by Percepta"
              className="h-24 w-auto object-contain mx-auto mb-2"
            />
          </div>

          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <h1 style={{ color: theme.colors.primary, fontSize: '26px', fontWeight: '800', margin: '0 0 4px' }}>
              Check-in Express
            </h1>
            <p style={{ color: theme.colors.accent, fontSize: '14px', margin: 0, fontWeight: '500' }}>
              by Percepta
            </p>
            <p style={{
              color: theme.colors.textMuted,
              fontSize: '13px',
              margin: '8px 0 0',
              padding: '8px 16px',
              background: 'rgba(6,78,59,0.06)',
              borderRadius: '20px',
              display: 'inline-block',
            }}>
              ⚡ Check-in en 30 secondes chrono
            </p>
          </div>

          {mfaStep === 'none' ? (
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '16px' }}>
                <input
                  type="email"
                  placeholder="Email de l'hôtel"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = theme.colors.primary; e.target.style.boxShadow = `0 0 0 3px rgba(6,78,59,0.12)` }}
                  onBlur={(e) => { e.target.style.borderColor = theme.colors.border; e.target.style.boxShadow = 'none' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <input
                  type="password"
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = theme.colors.primary; e.target.style.boxShadow = `0 0 0 3px rgba(6,78,59,0.12)` }}
                  onBlur={(e) => { e.target.style.borderColor = theme.colors.border; e.target.style.boxShadow = 'none' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: theme.colors.textMuted, cursor: 'pointer', marginBottom: '24px' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ width: '16px', height: '16px', borderRadius: '4px', border: `1px solid ${theme.colors.border}`, backgroundColor: 'white' }}
                />
                Se souvenir de moi
              </label>

              <button
                type="submit"
                disabled={isLoading}
                style={{
                  background: theme.gradients.button,
                  color: theme.colors.cream,
                  borderRadius: theme.radius.sm,
                  padding: '14px',
                  fontWeight: '700',
                  boxShadow: `0 4px 16px rgba(6,78,59,0.30)`,
                  width: '100%',
                  border: 'none',
                  fontSize: '15px',
                  cursor: 'pointer',
                  height: '48px',
                  transition: 'all 0.12s ease',
                }}
              >
                {isLoading ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <span style={{ display: 'inline-block', width: '16px', height: '16px', border: `2px solid ${theme.colors.cream}`, borderTop: '2px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    Connexion...
                  </span>
                ) : 'Se connecter'}
              </button>
            </form>
          ) : (
            <>
              <p style={{ textAlign: 'center', color: theme.colors.textMuted, fontSize: '14px', marginBottom: '20px', lineHeight: '1.6' }}>
                🔐 Entrez le code à 6 chiffres généré par <strong>Google Authenticator</strong> ou <strong>Authy</strong>.
              </p>
              <form onSubmit={handleMfaVerify}>
                <div style={{ marginBottom: '16px' }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="000000"
                    value={mfaCode}
                    onChange={e => setMfaCode(e.target.value.replace(/\D/g, ''))}
                    autoFocus
                    style={{ ...inputStyle, fontSize: '28px', letterSpacing: '0.4em', textAlign: 'center', height: '64px' }}
                    onFocus={e => { e.target.style.borderColor = theme.colors.primary; e.target.style.boxShadow = `0 0 0 3px rgba(6,78,59,0.12)` }}
                    onBlur={e => { e.target.style.borderColor = theme.colors.border; e.target.style.boxShadow = 'none' }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || mfaCode.length !== 6}
                  style={{
                    background: isLoading || mfaCode.length !== 6 ? '#94a3b8' : theme.gradients.button,
                    color: theme.colors.cream,
                    borderRadius: theme.radius.sm,
                    padding: '14px',
                    fontWeight: '700',
                    width: '100%',
                    border: 'none',
                    fontSize: '15px',
                    cursor: isLoading || mfaCode.length !== 6 ? 'not-allowed' : 'pointer',
                    height: '48px',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {isLoading ? 'Vérification...' : 'Vérifier le code'}
                </button>
              </form>
            </>
          )}

          {feedback && (
            <p style={{ marginTop: '16px', fontSize: '14px', textAlign: 'center', color: feedback.type === 'success' ? '#166534' : '#dc2626', marginBottom: '12px' }}>
              {feedback.text}
            </p>
          )}

          {mfaStep === 'none' && feedback?.type === 'error' && feedback.text.includes('confirmer votre email') && (
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={isLoading}
              style={{
                background: 'transparent',
                color: theme.colors.primary,
                border: `1px solid ${theme.colors.primary}`,
                borderRadius: '8px',
                padding: '8px 16px',
                fontSize: '13px',
                cursor: 'pointer',
                width: '100%',
                marginTop: '8px',
                transition: 'all 0.12s ease',
              }}
            >
              {isLoading ? 'Envoi en cours...' : 'Renvoyer l\'email de confirmation'}
            </button>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px', paddingTop: '16px', borderTop: `1px solid ${theme.colors.border}` }}>
            <span style={{ color: theme.colors.textMuted, fontSize: '12px' }}>🔒 Sécurisé</span>
            <span style={{ color: theme.colors.textMuted, fontSize: '12px' }}>🇪🇺 RGPD</span>
            <span style={{ color: theme.colors.textMuted, fontSize: '12px' }}>⚡ Rapide</span>
          </div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <a href="/" style={{ color: '#94a3b8', fontSize: '12px', textDecoration: 'none' }}
              onMouseEnter={e => (e.currentTarget.style.color = theme.colors.primary)}
              onMouseLeave={e => (e.currentTarget.style.color = '#94a3b8')}>
              ← Retour à l'accueil
            </a>
          </div>

        </motion.div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

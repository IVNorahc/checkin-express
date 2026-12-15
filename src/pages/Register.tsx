import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import AuthShell from '../components/AuthShell'

export default function Register() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFeedback(null)

    if (password !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Les mots de passe ne correspondent pas.' })
      return
    }
    if (password.length < 8) {
      setFeedback({ type: 'error', text: 'Le mot de passe doit contenir au moins 8 caractères.' })
      return
    }
    if (!/[A-Z]/.test(password)) {
      setFeedback({ type: 'error', text: 'Le mot de passe doit contenir au moins une lettre majuscule.' })
      return
    }
    if (!/[0-9]/.test(password)) {
      setFeedback({ type: 'error', text: 'Le mot de passe doit contenir au moins un chiffre.' })
      return
    }
    if (!acceptedTerms) {
      setFeedback({ type: 'error', text: 'Vous devez accepter les CGU et la politique de confidentialité.' })
      return
    }

    setIsLoading(true)
    // Après confirmation de l'email (/confirm-email), l'utilisateur crée son
    // établissement sur /setup-hotel : l'essai gratuit de 7 jours démarre alors.
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/confirm-email` },
    })
    setIsLoading(false)

    if (error) {
      const text = /already registered|already exists/i.test(error.message)
        ? 'Un compte existe déjà avec cet email. Connectez-vous.'
        : error.message
      setFeedback({ type: 'error', text })
      return
    }

    // Confirmation email désactivée côté Supabase : session immédiate
    if (data.session) {
      navigate('/setup-hotel', { replace: true })
      return
    }

    setShowConfirmation(true)
  }

  const inputStyle: React.CSSProperties = {
    background: '#FFFFFF',
    border: '1.5px solid rgb(var(--color-line))',
    borderRadius: '12px',
    padding: '12px 16px',
    fontSize: '15px',
    color: 'rgb(var(--color-ink))',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  }

  return (
    <AuthShell title="Essayez gratuitement pendant 7 jours." subtitle="Sans carte bancaire. Votre hôtel est opérationnel en quelques minutes.">
      <div className="flex w-full justify-center">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{
            background: '#FFFFFF',
            backdropFilter: 'blur(1px)',
            borderRadius: '20px',
            padding: '24px',
            width: '100%',
            margin: '16px',
            maxWidth: '420px',
            boxShadow: '0 10px 30px rgb(var(--color-ink) / 0.08)',
            border: '1px solid rgb(var(--color-line))',
          }}
          className="sm:p-8 sm:mx-auto sm:max-w-md"
        >
          <div className="flex flex-col items-center mb-4">
            <motion.img
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              src="/percepta-logo.png"
              alt="Check-in Express by Percepta"
              className="h-24 w-auto object-contain mx-auto mb-2"
            />
          </div>

          {showConfirmation ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              style={{ textAlign: 'center' }}
            >
              <div style={{
                width: '80px', height: '80px',
                backgroundColor: 'rgb(var(--color-success) / 0.1)',
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 24px',
              }}>
                <svg style={{ width: '40px', height: '40px', color: 'rgb(var(--color-success))' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 style={{ color: 'rgb(var(--color-ink))', fontSize: '24px', fontWeight: '700', marginBottom: '16px' }}>
                Email de confirmation envoyé !
              </h2>
              <p style={{ color: 'rgb(var(--color-muted))', fontSize: '16px', marginBottom: '24px', lineHeight: '1.5' }}>
                Un email de confirmation a été envoyé à <strong>{email}</strong>.<br />
                Cliquez sur le lien pour activer votre compte et démarrer votre essai gratuit de 7 jours.
              </p>
              <div style={{
                background: 'rgb(var(--color-primary) / 0.1)', border: '1px solid rgb(var(--color-primary) / 0.2)',
                borderRadius: '12px', padding: '16px', marginBottom: '24px',
              }}>
                <p style={{ color: 'rgb(var(--color-ink))', fontSize: '14px', margin: 0, textAlign: 'left' }}>
                  📧 Vérifiez votre boîte de réception<br />
                  ⏰ Le lien est valable 24 heures<br />
                  🔄 Pensez à vérifier vos spams
                </p>
              </div>
              <motion.button
                onClick={() => navigate('/login')}
                whileHover={{ scale: 1.03, transition: { duration: 0.12 } }}
                whileTap={{ scale: 0.97 }}
                style={{
                  background: 'rgb(var(--color-primary))',
                  color: 'white', borderRadius: '12px', padding: '14px 24px',
                  fontWeight: '700', boxShadow: '0 4px 14px rgb(var(--color-primary) / 0.25)',
                  border: 'none', fontSize: '15px', cursor: 'pointer', width: '100%',
                }}
              >
                Retour à la connexion
              </motion.button>
            </motion.div>
          ) : (
            <>
              <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                <h1 style={{ color: 'rgb(var(--color-ink))', fontSize: '26px', fontWeight: '800', margin: '0 0 4px' }}>
                  Check-in Express
                </h1>
                <p style={{ color: 'rgb(var(--color-primary))', fontSize: '14px', margin: 0, fontWeight: '500' }}>
                  Créer votre compte
                </p>
                <p style={{ color: 'rgb(var(--color-muted))', fontSize: '13px', margin: '8px 0 0' }}>
                  Essai gratuit 7 jours · Sans carte bancaire
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.1, ease: 'easeOut' }} style={{ marginBottom: '14px' }}>
                  <input
                    type="email"
                    placeholder="Email professionnel"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'rgb(var(--color-primary))' }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgb(var(--color-line))' }}
                  />
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.15, ease: 'easeOut' }} style={{ marginBottom: '14px' }}>
                  <input
                    type="password"
                    placeholder="Mot de passe (min. 8 caractères)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'rgb(var(--color-primary))' }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgb(var(--color-line))' }}
                  />
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.2, ease: 'easeOut' }} style={{ marginBottom: '16px' }}>
                  <input
                    type="password"
                    placeholder="Confirmer le mot de passe"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'rgb(var(--color-primary))' }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgb(var(--color-line))' }}
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.25, ease: 'easeOut' }}
                  style={{
                    marginBottom: '16px', padding: '12px 14px',
                    background: acceptedTerms ? 'rgb(var(--color-success) / 0.06)' : '#FFFFFF',
                    border: `1.5px solid ${acceptedTerms ? 'rgb(var(--color-success) / 0.3)' : 'rgb(var(--color-line))'}`,
                    borderRadius: '12px',
                  }}
                >
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      style={{ marginTop: '2px', width: '16px', height: '16px', accentColor: 'rgb(var(--color-primary))', flexShrink: 0, cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '13px', color: 'rgb(var(--color-ink))', lineHeight: '1.4' }}>
                      J'ai lu et j'accepte les{' '}
                      <a href="/cgu" target="_blank" rel="noopener noreferrer" style={{ color: 'rgb(var(--color-ink))', fontWeight: '600', textDecoration: 'underline' }} onClick={(e) => e.stopPropagation()}>CGU</a>
                      {' '}et la{' '}
                      <a href="/confidentialite" target="_blank" rel="noopener noreferrer" style={{ color: 'rgb(var(--color-ink))', fontWeight: '600', textDecoration: 'underline' }} onClick={(e) => e.stopPropagation()}>Politique de Confidentialité</a>.
                    </span>
                  </label>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: 0.3, ease: 'easeOut' }}>
                  <motion.button
                    type="submit"
                    disabled={isLoading || !acceptedTerms}
                    whileHover={!isLoading && acceptedTerms ? { scale: 1.03, transition: { duration: 0.12 } } : {}}
                    whileTap={!isLoading && acceptedTerms ? { scale: 0.97 } : {}}
                    style={{
                      background: (!acceptedTerms || isLoading) ? 'rgb(var(--color-muted))' : 'rgb(var(--color-primary))',
                      color: 'white', borderRadius: '12px', padding: '14px',
                      fontWeight: '700',
                      boxShadow: (!acceptedTerms || isLoading) ? 'none' : '0 4px 14px rgb(var(--color-primary) / 0.25)',
                      width: '100%', border: 'none', fontSize: '15px',
                      cursor: (!acceptedTerms || isLoading) ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isLoading ? (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid white', borderTop: '2px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                        Création...
                      </span>
                    ) : "Commencer l'essai gratuit — 7 jours offerts"}
                  </motion.button>
                </motion.div>
              </form>

              {feedback && (
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  style={{ marginTop: '12px', fontSize: '14px', textAlign: 'center', color: feedback.type === 'success' ? 'rgb(var(--color-success))' : 'rgb(var(--color-danger))' }}
                >
                  {feedback.text}
                </motion.p>
              )}

              <div style={{
                background: 'rgb(var(--color-success) / 0.08)', border: '1px solid rgb(var(--color-success) / 0.2)',
                borderRadius: '12px', padding: '10px 16px', marginTop: '16px', textAlign: 'center',
              }}>
                <p style={{ color: 'rgb(var(--color-success))', fontSize: '12px', margin: 0 }}>
                  ✅ 7 jours d'essai gratuit &nbsp;·&nbsp; ✅ Aucune carte requise &nbsp;·&nbsp; ✅ Annulation à tout moment
                </p>
              </div>
            </>
          )}

          <div style={{ textAlign: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgb(var(--color-line))' }}>
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{ background: 'none', border: 'none', color: 'rgb(var(--color-primary))', fontWeight: '600', fontSize: '14px', cursor: 'pointer' }}
            >
              Déjà un compte ? Se connecter
            </button>
          </div>
        </motion.div>
      </div>

      <style>{`
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>
    </AuthShell>
  )
}

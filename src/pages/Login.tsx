import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { isAdminUser } from '../utils/isAdmin'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Eye, EyeOff, Lock, Mail, Send, ShieldCheck } from 'lucide-react'
import AuthShell, { AuthCard, TrustRow } from '../components/AuthShell'
import { Alert, Button, Checkbox, Input } from '../components/ui'
import { motionTokens } from '../design/tokens'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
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

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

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
      setFeedback({
        type: 'error',
        text: 'Veuillez d\'abord confirmer votre email avant de vous connecter.'
      })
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

      const isAdmin = isAdminUser(data.session.user)
      if (isAdmin) {
        navigate('/admin', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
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
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email
      })

      if (error) {
        setFeedback({ type: 'error', text: 'Impossible d\'envoyer l\'email de confirmation.' })
      } else {
        setFeedback({
          type: 'success',
          text: `Email de confirmation renvoyé à ${email}. Vérifiez votre boîte de réception.`
        })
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
    const isAdmin = isAdminUser(user)
    navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    setIsLoading(false)
  }

  const showResend = mfaStep === 'none' && feedback?.type === 'error' && feedback.text.includes('confirmer votre email')

  return (
    <AuthShell title="Vos check-ins en 30 secondes." subtitle="Scannez, vérifiez, transmettez : tout l’enregistrement hôtelier au même endroit.">
      <AuthCard
        title={mfaStep === 'none' ? 'Bon retour' : 'Vérification en deux étapes'}
        subtitle={mfaStep === 'none' ? 'Connectez-vous à votre espace Check-in Express' : 'Sécurité renforcée de votre compte'}
        footer={
          <div className="space-y-4">
            <TrustRow />
            <p className="text-body-sm text-muted">
              Pas encore de compte ?{' '}
              <button type="button" onClick={() => navigate('/register')} className="inline-flex min-h-[2.5rem] items-center font-semibold text-primary hover:text-primary-dark sm:min-h-0">
                Créer un compte
              </button>
            </p>
          </div>
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          {mfaStep === 'none' ? (
            <motion.form
              key="login"
              onSubmit={handleLogin}
              className="space-y-4"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            >
              <Input
                label="Email de l’hôtel"
                type="email"
                autoComplete="email"
                placeholder="reception@monhotel.com"
                leftIcon={Mail}
                size="lg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Mot de passe"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                leftIcon={Lock}
                size="lg"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="rounded-lg p-2 text-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <Checkbox label="Se souvenir de moi" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                <button
                  type="button"
                  onClick={() => navigate('/reset-password')}
                  className="inline-flex min-h-[2.5rem] items-center text-body-sm font-semibold text-primary hover:text-primary-dark sm:min-h-0"
                >
                  Mot de passe oublié ?
                </button>
              </div>
              <Button type="submit" size="lg" fullWidth loading={isLoading} iconRight={isLoading ? undefined : ArrowRight}>
                {isLoading ? 'Connexion…' : 'Se connecter'}
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="mfa"
              onSubmit={handleMfaVerify}
              className="space-y-4"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            >
              <div className="flex items-start gap-3 rounded-control bg-primary-soft px-4 py-3 text-body-sm text-ink">
                <ShieldCheck size={18} className="mt-0.5 flex-shrink-0 text-primary" aria-hidden />
                <p>
                  Entrez le code à 6 chiffres généré par <strong>Google Authenticator</strong> ou <strong>Authy</strong>.
                </p>
              </div>
              <Input
                label="Code de vérification"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoComplete="one-time-code"
                placeholder="000000"
                size="lg"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
                className="h-14 text-center font-display text-2xl tracking-[0.4em]"
              />
              <Button type="submit" size="lg" fullWidth loading={isLoading} disabled={mfaCode.length !== 6}>
                {isLoading ? 'Vérification…' : 'Vérifier le code'}
              </Button>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: motionTokens.base }}
              className="overflow-hidden"
            >
              <Alert tone={feedback.type === 'success' ? 'success' : 'danger'} className="mt-4">
                {feedback.text}
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {showResend && (
          <Button variant="secondary" fullWidth icon={Send} loading={isLoading} onClick={handleResendConfirmation} className="mt-3">
            {isLoading ? 'Envoi en cours…' : 'Renvoyer l’email de confirmation'}
          </Button>
        )}
      </AuthCard>
    </AuthShell>
  )
}

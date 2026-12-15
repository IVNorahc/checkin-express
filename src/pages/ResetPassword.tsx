import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Circle, Eye, EyeOff, KeyRound, Lock, Mail, MailCheck } from 'lucide-react'
import { authRedirect, supabase } from '../lib/supabase'
import { isAdminUser } from '../utils/isAdmin'
import AuthShell, { AuthCard } from '../components/AuthShell'
import { Alert, Button, Input, LoadingState } from '../components/ui'
import { motionTokens } from '../design/tokens'

type Step = 'checking' | 'request' | 'sent' | 'update' | 'done'

/**
 * Mot de passe oublié, en deux temps :
 *  1. sans lien de récupération : saisie de l'email → envoi du lien (resetPasswordForEmail) ;
 *  2. ouverte depuis le lien reçu (session de récupération) : choix du nouveau mot de passe (updateUser).
 */
export default function ResetPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(authRedirect.isRecovery ? 'checking' : 'request')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(
    authRedirect.error ? 'Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau ci-dessous.' : null,
  )

  useEffect(() => {
    authRedirect.handled = true // la redirection globale vers cette page ne se redéclenche plus
    // L'évènement peut aussi arriver après le montage de la page.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setStep('update')
    })
    if (authRedirect.isRecovery) {
      void supabase.auth.getSession().then(({ data }) => {
        if (data.session) setStep('update')
        else {
          setError('Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau ci-dessous.')
          setStep('request')
        }
      })
    }
    return () => sub.subscription.unsubscribe()
  }, [])

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setIsLoading(false)
    // Limite d'envoi atteinte : on le signale. Sinon, message identique que le compte existe ou non.
    if (err && err.status === 429) {
      setError('Trop de demandes. Patientez quelques minutes avant de réessayer.')
      return
    }
    setStep('sent')
  }

  const rules = [
    { ok: password.length >= 8, label: '8 caractères minimum' },
    { ok: /[A-Z]/.test(password), label: 'Une majuscule' },
    { ok: /[0-9]/.test(password), label: 'Un chiffre' },
  ]

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!rules.every((r) => r.ok)) {
      setError('Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.')
      return
    }
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    setIsLoading(true)
    const { data, error: err } = await supabase.auth.updateUser({ password })
    setIsLoading(false)
    if (err) {
      setError(
        /different from the old|same password/i.test(err.message)
          ? 'Le nouveau mot de passe doit être différent de l’ancien.'
          : /aal2|assurance/i.test(err.message)
            ? 'La double authentification est activée sur ce compte : connectez-vous puis changez le mot de passe depuis Paramètres.'
            : 'Impossible de mettre à jour le mot de passe. Le lien a peut-être expiré : demandez-en un nouveau.',
      )
      return
    }
    setStep('done')
    window.setTimeout(() => navigate(isAdminUser(data.user) ? '/admin' : '/dashboard', { replace: true }), 1800)
  }

  const titles: Record<Step, { title: string; subtitle?: string }> = {
    checking: { title: 'Vérification du lien' },
    request: { title: 'Mot de passe oublié', subtitle: 'Recevez un lien pour choisir un nouveau mot de passe' },
    sent: { title: 'Vérifiez votre boîte mail' },
    update: { title: 'Nouveau mot de passe', subtitle: 'Choisissez un mot de passe sûr pour votre compte' },
    done: { title: 'Mot de passe modifié' },
  }

  return (
    <AuthShell title="Retrouvez l’accès à votre espace." subtitle="Un lien sécurisé vous est envoyé par email pour définir un nouveau mot de passe.">
      <AuthCard
        title={titles[step].title}
        subtitle={titles[step].subtitle}
        footer={
          step !== 'done' && (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex min-h-[2.5rem] items-center gap-1.5 text-body-sm font-semibold text-primary hover:text-primary-dark sm:min-h-0"
            >
              <ArrowLeft size={15} aria-hidden /> Retour à la connexion
            </button>
          )
        }
      >
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}

        <AnimatePresence mode="wait" initial={false}>
          {step === 'checking' && (
            <motion.div key="checking" exit={{ opacity: 0 }}>
              <LoadingState label="Vérification du lien…" className="py-8" />
            </motion.div>
          )}

          {step === 'request' && (
            <motion.form
              key="request"
              onSubmit={handleRequest}
              className="space-y-4"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            >
              <Input
                label="Email du compte"
                type="email"
                autoComplete="email"
                placeholder="reception@monhotel.com"
                leftIcon={Mail}
                size="lg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" size="lg" fullWidth loading={isLoading} disabled={!email.trim()}>
                {isLoading ? 'Envoi…' : 'Envoyer le lien'}
              </Button>
            </motion.form>
          )}

          {step === 'sent' && (
            <motion.div
              key="sent"
              className="text-center"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success">
                <MailCheck size={30} aria-hidden />
              </div>
              <p className="text-body-sm text-muted">
                Si un compte existe pour <strong className="text-ink">{email.trim().toLowerCase()}</strong>, un email contenant
                un lien de réinitialisation vient de lui être envoyé. Pensez à vérifier vos spams.
              </p>
              <Button variant="secondary" size="lg" fullWidth className="mt-6" onClick={() => { setStep('request'); setError(null) }}>
                Renvoyer un lien
              </Button>
            </motion.div>
          )}

          {step === 'update' && (
            <motion.form
              key="update"
              onSubmit={handleUpdate}
              className="space-y-4"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            >
              <div className="space-y-2">
                <Input
                  label="Nouveau mot de passe"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  leftIcon={Lock}
                  size="lg"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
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
                <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Exigences du mot de passe">
                  {rules.map((r) => (
                    <li key={r.label} className={`inline-flex items-center gap-1.5 text-caption transition-colors ${r.ok ? 'text-success' : 'text-subtle'}`}>
                      {r.ok ? <Check size={12} aria-hidden /> : <Circle size={10} aria-hidden />}
                      {r.label}
                    </li>
                  ))}
                </ul>
              </div>
              <Input
                label="Confirmer le mot de passe"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                leftIcon={Lock}
                size="lg"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                error={confirmPassword && password !== confirmPassword ? 'Les mots de passe ne correspondent pas.' : undefined}
              />
              <Button type="submit" size="lg" fullWidth icon={KeyRound} loading={isLoading}>
                {isLoading ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
              </Button>
            </motion.form>
          )}

          {step === 'done' && (
            <motion.div
              key="done"
              role="status"
              className="text-center"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success">
                <Check size={30} aria-hidden />
              </div>
              <p className="text-body-sm text-muted">Votre nouveau mot de passe est enregistré. Redirection vers votre espace…</p>
            </motion.div>
          )}
        </AnimatePresence>
      </AuthCard>
    </AuthShell>
  )
}

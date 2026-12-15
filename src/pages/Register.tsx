import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Circle, Clock, Eye, EyeOff, Inbox, Lock, Mail, MailCheck, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import AuthShell, { AuthCard } from '../components/AuthShell'
import { Alert, Button, Checkbox, Input } from '../components/ui'
import { motionTokens } from '../design/tokens'

export default function Register() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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

  // Règles affichées en direct (mêmes critères que la validation ci-dessus)
  const rules = [
    { ok: password.length >= 8, label: '8 caractères minimum' },
    { ok: /[A-Z]/.test(password), label: 'Une majuscule' },
    { ok: /[0-9]/.test(password), label: 'Un chiffre' },
  ]

  return (
    <AuthShell title="Essayez gratuitement pendant 7 jours." subtitle="Sans carte bancaire. Votre hôtel est opérationnel en quelques minutes.">
      <AuthCard
        title={showConfirmation ? 'Vérifiez votre boîte mail' : 'Créer votre compte'}
        subtitle={showConfirmation ? undefined : 'Essai gratuit 7 jours · Sans carte bancaire'}
        footer={
          <p className="text-body-sm text-muted">
            Déjà un compte ?{' '}
            <button type="button" onClick={() => navigate('/login')} className="inline-flex min-h-[2.5rem] items-center font-semibold text-primary hover:text-primary-dark sm:min-h-0">
              Se connecter
            </button>
          </p>
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          {showConfirmation ? (
            <motion.div
              key="confirmation"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
              className="text-center"
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success">
                <MailCheck size={30} aria-hidden />
              </div>
              <p className="text-body-sm text-muted">
                Un email de confirmation a été envoyé à <strong className="text-ink">{email}</strong>.
                Cliquez sur le lien pour activer votre compte et démarrer votre essai gratuit de 7 jours.
              </p>
              <ul className="my-6 space-y-2 rounded-control bg-primary-soft px-4 py-3 text-left text-body-sm text-ink">
                <li className="flex items-center gap-2.5"><Inbox size={15} className="text-primary" aria-hidden /> Vérifiez votre boîte de réception</li>
                <li className="flex items-center gap-2.5"><Clock size={15} className="text-primary" aria-hidden /> Le lien est valable 24 heures</li>
                <li className="flex items-center gap-2.5"><RefreshCw size={15} className="text-primary" aria-hidden /> Pensez à vérifier vos spams</li>
              </ul>
              <Button size="lg" fullWidth onClick={() => navigate('/login')}>
                Retour à la connexion
              </Button>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={handleSubmit}
              className="space-y-4"
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            >
              <Input
                label="Email professionnel"
                type="email"
                autoComplete="email"
                placeholder="reception@monhotel.com"
                leftIcon={Mail}
                size="lg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <div className="space-y-2">
                <Input
                  label="Mot de passe"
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
              <div className={`rounded-control border px-4 py-3 transition-colors ${acceptedTerms ? 'border-success/30 bg-success-soft/60' : 'border-line bg-surface'}`}>
                <Checkbox
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  label={
                    <span className="font-normal">
                      J’ai lu et j’accepte les{' '}
                      <a href="/cgu" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={(e) => e.stopPropagation()}>CGU</a>
                      {' '}et la{' '}
                      <a href="/confidentialite" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={(e) => e.stopPropagation()}>Politique de confidentialité</a>.
                    </span>
                  }
                />
              </div>
              <Button type="submit" size="lg" fullWidth loading={isLoading} disabled={!acceptedTerms}>
                {isLoading ? 'Création…' : 'Commencer l’essai gratuit'}
              </Button>

              <AnimatePresence>
                {feedback && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <Alert tone={feedback.type === 'success' ? 'success' : 'danger'}>{feedback.text}</Alert>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-caption text-success">
                <span className="inline-flex items-center gap-1"><Check size={12} aria-hidden /> 7 jours offerts</span>
                <span className="inline-flex items-center gap-1"><Check size={12} aria-hidden /> Aucune carte requise</span>
                <span className="inline-flex items-center gap-1"><Check size={12} aria-hidden /> Sans engagement</span>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </AuthCard>
    </AuthShell>
  )
}

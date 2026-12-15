import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Lock, Mail, RefreshCw, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { Alert, Badge, Button } from '../components/ui'
import { Backdrop } from '../components/ui/Decor'
import { motionTokens } from '../design/tokens'

// Checkout Lemon Squeezy : le plan et l'identifiant du compte sont transmis en
// custom data, lus par l'edge function lemonsqueezy-webhook.
const LEMON_CHECKOUT_URL = 'https://checkin-express.lemonsqueezy.com/checkout/buy/00847c55-3cff-475c-8c02-0c31c2b3cb02'

type Plan = 'starter' | 'business'

function checkoutUrl(plan: Plan, user: { id: string; email: string | null } | null) {
  const params = new URLSearchParams({ 'checkout[custom][plan]': plan })
  if (user) {
    params.set('checkout[custom][user_id]', user.id)
    if (user.email) params.set('checkout[email]', user.email)
  }
  return `${LEMON_CHECKOUT_URL}?${params.toString()}`
}

export default function Subscribe() {
  const navigate = useNavigate()
  const [showRefresh, setShowRefresh] = useState(false)
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [notDetected, setNotDetected] = useState(false)

  // Pré-charger la session au montage (cache local, pas de réseau) pour que
  // handlePlan reste synchrone et ne soit pas bloqué par le bloqueur de popups.
  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => {
        const u = data.session?.user
        setUser(u ? { id: u.id, email: u.email ?? null } : null)
        setIsLoggedIn(!!u)
      })
      .catch(() => setIsLoggedIn(false))
  }, [])

  const handlePlan = (plan: Plan) => {
    // Un compte est nécessaire pour rattacher le paiement à l'établissement
    if (!isLoggedIn) {
      navigate('/register')
      return
    }
    window.open(checkoutUrl(plan, user), '_blank', 'noopener')
    setShowRefresh(true)
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    setNotDetected(false)
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        navigate('/login')
        return
      }
      const { data: hotel } = await supabase
        .from('hotels')
        .select('subscription_status')
        .eq('user_id', data.session.user.id)
        .maybeSingle()
      if (['starter', 'business', 'active'].includes(hotel?.subscription_status ?? '')) {
        navigate('/dashboard')
      } else {
        setNotDetected(true)
      }
    } finally {
      setRefreshing(false)
    }
  }

  const PLANS: { id: Plan; name: string; tagline: string; price: string; features: string[]; featured?: boolean }[] = [
    {
      id: 'starter', name: 'Starter', tagline: 'Idéal pour les petits hôtels', price: '49,99€',
      features: ['500 scans inclus/mois', 'Fiches de police PDF', 'Signature électronique', 'Historique clients', 'Support email'],
    },
    {
      id: 'business', name: 'Business', tagline: 'Pour les hôtels actifs', price: '89,99€', featured: true,
      features: ['Scans illimités', 'Fiches de police PDF', 'Signature électronique', 'Historique clients', 'Support prioritaire', 'Dashboard statistiques'],
    },
  ]

  return (
    <div className="relative isolate min-h-screen overflow-x-hidden bg-canvas">
      <Backdrop intensity="visible" />
      <div className="mx-auto max-w-5xl px-4 pb-12 pt-8 md:px-8 md:pt-12">
        {/* ── En-tête ── */}
        <header className="mb-8 text-center md:mb-10">
          <img src="/percepta-logo.png" alt="Percepta" className="mx-auto mb-6 h-12 w-auto object-contain" />
          <p className="mb-2 text-overline uppercase text-primary">Tarifs</p>
          <h1 className="mb-3 text-h1 text-ink md:text-display">
            Choisissez votre <span className="text-brand-gradient">formule</span>
          </h1>
          <p className="text-body-lg text-muted">Sans engagement · Annulation à tout moment</p>
        </header>

        {/* ── Après paiement ── */}
        <AnimatePresence>
          {showRefresh && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
              className="mx-auto mb-8 max-w-2xl"
            >
              <Alert
                tone={notDetected ? 'warning' : 'primary'}
                title={notDetected ? 'Paiement non détecté' : 'Paiement en cours ?'}
                action={<Button size="sm" icon={RefreshCw} loading={refreshing} onClick={handleRefresh}>Actualiser mon accès</Button>}
              >
                {notDetected
                  ? 'Réessayez dans quelques secondes : la confirmation peut prendre un instant.'
                  : 'Une fois votre paiement effectué, cliquez sur « Actualiser mon accès ».'}
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Repères ── */}
        <motion.ul
          className="mx-auto mb-10 grid max-w-3xl grid-cols-2 overflow-hidden rounded-card border border-line bg-surface/80 text-center shadow-xs backdrop-blur md:grid-cols-4"
          variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          initial="hidden"
          animate="show"
        >
          {[
            { value: '30s',  label: 'Temps de check-in' },
            { value: '100%', label: 'Conforme RGPD' },
            { value: '7j',   label: 'Essai gratuit' },
            { value: '0€',   label: 'Sans engagement' },
          ].map(({ value, label }, i) => (
            <motion.li
              key={label}
              className={`px-3 py-4 ${i % 2 === 1 ? 'border-l border-line' : ''} ${i >= 2 ? 'border-t border-line md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''}`}
              variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: motionTokens.slow, ease: motionTokens.ease } } }}
            >
              <p className="font-display text-h2 text-ink">{value}</p>
              <p className="text-caption text-muted">{label}</p>
            </motion.li>
          ))}
        </motion.ul>

        {/* ── Formules ── */}
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2 md:items-stretch">
          {PLANS.map((plan, i) => (
            <motion.article
              key={plan.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: motionTokens.slow, ease: motionTokens.ease, delay: 0.1 + i * 0.08 }}
              className={`relative flex flex-col rounded-modal bg-surface p-6 transition duration-base ease-smooth hover:-translate-y-0.5 md:p-8 ${
                plan.featured ? 'border-2 border-primary shadow-xl ring-4 ring-primary/10' : 'border border-line shadow-sm hover:shadow-md'
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <Badge tone="primary" variant="solid" icon={Sparkles}>Plus populaire</Badge>
                </div>
              )}
              <h2 className="text-h3 text-ink">{plan.name}</h2>
              <p className="mb-5 text-body-sm text-muted">{plan.tagline}</p>
              <p className="mb-6 flex items-baseline gap-1">
                <span className="font-display text-[2.75rem] font-bold leading-none tracking-tight text-ink">{plan.price}</span>
                <span className="text-body-sm text-muted">/mois</span>
              </p>
              <ul className="mb-8 flex flex-1 flex-col gap-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5 text-body-sm text-ink">
                    <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full ${plan.featured ? 'bg-primary text-white' : 'bg-success-soft text-success'}`}>
                      <Check size={12} strokeWidth={3} aria-hidden />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                size="lg"
                fullWidth
                variant={plan.featured ? 'primary' : 'secondary'}
                icon={plan.featured ? Zap : undefined}
                onClick={() => handlePlan(plan.id)}
              >
                {isLoggedIn === false ? "Commencer l'essai gratuit" : `Choisir ${plan.name}`}
              </Button>
            </motion.article>
          ))}
        </div>

        {/* ── Réassurance ── */}
        <footer className="mt-10 space-y-4 text-center">
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-caption font-medium text-muted">
            <li className="flex items-center gap-1.5"><Lock size={14} className="text-primary" aria-hidden /> Paiement sécurisé via Lemon Squeezy</li>
            <li className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-primary" aria-hidden /> Annulation à tout moment</li>
            <li className="flex items-center gap-1.5">
              <Mail size={14} className="text-primary" aria-hidden /> Des questions ?{' '}
              <a href="mailto:perceptasn@gmail.com" className="text-primary hover:underline">perceptasn@gmail.com</a>
            </li>
          </ul>
          <Button variant="ghost" icon={ArrowLeft} onClick={() => navigate(isLoggedIn ? '/dashboard' : '/')}>
            {isLoggedIn ? 'Retour au tableau de bord' : "Retour à l'accueil"}
          </Button>
        </footer>
      </div>
    </div>
  )
}

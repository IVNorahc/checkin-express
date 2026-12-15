import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  FeatureIcon,
  HeroIllustration,
  PaperStackIllustration,
  PhoneSuccessIllustration,
} from '../components/landing/Illustrations'
import { Backdrop, BrandPanel, Ring, Sphere } from '../components/ui/Decor'
import { Alert, Badge, Button, Input, Modal, Select, Textarea } from '../components/ui'
import { ArrowRight, Check, CheckCircle2, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { buttonClasses } from '../components/ui/styles'

export default function LandingPage() {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [showDemoModal, setShowDemoModal] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate('/dashboard', { replace: true })
      } else {
        setChecking(false)
      }
    }).catch(() => setChecking(false))
  }, [navigate])

  if (checking) return null

  return (
    <div className="min-h-screen bg-white font-sans">
      <Nav />
      <Hero />
      <ProblemSolution />
      <Features onDemoClick={() => setShowDemoModal(true)} />
      <Pricing />
      <Footer onDemoClick={() => setShowDemoModal(true)} />
      {showDemoModal && <DemoModal onClose={() => setShowDemoModal(false)} />}
    </div>
  )
}

/* ── Nav ─────────────────────────────────────────────────────────────────────── */

function Nav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-base ${scrolled ? 'border-b border-line bg-surface/90 shadow-sm backdrop-blur-md' : 'bg-transparent'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-gradient font-display text-sm font-extrabold text-white shadow-primary" aria-hidden>C</span>
          <span className="hidden font-display text-base font-bold text-ink sm:block sm:text-lg">Check-in Express</span>
        </a>
        <div className="hidden items-center gap-1 md:flex">
          {[{ href: '#fonctionnalites', label: 'Fonctionnalités' }, { href: '#tarifs', label: 'Tarifs' }].map((l) => (
            <a key={l.href} href={l.href} className="rounded-control px-3 py-2 text-body-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-ink">
              {l.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <a href="/login" className={buttonClasses({ variant: 'ghost', size: 'sm' }) + ' text-ink'}>
            Se connecter
          </a>
          <a href="/register" className={buttonClasses({ size: 'sm' })}>
            Essai gratuit
          </a>
        </div>
      </div>
    </nav>
  )
}

/* ── Hero ─────────────────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="relative isolate min-h-screen flex items-center justify-center overflow-hidden px-4 sm:px-6 pt-16 bg-gradient-to-b from-canvas to-white">
      {/* Accueil : motifs visibles (forme organique, anneaux, sphères) */}
      <Backdrop intensity="visible" />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 py-10 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-24">
        <div className="relative isolate order-last mx-auto w-full max-w-[240px] sm:max-w-sm lg:max-w-none">
          {/* Sphères en volume autour de l'illustration (desktop uniquement) */}
          <Sphere size={150} tone="primary" float groundShadow className="-right-4 -top-6 hidden lg:block" />
          <Sphere size={64} tone="glass" float delay={2} className="-left-6 bottom-10 hidden sm:block" />
          <Sphere size={26} tone="light" float delay={4} className="left-[12%] top-2 hidden lg:block" />
          <HeroIllustration className="h-auto w-full" />
        </div>

        <div className="text-center lg:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface/80 px-3 py-1.5 text-caption font-semibold sm:px-4 sm:text-sm text-primary shadow-xs backdrop-blur-sm mb-6">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          Essai gratuit 7 jours — sans carte bancaire
        </div>

        <h1 className="text-display text-ink mb-5">
          L’enregistrement hôtelier <span className="text-brand-gradient">intelligent</span>
        </h1>

        <p className="text-body-lg sm:text-xl text-muted mb-8 sm:mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
          Scannez les pièces d'identité, générez les fiches de police et gérez vos check-ins en quelques secondes.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
          <a href="/register" className={buttonClasses({ size: 'lg' }) + ' h-14 px-8 shadow-primary'}>
            Commencer l’essai gratuit
            <ArrowRight size={18} aria-hidden />
          </a>
          <a href="/login" className={buttonClasses({ variant: 'secondary', size: 'lg' }) + ' h-14 px-8'}>
            Se connecter
          </a>
        </div>


        <div className="mt-12 grid grid-cols-2 divide-line rounded-card border border-line bg-surface/80 shadow-sm backdrop-blur-sm sm:grid-cols-4 sm:divide-x [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-line sm:[&>*:nth-child(-n+2)]:border-b-0">
          {[
            { value: '30s', label: 'Check-in complet' },
            { value: '100%', label: 'Conforme RGPD' },
            { value: '7j', label: 'Essai gratuit' },
            { value: '0€', label: 'Sans engagement' },
          ].map(({ value, label }) => (
            <div key={label} className="px-4 py-4 text-center">
              <p className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-[1.75rem]">{value}</p>
              <p className="mt-0.5 text-caption text-muted">{label}</p>
            </div>
          ))}
        </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 animate-bounce sm:block">
        <svg className="w-6 h-6 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </section>
  )
}

/* ── Problem / Solution ─────────────────────────────────────────────────────── */

function ProblemSolution() {
  return (
    <section className="relative isolate overflow-hidden py-20 px-4 bg-canvas">
      <Backdrop intensity="subtle" flip />
      <div className="relative max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="mb-3 text-overline uppercase text-primary">Pourquoi Check-in Express</p>
          <h2 className="text-h1 sm:text-[2.25rem] sm:leading-[2.75rem] text-ink mb-3">
            Fini la paperasse manuelle
          </h2>
          <p className="text-muted max-w-xl mx-auto">
            Les hôteliers perdent en moyenne 8 minutes par client à remplir manuellement les fiches de police. Check-in Express réduit ça à 30 secondes.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          {/* Avant */}
          <div className="relative overflow-hidden rounded-card border border-line bg-surface p-6 shadow-sm sm:p-8">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-danger/70" />
            <PaperStackIllustration className="mx-auto mb-6 h-36 w-auto max-w-full" />
            <div className="mb-5 flex items-center gap-2">
              <Badge tone="danger">Avant</Badge>
              <h3 className="text-h4 text-ink">La fiche papier</h3>
            </div>
            <ul className="space-y-4">
              {[
                'Saisie manuelle des informations client',
                'Erreurs de transcription fréquentes',
                'Fiches papier perdues ou illisibles',
                'Transmission gendarmerie longue et complexe',
                'Aucune traçabilité des check-ins',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-body-sm text-muted">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
                    <X size={12} strokeWidth={3} aria-hidden />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Après */}
          <div className="relative overflow-hidden rounded-card border border-primary/20 bg-surface p-6 shadow-md sm:p-8">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
            <PhoneSuccessIllustration className="mx-auto mb-6 h-36 w-auto max-w-full" />
            <div className="mb-5 flex items-center gap-2">
              <Badge tone="success">Après</Badge>
              <h3 className="text-h4 text-ink">Avec Check-in Express</h3>
            </div>
            <ul className="space-y-4">
              {[
                'Scan automatique de la pièce d\'identité',
                'Données extraites sans erreur',
                'Fiche de police PDF générée en 1 clic',
                'Export SYNEXIE vers la gendarmerie instantané',
                'Historique complet et consultable',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-body-sm text-ink">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                    <Check size={12} strokeWidth={3} aria-hidden />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── Features ─────────────────────────────────────────────────────────────────── */

function Features({ onDemoClick }: { onDemoClick: () => void }) {
  const features = [
    {
      icon: 'scan' as const,
      title: 'Scan',
      subtitle: 'Lecture automatique des pièces d\'identité',
      description: 'Photographiez la pièce d\'identité du client. Check-in Express extrait instantanément nom, prénom, date de naissance, nationalité et numéro de document.',
      bullets: ['CNI, passeport, titre de séjour', 'Précision de lecture > 95%', 'Fonctionne même sur photos floues'],
    },
    {
      icon: 'pdf' as const,
      title: 'Fiches PDF',
      subtitle: 'Format réglementaire officiel',
      description: 'La fiche de police est générée automatiquement au format réglementaire. Signature électronique du client incluse. Exportez en PDF en un clic.',
      bullets: ['Format conforme gendarmerie', 'Signature électronique intégrée', 'Archivage automatique 5 ans'],
    },
    {
      icon: 'export' as const,
      title: 'Export SYNEXIE',
      subtitle: 'Transmission gendarmerie en 1 clic',
      description: 'Envoyez vos fiches directement au système SYNEXIE de la gendarmerie nationale. Aucune ressaisie, aucun déplacement.',
      bullets: ['Compatible SYNEXIE officiel', 'Accusé de réception automatique', 'Traçabilité complète des envois'],
    },
  ]

  return (
    <section id="fonctionnalites" className="relative isolate overflow-hidden py-20 px-4 bg-white scroll-mt-16">
      <Backdrop intensity="subtle" />
      <div className="relative max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="mb-3 text-overline uppercase text-primary">Fonctionnalités</p>
          <h2 className="text-h1 sm:text-[2.25rem] sm:leading-[2.75rem] text-ink mb-3">
            Tout ce dont votre hôtel a besoin
          </h2>
          <p className="text-muted max-w-xl mx-auto">
            Une solution complète, pensée pour les réalités du terrain hôtelier.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="group flex flex-col rounded-card border border-line bg-surface p-6 shadow-sm transition duration-base ease-smooth hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-8"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-control bg-primary-soft ring-1 ring-inset ring-primary/10 transition-colors group-hover:bg-primary/15">
                <FeatureIcon kind={f.icon} />
              </div>
              <h3 className="text-h3 text-ink mb-1">{f.title}</h3>
              <p className="text-overline uppercase text-primary mb-3">{f.subtitle}</p>
              <p className="text-body-sm text-muted mb-5">{f.description}</p>
              <ul className="mt-auto space-y-2 border-t border-line pt-5">
                {f.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-body-sm text-ink">
                    <Check size={16} className="mt-0.5 flex-shrink-0 text-primary" aria-hidden />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* CTA section finale */}
        <BrandPanel intensity="visible" className="mt-16 px-6 py-12 text-center shadow-lg sm:px-8 sm:py-14">
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
            Prêt à transformer vos check-ins ?
          </h3>
          <p className="text-white/80 mb-8 max-w-md mx-auto">
            Découvrez Check-in Express en action lors d'une démonstration personnalisée, adaptée à votre établissement.
          </p>
          <button onClick={onDemoClick} className={buttonClasses({ variant: 'inverse', size: 'lg' }) + ' px-8'}>
            Demander une démo
          </button>
          <p className="mt-4 text-sm text-white/70">
            Démonstration personnalisée · Sans engagement · Réponse sous 24h
          </p>
        </BrandPanel>
      </div>
    </section>
  )
}

/* ── Pricing ─────────────────────────────────────────────────────────────────── */

function Pricing() {
  return (
    <section id="tarifs" className="relative isolate overflow-hidden py-20 px-4 bg-canvas scroll-mt-16">
      <Backdrop intensity="subtle" flip />
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-14">
          <p className="mb-3 text-overline uppercase text-primary">Tarifs</p>
          <h2 className="text-h1 sm:text-[2.25rem] sm:leading-[2.75rem] text-ink mb-3">
            Tarifs simples et transparents
          </h2>
          <p className="text-muted">
            7 jours gratuits sur les deux formules — aucune carte bancaire requise.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Starter */}
          <div className="flex flex-col rounded-card border border-line bg-surface p-6 shadow-sm transition duration-base ease-smooth hover:-translate-y-1 hover:shadow-lg sm:p-8">
            <h3 className="text-h3 text-ink mb-1">Starter</h3>
            <p className="text-muted text-sm mb-5">Idéal pour les petits établissements</p>
            <div className="mb-6">
              <span className="font-display text-4xl font-extrabold tracking-tight text-ink">49,99€</span>
              <span className="text-muted text-sm">/mois</span>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              {[
                '500 scans inclus/mois',
                'Fiches de police PDF',
                'Signature électronique',
                'Export SYNEXIE',
                'Historique clients',
                'Support email',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 border-b border-line pb-3 text-body-sm text-ink last:border-0 last:pb-0">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Check size={12} strokeWidth={3} aria-hidden />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <a href="/register" className={buttonClasses({ variant: 'secondary', size: 'lg', fullWidth: true })}>
              Démarrer l’essai gratuit
            </a>
          </div>

          {/* Business */}
          <div className="relative flex flex-col rounded-card border-2 border-primary bg-surface p-6 shadow-lg ring-4 ring-primary/10 transition duration-base ease-smooth hover:-translate-y-1 hover:shadow-xl sm:p-8">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
              <Badge tone="primary" variant="solid" icon={Sparkles} className="shadow-primary">Plus populaire</Badge>
            </div>
            <h3 className="text-h3 text-ink mb-1 mt-2">Business</h3>
            <p className="text-muted text-sm mb-5">Pour les hôtels à fort volume</p>
            <div className="mb-6">
              <span className="font-display text-4xl font-extrabold tracking-tight text-primary">89,99€</span>
              <span className="text-muted text-sm">/mois</span>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              {[
                'Scans illimités',
                'Fiches de police PDF',
                'Signature électronique',
                'Export SYNEXIE',
                'Historique clients',
                'Support prioritaire',
                'Dashboard statistiques',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 border-b border-line pb-3 text-body-sm text-ink last:border-0 last:pb-0">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Check size={12} strokeWidth={3} aria-hidden />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <a href="/register" className={buttonClasses({ size: 'lg', fullWidth: true })}>
              Démarrer l’essai gratuit
            </a>
          </div>
        </div>

        <p className="text-center text-sm text-muted mt-8">
          Paiement sécurisé via Lemon Squeezy · Annulation à tout moment · Sans engagement
        </p>
      </div>
    </section>
  )
}

/* ── Footer ─────────────────────────────────────────────────────────────────── */

function Footer({ onDemoClick }: { onDemoClick: () => void }) {
  return (
    <footer className="relative isolate overflow-hidden bg-ink text-white py-12 px-4">
      <Ring size={420} tone="white" thickness={1} className="-right-40 -top-56 hidden sm:block" />
      <Ring size={240} tone="white" thickness={1} className="-bottom-32 -left-20 hidden sm:block" />
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between gap-8 mb-10">
          <div className="max-w-xs">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-black text-white" aria-hidden>C</span>
              <span className="font-bold text-white">Check-in Express</span>
            </div>
            <p className="text-white/60 text-sm leading-relaxed">
              La solution d'enregistrement hôtelier intelligente, conçue pour les hôteliers.
            </p>
            <div className="mt-3 sm:mt-4 sm:space-y-1">
              <a href="mailto:perceptasn@gmail.com" className="flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:block sm:min-h-0">
                perceptasn@gmail.com
              </a>
              <a href="https://wa.me/221711279503" className="flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:block sm:min-h-0">
                WhatsApp : +221 71 127 95 03
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-16">
            <div>
              <h4 className="font-semibold text-white text-sm mb-4">Produit</h4>
              <ul className="sm:space-y-2">
                <li>
                  <button
                    onClick={onDemoClick}
                    className="inline-flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:inline sm:min-h-0 bg-transparent border-none cursor-pointer p-0"
                  >
                    Demander une démo
                  </button>
                </li>
                <li>
                  <a href="#tarifs" className="inline-flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:inline sm:min-h-0">Tarifs</a>
                </li>
                <li>
                  <a href="/login" className="inline-flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:inline sm:min-h-0">Se connecter</a>
                </li>
                <li>
                  <a href="/register" className="inline-flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:inline sm:min-h-0">Créer un compte</a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm mb-4">Légal</h4>
              <ul className="sm:space-y-2">
                {[
                  { label: 'CGU', href: '/cgu' },
                  { label: 'Confidentialité', href: '/confidentialite' },
                  { label: 'Mentions légales', href: '/mentions-legales' },
                  { label: 'Support', href: '/support' },
                ].map(({ label, href }) => (
                  <li key={label}>
                    <a href={href} className="inline-flex min-h-[2.5rem] items-center text-sm text-white/60 hover:text-primary transition-colors sm:inline sm:min-h-0">{label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-white/60">
          <p>© 2026 Percepta SUARL · Tous droits réservés</p>
          <p>Fait avec ❤️ au Sénégal</p>
        </div>
      </div>
    </footer>
  )
}

/* ── DemoModal ───────────────────────────────────────────────────────────────── */

type DemoFormState = {
  nom_etablissement: string
  nom_contact: string
  fonction: string
  email: string
  telephone: string
  ville: string
  nombre_chambres: string
  message: string
}

function DemoModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<DemoFormState>({
    nom_etablissement: '',
    nom_contact: '',
    fonction: '',
    email: '',
    telephone: '',
    ville: '',
    nombre_chambres: '',
    message: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof DemoFormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setForm(f => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const { error: fnError } = await supabase.functions.invoke('send-demo-request', {
        body: form,
      })

      if (fnError) {
        setError('Une erreur est survenue. Veuillez réessayer ou nous contacter directement.')
      } else {
        setSuccess(true)
      }
    } catch {
      setError('Impossible d\'envoyer la demande. Vérifiez votre connexion internet.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={success ? undefined : 'Demander une démo'}
      description={success ? undefined : 'Nous vous recontactons sous 24 h pour une démonstration adaptée à votre établissement.'}
    >
      {success ? (
        <div className="py-6 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 size={30} aria-hidden />
          </div>
          <h3 className="text-h3 text-ink">Demande bien enregistrée !</h3>
          <p className="mx-auto mt-2 max-w-sm text-body-sm text-muted">
            Merci, votre demande est bien enregistrée. Nous vous recontactons sous 24 heures.
          </p>
          <Alert tone="primary" icon={MessageCircle} className="mx-auto mt-6 max-w-sm text-left">
            Pour aller plus vite :{' '}
            <a href="https://wa.me/221711279503" className="font-semibold underline" target="_blank" rel="noopener noreferrer">
              WhatsApp +221 71 127 95 03
            </a>
          </Alert>
          <Button className="mt-6" onClick={onClose}>Fermer</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 pb-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input containerClassName="sm:col-span-2" label="Nom de l’établissement" placeholder="Hôtel Les Acacias" value={form.nom_etablissement} onChange={set('nom_etablissement')} required />
            <Input label="Nom et prénom" placeholder="Fatou Diallo" autoComplete="name" value={form.nom_contact} onChange={set('nom_contact')} required />
            <Input label="Fonction" placeholder="Directeur, Réceptionniste…" value={form.fonction} onChange={set('fonction')} />
            <Input label="Email" type="email" autoComplete="email" placeholder="contact@hotel.com" value={form.email} onChange={set('email')} required />
            <Input label="Téléphone / WhatsApp" type="tel" autoComplete="tel" placeholder="+221 77 000 00 00" value={form.telephone} onChange={set('telephone')} required />
            <Input label="Ville" placeholder="Dakar, Saint-Louis…" value={form.ville} onChange={set('ville')} required />
            <Select
              label="Nombre de chambres"
              value={form.nombre_chambres}
              onChange={set('nombre_chambres')}
              required
              placeholder="Sélectionner…"
              options={[
                { value: 'moins de 10', label: 'Moins de 10' },
                { value: '10-30', label: '10 – 30' },
                { value: '30-60', label: '30 – 60' },
                { value: 'plus de 60', label: 'Plus de 60' },
              ]}
            />
            <Textarea containerClassName="sm:col-span-2" label="Message (optionnel)" placeholder="Décrivez vos besoins, vos horaires disponibles…" rows={3} value={form.message} onChange={set('message')} />
          </div>

          {error && <Alert tone="danger">{error}</Alert>}

          <Button type="submit" size="lg" fullWidth loading={isLoading} icon={Send}>
            {isLoading ? 'Envoi en cours…' : 'Envoyer la demande'}
          </Button>
          <p className="text-center text-caption text-muted">Démonstration personnalisée · Sans engagement · Réponse sous 24 h</p>
        </form>
      )}
    </Modal>
  )
}

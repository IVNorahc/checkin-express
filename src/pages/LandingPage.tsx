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
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${scrolled ? 'bg-white shadow-sm' : 'bg-transparent'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-black text-white" aria-hidden>C</span>
          <span className="font-bold tracking-tight text-base sm:text-lg hidden sm:block text-ink">
            Check-in Express
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/login"
            className="text-sm font-semibold px-3 py-2 rounded-xl text-ink transition-colors hover:text-primary"
          >
            Se connecter
          </a>
          <a
            href="/register"
            className="text-sm font-bold px-3 py-2 rounded-xl bg-primary text-white shadow-sm transition-all duration-200 hover:bg-primary-dark hover:shadow-md"
          >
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

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-8 py-16 lg:grid-cols-2 lg:gap-12 lg:py-24">
        <div className="relative isolate mx-auto w-full max-w-[280px] sm:max-w-sm lg:order-last lg:max-w-none">
          {/* Sphères en volume autour de l'illustration (desktop uniquement) */}
          <Sphere size={150} tone="primary" float groundShadow className="-right-4 -top-6 hidden lg:block" />
          <Sphere size={64} tone="glass" float delay={2} className="-left-6 bottom-10 hidden sm:block" />
          <Sphere size={26} tone="light" float delay={4} className="left-[12%] top-2 hidden lg:block" />
          <HeroIllustration className="h-auto w-full" />
        </div>

        <div className="text-center lg:text-left">
        <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-4 py-1.5 text-primary text-sm font-semibold mb-6">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          Essai gratuit 7 jours — sans carte bancaire
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-tight mb-5">
          L'enregistrement hôtelier intelligent
        </h1>

        <p className="text-base sm:text-xl text-muted mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
          Scannez les pièces d'identité, générez les fiches de police et gérez vos check-ins en quelques secondes.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
          <a
            href="/register"
            className="px-8 py-4 rounded-xl bg-primary text-white font-bold text-base sm:text-lg shadow-lg transition-all duration-200 hover:bg-primary-dark hover:shadow-xl"
          >
            Commencer l'essai gratuit
          </a>
          <a
            href="/login"
            className="px-8 py-4 rounded-xl bg-transparent border-2 border-ink text-ink font-semibold text-base sm:text-lg transition-all duration-200 hover:border-primary hover:text-primary"
          >
            Se connecter
          </a>
        </div>


        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center lg:text-left">
          {[
            { value: '30s', label: 'Check-in complet' },
            { value: '100%', label: 'Conforme RGPD' },
            { value: '7j', label: 'Essai gratuit' },
            { value: '0€', label: 'Sans engagement' },
          ].map(({ value, label }) => (
            <div key={label}>
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">{value}</p>
              <p className="text-xs sm:text-sm text-muted mt-1">{label}</p>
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
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mb-3">
            Fini la paperasse manuelle
          </h2>
          <p className="text-muted max-w-xl mx-auto">
            Les hôteliers perdent en moyenne 8 minutes par client à remplir manuellement les fiches de police. Check-in Express réduit ça à 30 secondes.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          {/* Avant */}
          <div className="bg-white rounded-2xl border-2 border-danger/30 p-6 sm:p-8">
            <PaperStackIllustration className="mx-auto mb-6 h-36 w-auto max-w-full" />
            <h3 className="mb-6 font-bold text-lg text-danger">Avant</h3>
            <ul className="space-y-4">
              {[
                'Saisie manuelle des informations client',
                'Erreurs de transcription fréquentes',
                'Fiches papier perdues ou illisibles',
                'Transmission gendarmerie longue et complexe',
                'Aucune traçabilité des check-ins',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <svg className="w-5 h-5 text-danger shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Après */}
          <div className="bg-white rounded-2xl border-2 border-success/30 p-6 sm:p-8">
            <PhoneSuccessIllustration className="mx-auto mb-6 h-36 w-auto max-w-full" />
            <h3 className="mb-6 font-bold text-lg text-success">Après Check-in Express</h3>
            <ul className="space-y-4">
              {[
                'Scan automatique de la pièce d\'identité',
                'Données extraites sans erreur',
                'Fiche de police PDF générée en 1 clic',
                'Export SYNEXIE vers la gendarmerie instantané',
                'Historique complet et consultable',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <svg className="w-5 h-5 text-success shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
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
    <section className="relative isolate overflow-hidden py-20 px-4 bg-white">
      <Backdrop intensity="subtle" />
      <div className="relative max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mb-3">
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
              className="rounded-2xl border border-line bg-white p-6 sm:p-8 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <FeatureIcon kind={f.icon} />
              </div>
              <h3 className="font-extrabold text-ink text-lg mb-1">{f.title}</h3>
              <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-3">{f.subtitle}</p>
              <p className="text-sm text-muted mb-5 leading-relaxed">{f.description}</p>
              <ul className="space-y-2 mt-auto">
                {f.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-ink">
                    <svg className="w-4 h-4 text-primary shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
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
    <section id="tarifs" className="py-20 px-4 bg-canvas scroll-mt-16">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mb-3">
            Tarifs simples et transparents
          </h2>
          <p className="text-muted">
            7 jours gratuits sur les deux formules — aucune carte bancaire requise.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Starter */}
          <div className="bg-white rounded-2xl border border-line p-6 sm:p-8 flex flex-col shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <h3 className="font-extrabold text-ink text-xl mb-1">Starter</h3>
            <p className="text-muted text-sm mb-5">Idéal pour les petits établissements</p>
            <div className="mb-6">
              <span className="text-4xl font-extrabold tracking-tight text-ink">49,99€</span>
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
                <li key={item} className="flex items-center gap-2 text-sm text-ink border-b border-line pb-3 last:border-0 last:pb-0">
                  <svg className="w-4 h-4 text-primary shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <a
              href="/register"
              className="block w-full text-center py-3.5 rounded-xl bg-primary text-white font-bold text-sm shadow-sm transition-all duration-200 hover:bg-primary-dark hover:shadow-md"
            >
              Démarrer l'essai gratuit
            </a>
          </div>

          {/* Business */}
          <div className="relative bg-white rounded-2xl border-2 border-primary p-6 sm:p-8 flex flex-col shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2">
              <span className="bg-primary text-white text-xs font-bold px-4 py-1.5 rounded-full shadow">
                Plus populaire
              </span>
            </div>
            <h3 className="font-extrabold text-ink text-xl mb-1 mt-3">Business</h3>
            <p className="text-muted text-sm mb-5">Pour les hôtels à fort volume</p>
            <div className="mb-6">
              <span className="text-4xl font-extrabold tracking-tight text-ink">89,99€</span>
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
                <li key={item} className="flex items-center gap-2 text-sm text-ink border-b border-line pb-3 last:border-0 last:pb-0">
                  <svg className="w-4 h-4 text-primary shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <a
              href="/register"
              className="block w-full text-center py-3.5 rounded-xl bg-primary text-white font-bold text-sm shadow-sm transition-all duration-200 hover:bg-primary-dark hover:shadow-md"
            >
              Démarrer l'essai gratuit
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
            <div className="mt-4 space-y-1">
              <a href="mailto:perceptasn@gmail.com" className="block text-sm text-white/60 hover:text-primary transition-colors">
                perceptasn@gmail.com
              </a>
              <a href="https://wa.me/221711279503" className="block text-sm text-white/60 hover:text-primary transition-colors">
                WhatsApp : +221 71 127 95 03
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-16">
            <div>
              <h4 className="font-semibold text-white text-sm mb-4">Produit</h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={onDemoClick}
                    className="text-sm text-white/60 hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0"
                  >
                    Demander une démo
                  </button>
                </li>
                <li>
                  <a href="#tarifs" className="text-sm text-white/60 hover:text-primary transition-colors">Tarifs</a>
                </li>
                <li>
                  <a href="/login" className="text-sm text-white/60 hover:text-primary transition-colors">Se connecter</a>
                </li>
                <li>
                  <a href="/register" className="text-sm text-white/60 hover:text-primary transition-colors">Créer un compte</a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm mb-4">Légal</h4>
              <ul className="space-y-2">
                {[
                  { label: 'CGU', href: '/cgu' },
                  { label: 'Confidentialité', href: '/confidentialite' },
                  { label: 'Mentions légales', href: '/mentions-legales' },
                  { label: 'Support', href: '/support' },
                ].map(({ label, href }) => (
                  <li key={label}>
                    <a href={href} className="text-sm text-white/60 hover:text-primary transition-colors">{label}</a>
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

  const inputClass = `
    w-full px-4 py-3 rounded-xl border border-line bg-[#FFFFFF]
    text-ink text-sm focus:outline-none focus:border-primary
    placeholder:text-muted transition-colors
  `

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgb(var(--color-ink) / 0.50)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="relative w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        style={{ maxWidth: '540px', maxHeight: '92vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-line" style={{ background: 'rgb(var(--color-primary))' }}>
          <div>
            <h2 className="text-xl font-extrabold text-white">Demander une démo</h2>
            <p className="text-white/70 text-sm mt-0.5">Nous vous recontactons sous 24h</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white text-2xl leading-none bg-transparent border-none cursor-pointer p-1"
            aria-label="Fermer"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-6">
          {success ? (
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ background: 'rgb(var(--color-success) / 0.1)' }}>
                <svg className="w-10 h-10 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-extrabold text-ink mb-3">Demande bien enregistrée !</h3>
              <p className="text-muted leading-relaxed mb-6">
                Merci, votre demande est bien enregistrée.<br />
                Nous vous recontactons sous 24 heures.
              </p>
              <div className="rounded-xl p-4 text-left mb-6" style={{ background: 'rgb(var(--color-primary) / 0.07)', border: '1px solid rgb(var(--color-primary) / 0.18)' }}>
                <p className="text-sm text-ink">
                  💬 Pour aller plus vite :{' '}
                  <a href="https://wa.me/221711279503" className="font-bold underline" target="_blank" rel="noopener noreferrer">
                    WhatsApp +221 71 127 95 03
                  </a>
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-8 py-3 rounded-xl font-bold text-white text-sm"
                style={{ background: 'rgb(var(--color-primary))' }}
              >
                Fermer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Nom de l'établissement <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Hôtel Les Acacias"
                    value={form.nom_etablissement}
                    onChange={set('nom_etablissement')}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Nom et prénom <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Fatou Diallo"
                    value={form.nom_contact}
                    onChange={set('nom_contact')}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Fonction
                  </label>
                  <input
                    type="text"
                    placeholder="Directeur, Réceptionniste…"
                    value={form.fonction}
                    onChange={set('fonction')}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Email <span className="text-danger">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="contact@hotel.com"
                    value={form.email}
                    onChange={set('email')}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Téléphone / WhatsApp <span className="text-danger">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="+221 77 000 00 00"
                    value={form.telephone}
                    onChange={set('telephone')}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Ville <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Dakar, Saint-Louis…"
                    value={form.ville}
                    onChange={set('ville')}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Nombre de chambres <span className="text-danger">*</span>
                  </label>
                  <select
                    value={form.nombre_chambres}
                    onChange={set('nombre_chambres')}
                    required
                    className={inputClass}
                    style={{ appearance: 'auto' }}
                  >
                    <option value="">Sélectionner…</option>
                    <option value="moins de 10">Moins de 10</option>
                    <option value="10-30">10 – 30</option>
                    <option value="30-60">30 – 60</option>
                    <option value="plus de 60">Plus de 60</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-primary mb-1.5 uppercase tracking-wide">
                    Message (optionnel)
                  </label>
                  <textarea
                    placeholder="Décrivez vos besoins, vos horaires disponibles…"
                    value={form.message}
                    onChange={set('message')}
                    rows={3}
                    className={inputClass}
                    style={{ resize: 'vertical' }}
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm text-danger text-center bg-danger/10 rounded-xl px-4 py-3 border border-danger/30">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 rounded-xl font-bold text-white text-base transition-opacity"
                style={{
                  background: 'rgb(var(--color-primary))',
                  boxShadow: '0 4px 16px rgb(var(--color-ink) / 0.30)',
                  opacity: isLoading ? 0.7 : 1,
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Envoi en cours…
                  </span>
                ) : (
                  'Envoyer la demande'
                )}
              </button>

              <p className="text-xs text-center text-muted">
                Démonstration personnalisée · Sans engagement · Réponse sous 24h
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

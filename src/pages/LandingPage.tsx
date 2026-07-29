import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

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
      <Nav onDemoClick={() => setShowDemoModal(true)} />
      <Hero onDemoClick={() => setShowDemoModal(true)} />
      <ProblemSolution />
      <Features onDemoClick={() => setShowDemoModal(true)} />
      <Footer onDemoClick={() => setShowDemoModal(true)} />
      {showDemoModal && <DemoModal onClose={() => setShowDemoModal(false)} />}
    </div>
  )
}

/* ── Nav ─────────────────────────────────────────────────────────────────────── */

function Nav({ onDemoClick }: { onDemoClick: () => void }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${scrolled ? 'bg-white shadow-md' : 'bg-transparent'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/percepta-logo.png" alt="Percepta" className="h-8 w-auto" />
          <span className={`font-bold text-base sm:text-lg hidden sm:block ${scrolled ? 'text-[#1e3a8a]' : 'text-white'}`}>
            Check-in Express
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/login"
            className={`text-sm font-semibold px-3 py-2 rounded-lg transition-colors ${scrolled ? 'text-[#1e3a8a] hover:bg-blue-50' : 'text-white hover:bg-white/10'}`}
          >
            Se connecter
          </a>
          <a
            href="/register"
            className={`text-sm font-bold px-3 py-2 rounded-lg border transition-colors hidden sm:inline-block ${
              scrolled
                ? 'border-[#1e3a8a] text-[#1e3a8a] hover:bg-blue-50'
                : 'border-white/60 text-white hover:bg-white/10'
            }`}
          >
            Essai gratuit
          </a>
          <button
            onClick={onDemoClick}
            className={`text-sm font-bold px-3 py-2 rounded-lg transition-colors ${
              scrolled
                ? 'bg-[#1e3a8a] text-white hover:bg-[#162d6b]'
                : 'bg-white text-[#1e3a8a] hover:bg-blue-50'
            }`}
          >
            Demander une démo
          </button>
        </div>
      </div>
    </nav>
  )
}

/* ── Hero ─────────────────────────────────────────────────────────────────────── */

function Hero({ onDemoClick }: { onDemoClick: () => void }) {
  return (
    <section
      className="relative min-h-screen flex items-center justify-center text-center px-4 pt-16"
      style={{
        backgroundImage: "url('/hotel-bg.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-[#0f1f4d]/70" />
      <div className="relative z-10 max-w-3xl mx-auto py-24">
        <div className="flex justify-center mb-6">
          <img src="/percepta-logo.png" alt="Percepta" className="h-14 w-auto" />
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight mb-5">
          L'enregistrement hôtelier intelligent
        </h1>

        <p className="text-base sm:text-xl text-blue-100 mb-10 max-w-2xl mx-auto leading-relaxed">
          Scannez les pièces d'identité, générez les fiches de police et gérez vos check-ins en quelques secondes.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onDemoClick}
            className="px-8 py-4 rounded-xl bg-white text-[#1e3a8a] font-bold text-base sm:text-lg shadow-lg hover:bg-blue-50 transition-colors"
          >
            Demander une démo →
          </button>
          <a
            href="/register"
            className="px-8 py-4 rounded-xl bg-white/10 border border-white/40 text-white font-semibold text-base sm:text-lg hover:bg-white/20 transition-colors"
          >
            Essayer gratuitement
          </a>
        </div>

        <p className="mt-5 text-sm text-blue-200">
          ✓ 7 jours d'essai &nbsp;·&nbsp; ✓ Sans carte bancaire &nbsp;·&nbsp; ✓ Démonstration sur demande
        </p>

        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          {[
            { value: '30s', label: 'Check-in complet' },
            { value: '100%', label: 'Conforme RGPD' },
            { value: '24/7', label: 'Support inclus' },
            { value: '24h', label: 'Délai de réponse' },
          ].map(({ value, label }) => (
            <div key={label}>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{value}</p>
              <p className="text-xs sm:text-sm text-blue-200 mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <svg className="w-6 h-6 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </section>
  )
}

/* ── Problem / Solution ─────────────────────────────────────────────────────── */

function ProblemSolution() {
  return (
    <section className="py-20 px-4 bg-slate-50">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1e3a8a] mb-3">
            Fini la paperasse manuelle
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto">
            Les hôteliers perdent en moyenne 8 minutes par client à remplir manuellement les fiches de police. Check-in Express réduit ça à 30 secondes.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          {/* Avant */}
          <div className="bg-white rounded-2xl border-2 border-red-100 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center text-xl">😩</div>
              <h3 className="font-bold text-lg text-red-700">Avant</h3>
            </div>
            <ul className="space-y-4">
              {[
                'Saisie manuelle des informations client',
                'Erreurs de transcription fréquentes',
                'Fiches papier perdues ou illisibles',
                'Transmission gendarmerie longue et complexe',
                'Aucune traçabilité des check-ins',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                  <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Après */}
          <div className="bg-white rounded-2xl border-2 border-green-100 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center text-xl">🚀</div>
              <h3 className="font-bold text-lg text-green-700">Après Check-in Express</h3>
            </div>
            <ul className="space-y-4">
              {[
                'Scan automatique de la pièce d\'identité',
                'Données extraites sans erreur',
                'Fiche de police PDF générée en 1 clic',
                'Export SYNEXIE vers la gendarmerie instantané',
                'Historique complet et consultable',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                  <svg className="w-5 h-5 text-green-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      icon: '📷',
      title: 'Scan',
      subtitle: 'Lecture automatique des pièces d\'identité',
      description: 'Photographiez la pièce d\'identité du client. Check-in Express extrait instantanément nom, prénom, date de naissance, nationalité et numéro de document.',
      bullets: ['CNI, passeport, titre de séjour', 'Précision de lecture > 95%', 'Fonctionne même sur photos floues'],
    },
    {
      icon: '📄',
      title: 'Fiches PDF',
      subtitle: 'Format réglementaire officiel',
      description: 'La fiche de police est générée automatiquement au format réglementaire. Signature électronique du client incluse. Exportez en PDF en un clic.',
      bullets: ['Format conforme gendarmerie', 'Signature électronique intégrée', 'Archivage automatique 5 ans'],
    },
    {
      icon: '📤',
      title: 'Export SYNEXIE',
      subtitle: 'Transmission gendarmerie en 1 clic',
      description: 'Envoyez vos fiches directement au système SYNEXIE de la gendarmerie nationale. Aucune ressaisie, aucun déplacement.',
      bullets: ['Compatible SYNEXIE officiel', 'Accusé de réception automatique', 'Traçabilité complète des envois'],
    },
  ]

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1e3a8a] mb-3">
            Tout ce dont votre hôtel a besoin
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto">
            Une solution complète, pensée pour les réalités du terrain hôtelier.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50 to-white p-6 sm:p-8 flex flex-col"
            >
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="font-extrabold text-[#1e3a8a] text-lg mb-1">{f.title}</h3>
              <p className="text-xs font-semibold text-[#4a90d9] uppercase tracking-wide mb-3">{f.subtitle}</p>
              <p className="text-sm text-slate-600 mb-5 leading-relaxed">{f.description}</p>
              <ul className="space-y-2 mt-auto">
                {f.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-slate-700">
                    <svg className="w-4 h-4 text-[#4a90d9] shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
        <div className="mt-16 text-center rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#4a90d9] px-8 py-12">
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
            Prêt à transformer vos check-ins ?
          </h3>
          <p className="text-blue-100 mb-8 max-w-md mx-auto">
            Découvrez Check-in Express en action lors d'une démonstration personnalisée, adaptée à votre établissement.
          </p>
          <button
            onClick={onDemoClick}
            className="px-8 py-4 rounded-xl bg-white text-[#1e3a8a] font-bold text-base sm:text-lg shadow-lg hover:bg-blue-50 transition-colors"
          >
            Demander une démo
          </button>
          <p className="mt-4 text-sm text-blue-200">
            Démonstration personnalisée · Sans engagement · Réponse sous 24h
          </p>
        </div>
      </div>
    </section>
  )
}

/* ── Footer ─────────────────────────────────────────────────────────────────── */

function Footer({ onDemoClick }: { onDemoClick: () => void }) {
  return (
    <footer className="bg-[#0f1f4d] text-white py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between gap-8 mb-10">
          <div className="max-w-xs">
            <div className="flex items-center gap-2 mb-3">
              <img src="/percepta-logo.png" alt="Percepta" className="h-8 w-auto" />
              <span className="font-bold text-white">Check-in Express</span>
            </div>
            <p className="text-blue-200 text-sm leading-relaxed">
              La solution d'enregistrement hôtelier intelligente, conçue pour les hôteliers.
            </p>
            <div className="mt-4 space-y-1">
              <a href="mailto:perceptasn@gmail.com" className="block text-sm text-blue-300 hover:text-white transition-colors">
                perceptasn@gmail.com
              </a>
              <a href="https://wa.me/221711279503" className="block text-sm text-blue-300 hover:text-white transition-colors">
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
                    className="text-sm text-blue-300 hover:text-white transition-colors bg-transparent border-none cursor-pointer p-0"
                  >
                    Demander une démo
                  </button>
                </li>
                <li>
                  <a href="/login" className="text-sm text-blue-300 hover:text-white transition-colors">Se connecter</a>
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
                    <a href={href} className="text-sm text-blue-300 hover:text-white transition-colors">{label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-blue-400">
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
    w-full px-4 py-3 rounded-xl border border-blue-100 bg-[rgba(232,244,253,0.60)]
    text-[#1e293b] text-sm focus:outline-none focus:border-[#1e3a8a]
    placeholder:text-slate-400 transition-colors
  `

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,31,77,0.70)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="relative w-full bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        style={{ maxWidth: '540px', maxHeight: '92vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-blue-50" style={{ background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)' }}>
          <div>
            <h2 className="text-xl font-extrabold text-white">Demander une démo</h2>
            <p className="text-blue-100 text-sm mt-0.5">Nous vous recontactons sous 24h</p>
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
              <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ background: 'rgba(34,197,94,0.1)' }}>
                <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-extrabold text-[#1e3a8a] mb-3">Demande bien enregistrée !</h3>
              <p className="text-slate-600 leading-relaxed mb-6">
                Merci, votre demande est bien enregistrée.<br />
                Nous vous recontactons sous 24 heures.
              </p>
              <div className="rounded-xl p-4 text-left mb-6" style={{ background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.18)' }}>
                <p className="text-sm text-[#1e40af]">
                  💬 Pour aller plus vite :{' '}
                  <a href="https://wa.me/221711279503" className="font-bold underline" target="_blank" rel="noopener noreferrer">
                    WhatsApp +221 71 127 95 03
                  </a>
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-8 py-3 rounded-xl font-bold text-white text-sm"
                style={{ background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)' }}
              >
                Fermer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
                    Nom de l'établissement <span className="text-red-500">*</span>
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
                    Nom et prénom <span className="text-red-500">*</span>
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
                    Email <span className="text-red-500">*</span>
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
                    Téléphone / WhatsApp <span className="text-red-500">*</span>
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
                    Ville <span className="text-red-500">*</span>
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
                    Nombre de chambres <span className="text-red-500">*</span>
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
                  <label className="block text-xs font-semibold text-[#1e3a8a] mb-1.5 uppercase tracking-wide">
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
                <p className="text-sm text-red-600 text-center bg-red-50 rounded-xl px-4 py-3 border border-red-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 rounded-xl font-bold text-white text-base transition-opacity"
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)',
                  boxShadow: '0 4px 16px rgba(30,58,138,0.30)',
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

              <p className="text-xs text-center text-slate-400">
                Démonstration personnalisée · Sans engagement · Réponse sous 24h
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

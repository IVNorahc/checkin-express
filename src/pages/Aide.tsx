import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, Camera, ChevronDown, ClipboardList, CreditCard, HelpCircle, Lightbulb, Mail,
  MessageCircle, MessageSquare, PlayCircle, Rocket, Search, Settings, TriangleAlert, Upload, Users,
  type LucideIcon,
} from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Badge, Card, EmptyState, Input } from '../components/ui'
import { motionTokens } from '../design/tokens'

type FaqItem = {
  id: number
  question: string
  answer: string
  icon: LucideIcon
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 1,
    icon: Camera,
    question: "Comment scanner une pièce d'identité ?",
    answer:
      "Allez sur la page Scanner et appuyez sur le bouton caméra. Pointez votre téléphone sur la pièce d'identité en veillant à ce qu'elle soit bien éclairée et nette dans le cadre. L'IA extrait automatiquement les données en quelques secondes et pré-remplit le formulaire. Vérifiez les informations, corrigez si besoin, puis confirmez le check-in.",
  },
  {
    id: 2,
    icon: TriangleAlert,
    question: "Que faire si le scan échoue ou donne de mauvais résultats ?",
    answer:
      "Si le scan échoue, vérifiez que : (1) la pièce est bien éclairée sans reflet, (2) l'image est nette et le document entier est visible, (3) vous utilisez la caméra arrière. Vous pouvez relancer le scan ou saisir les informations manuellement en cliquant sur « Saisie manuelle ». En cas de problème persistant, contactez le support.",
  },
  {
    id: 3,
    icon: ClipboardList,
    question: "Comment exporter les fiches pour la gendarmerie ?",
    answer:
      "Allez sur la page Fiches de contrôle. Toutes les fiches du jour apparaissent automatiquement. Cliquez sur « 🖨 Imprimer toutes les fiches du jour » pour générer un PDF groupé au format A6 que vous pouvez imprimer ou envoyer. Vous pouvez aussi voir chaque fiche individuellement en cliquant sur « 📄 Voir la fiche PDF ».",
  },
  {
    id: 4,
    icon: Users,
    question: "Comment ajouter un employé ?",
    answer:
      "Allez dans Paramètres > Employés, puis cliquez sur « Inviter un employé ». Entrez l'email de votre employé — il recevra un lien d'invitation par email pour créer son compte et accéder à votre établissement.",
  },
  {
    id: 5,
    icon: CreditCard,
    question: "Comment changer mon abonnement ?",
    answer:
      "Contactez-nous par email à perceptasn@gmail.com (objet : « Activation de mon abonnement Check-in Express ») ou via WhatsApp au +221 71 127 95 03. Nous activons votre abonnement sous 24 heures.",
  },
  {
    id: 6,
    icon: MessageCircle,
    question: "Comment contacter le support ?",
    answer:
      "Vous pouvez nous contacter directement via WhatsApp au +221 71 127 95 03 (disponible 7j/7) ou par email à perceptasn@gmail.com. Vous pouvez aussi utiliser la page Support de l'application pour envoyer un message depuis votre compte.",
  },
]

const STEPS = [
  {
    number: '1',
    icon: Settings,
    title: 'Configurez votre hôtel',
    desc: "Ajoutez votre logo, adresse et informations de contact pour personnaliser vos fiches.",
    href: '/parametres',
    cta: 'Aller aux paramètres',
  },
  {
    number: '2',
    icon: Camera,
    title: 'Faites votre premier scan',
    desc: "Photographiez une pièce d'identité — notre IA remplit le formulaire automatiquement.",
    href: '/scan',
    cta: 'Aller au scanner',
  },
  {
    number: '3',
    icon: Upload,
    title: 'Exportez vos fiches SYNEXIE',
    desc: "Générez et imprimez les fiches de police au format A6 en un seul clic.",
    href: '/fiches',
    cta: 'Voir les fiches',
  },
]

const TUTORIAL_PLACEHOLDERS = [
  { title: 'Scanner une pièce d\'identité', duration: '2 min' },
  { title: 'Créer une fiche de police', duration: '1 min 30' },
  { title: 'Exporter et imprimer les fiches', duration: '1 min' },
]

export default function Aide() {
  const navigate = useNavigate()
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [query, setQuery] = useState('')

  const toggleFaq = (id: number) => setOpenFaq(prev => (prev === id ? null : id))

  const normalize = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const filteredFaq = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return FAQ_ITEMS
    return FAQ_ITEMS.filter((f) => normalize(f.question + ' ' + f.answer).includes(q))
  }, [query])

  const contacts = [
    {
      key: 'wa', title: 'WhatsApp', desc: '+221 71 127 95 03 · Disponible 7j/7', Icon: MessageCircle, tone: 'bg-success-soft text-success',
      href: 'https://wa.me/221711279503?text=Bonjour%2C%20j%27ai%20besoin%20d%27aide%20avec%20Check-in%20Express', external: true,
    },
    { key: 'mail', title: 'Email', desc: 'perceptasn@gmail.com', Icon: Mail, tone: 'bg-primary-soft text-primary', href: 'mailto:perceptasn@gmail.com' },
  ]

  return (
    <PageContainer>
      <PageHeader icon={HelpCircle} title="Centre d'aide" subtitle="Guides, tutoriels et support" />

      {/* Recherche */}
      <div className="mb-6 max-w-xl">
        <Input
          aria-label="Rechercher dans l'aide"
          placeholder="Rechercher une question (scan, fiches, employé…)"
          leftIcon={Search}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpenFaq(null) }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* ── Colonne principale : FAQ ── */}
        <div className="space-y-6 lg:col-span-3">
          <Card
            title="Questions fréquentes"
            icon={Lightbulb}
            padding="none"
            description={query ? `${filteredFaq.length} résultat${filteredFaq.length > 1 ? 's' : ''}` : undefined}
          >
            {filteredFaq.length === 0 ? (
              <EmptyState
                compact
                illustration="list"
                title="Aucune réponse trouvée"
                description="Essayez un autre mot-clé ou contactez directement le support."
                action={{ label: 'Contacter le support', icon: MessageSquare, onClick: () => navigate('/support') }}
              />
            ) : (
              <ul className="divide-y divide-line">
                {filteredFaq.map((item) => {
                  const open = openFaq === item.id
                  const Icon = item.icon
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggleFaq(item.id)}
                        aria-expanded={open}
                        aria-controls={`faq-${item.id}`}
                        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-fast hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-control ${open ? 'bg-primary text-white' : 'bg-primary-soft text-primary'} transition-colors duration-base`}>
                            <Icon size={16} aria-hidden />
                          </span>
                          <span className="text-body-sm font-semibold leading-snug text-ink">{item.question}</span>
                        </span>
                        <ChevronDown size={18} aria-hidden className={`flex-shrink-0 text-muted transition-transform duration-base ease-smooth ${open ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            id={`faq-${item.id}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
                            className="overflow-hidden"
                          >
                            <p className="mx-5 mb-4 ml-16 text-body-sm leading-relaxed text-muted">{item.answer}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card title="Tutoriels vidéo" icon={PlayCircle}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {TUTORIAL_PLACEHOLDERS.map((t, i) => (
                <div key={i} className="flex flex-col items-center justify-center gap-2 rounded-control border border-dashed border-line-strong bg-surface-muted/60 px-4 py-7 text-center">
                  <PlayCircle size={28} className="text-subtle" aria-hidden />
                  <p className="text-caption font-semibold text-ink">{t.title}</p>
                  <Badge tone="neutral" size="sm">{t.duration} · Bientôt disponible</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* ── Colonne latérale : démarrage + contact ── */}
        <div className="space-y-6 lg:col-span-2">
          <Card title="Guide de démarrage" icon={Rocket} padding="none">
            <ol className="relative px-5 py-2">
              {STEPS.map((step, i) => {
                const Icon = step.icon
                return (
                  <li key={step.number} className="relative flex gap-4 py-3">
                    {i < STEPS.length - 1 && <span aria-hidden className="absolute left-[17px] top-12 h-[calc(100%-2.25rem)] w-px bg-line" />}
                    <span className="relative z-10 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-gradient text-body-sm font-bold text-white shadow-primary">
                      {step.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-body-sm font-semibold text-ink">
                        <Icon size={14} className="text-primary" aria-hidden /> {step.title}
                      </p>
                      <p className="mt-0.5 text-caption leading-relaxed text-muted">{step.desc}</p>
                      <button
                        type="button"
                        onClick={() => navigate(step.href)}
                        className="-mx-1 mt-1 inline-flex min-h-[2.5rem] items-center gap-1 rounded px-1 text-caption font-semibold text-primary sm:min-h-0 hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        {step.cta} <ArrowRight size={12} aria-hidden />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ol>
          </Card>

          <Card title="Contacter le support" icon={MessageSquare}>
            <div className="space-y-2.5">
              {contacts.map(({ key, title, desc, Icon, tone, href, external }) => (
                <a
                  key={key}
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="group flex items-center gap-3 rounded-control border border-line px-4 py-3 transition duration-base ease-smooth hover:border-primary/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-control ${tone}`}>
                    <Icon size={18} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-body-sm font-semibold text-ink">{title}</span>
                    <span className="block truncate text-caption text-muted">{desc}</span>
                  </span>
                  <ArrowRight size={16} aria-hidden className="text-subtle transition-transform duration-base group-hover:translate-x-0.5 group-hover:text-primary" />
                </a>
              ))}
              <button
                type="button"
                onClick={() => navigate('/support')}
                className="group flex w-full items-center gap-3 rounded-control border border-line px-4 py-3 text-left transition duration-base ease-smooth hover:border-primary/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-control bg-surface-muted text-ink">
                  <MessageSquare size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body-sm font-semibold text-ink">Formulaire de contact</span>
                  <span className="block text-caption text-muted">Envoyez-nous un message depuis l'application</span>
                </span>
                <ArrowRight size={16} aria-hidden className="text-subtle transition-transform duration-base group-hover:translate-x-0.5 group-hover:text-primary" />
              </button>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}

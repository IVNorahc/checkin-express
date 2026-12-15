import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Bug, ChevronDown, HelpCircle, Lightbulb, Mail, MessageCircle, MoreHorizontal, Send } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Badge, Button, Card, Input, LoadingState, Textarea } from '../components/ui'
import { motionTokens } from '../design/tokens'
import { useHotel } from '../contexts/HotelContext'
interface User {
  id: string
  email: string
  hotelPhone?: string
}

interface FAQ {
  id: number
  question: string
  reponse: string
}

export default function Support() {
  const { hotelId } = useHotel()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null)

  // Formulaire de contact
  const [formData, setFormData] = useState({
    sujet: '',
    message: ''
  })


  useEffect(() => {
    const loadUser = async () => {
      try {
        const { data: { user: userData } } = await supabase.auth.getUser()
        if (!userData) return

        // hotel_id du contexte : fonctionne pour le propriétaire ET les employés
        const { data: hotelData } = hotelId
          ? await supabase.from('hotels').select('phone').eq('id', hotelId).maybeSingle()
          : { data: null }

        setUser({
          id: userData.id,
          email: userData.email || '',
          hotelPhone: hotelData?.phone || '',
        })

      } catch (err) {
        console.error('Erreur:', err)
        setError('Erreur lors du chargement')
      } finally {
        setLoading(false)
      }
    }

    loadUser()
  }, [hotelId])

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmitContact = async (e: { preventDefault(): void }) => {
    e.preventDefault()
    setSending(true)
    setError(null)
    setSuccess(null)

    try {
      if (!user?.email) {
        setError('Utilisateur non connecté')
        return
      }

      const { error: insertError } = await supabase
        .from('support_messages')
        .insert({
          user_id: user.id,
          email: user.email,
          sujet: formData.sujet,
          message: formData.message.trim(),
        })

      if (insertError) throw insertError

      setSuccess('Message envoyé avec succès. Notre équipe vous répondra sous 24h.')
      setFormData({ sujet: '', message: '' })

    } catch (err) {
      console.error('Erreur:', err)
      setError('Erreur lors de l\'envoi du message')
    } finally {
      setSending(false)
    }
  }

  const toggleFAQ = (id: number) => {
    setExpandedFAQ(expandedFAQ === id ? null : id)
  }

  const faqData: FAQ[] = [
    {
      id: 1,
      question: "Comment scanner une pièce d'identité ?",
      reponse: "Allez sur la page Scanner, pointez la caméra de votre téléphone sur le document d'identité. L'OCR (reconnaissance optique de caractères) remplira automatiquement les champs du formulaire avec les informations détectées."
    },
    {
      id: 2,
      question: "Comment générer une fiche de police ?",
      reponse: "Allez sur la page Fiches, cliquez sur 'Nouvelle fiche' pour créer une nouvelle fiche manuellement, ou cliquez sur 'Imprimer' sur un client existant dans la liste pour générer automatiquement une fiche de police au format A6."
    },
    {
      id: 3,
      question: "Comment ajouter un autre utilisateur ?",
      reponse: "Allez dans Paramètres > Employés, puis cliquez sur « Inviter un employé ». Votre employé recevra un email d'invitation pour accéder à l'application. Seul le propriétaire du compte peut gérer les employés."
    },
    {
      id: 4,
      question: "Comment changer mon abonnement ?",
      reponse: "Contactez-nous par email à perceptasn@gmail.com ou via WhatsApp au +221 71 127 95 03. Nous traitons votre demande sous 24 heures."
    }
  ]

  const SUBJECTS = [
    { value: 'Bug', label: 'Bug', Icon: Bug },
    { value: 'Question', label: 'Question', Icon: HelpCircle },
    { value: 'Demande de fonctionnalité', label: 'Fonctionnalité', Icon: Lightbulb },
    { value: 'Autre', label: 'Autre', Icon: MoreHorizontal },
  ]

  if (loading) {
    return <LoadingState label="Chargement du support…" className="min-h-[60vh]" />
  }

  return (
    <PageContainer>
      <PageHeader icon={MessageCircle} title="Support" subtitle="Une question, un problème ? Notre équipe vous répond sous 24 h." />

      <AnimatePresence>
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            className="mb-6"
          >
            {error && <Alert tone="danger">{error}</Alert>}
            {success && <Alert tone="success" title="Message envoyé">{success}</Alert>}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Formulaire de contact ── */}
        <Card className="lg:col-span-2" title="Écrire à l’équipe" description="Votre message est rattaché à votre compte." icon={Send}>
          <form onSubmit={handleSubmitContact} className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-body-sm font-medium text-ink">
                Sujet <span className="text-danger" aria-hidden>*</span>
              </legend>
              <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SUBJECTS.map(({ value, label, Icon }) => {
                  const active = formData.sujet === value
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setFormData(prev => ({ ...prev, sujet: value }))}
                      className={`flex flex-col items-center gap-1.5 rounded-control border px-3 py-3 text-caption font-semibold transition duration-base ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        active ? 'border-primary bg-primary-soft text-primary shadow-xs' : 'border-line bg-surface text-muted hover:border-primary/30 hover:text-ink'
                      }`}
                    >
                      <Icon size={18} aria-hidden />
                      {label}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <Input
              label="Email du compte"
              type="email"
              value={user?.email || ''}
              disabled
              leftIcon={Mail}
              hint="Non éditable : la réponse sera envoyée à cette adresse."
            />

            <Textarea
              label="Message"
              name="message"
              value={formData.message}
              onChange={handleFormChange}
              required
              rows={6}
              className="resize-none"
              placeholder="Décrivez votre question, votre problème ou votre demande..."
              hint={`${formData.message.trim().length} caractère${formData.message.trim().length > 1 ? 's' : ''}`}
            />

            <div className="flex justify-end">
              <Button type="submit" icon={Send} loading={sending} disabled={sending || !formData.sujet || !formData.message}>
                {sending ? 'Envoi en cours…' : 'Envoyer'}
              </Button>
            </div>
          </form>
        </Card>

        {/* ── Contact direct ── */}
        <Card title="Contact direct" icon={MessageCircle} className="lg:col-start-3 lg:row-start-1">
          <div className="space-y-3">
            <a
              href="https://wa.me/221711279503?text=Bonjour%2C%20j%27ai%20besoin%20d%27aide%20avec%20Check-in%20Express"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-control border border-line px-4 py-3 transition duration-base ease-smooth hover:border-success/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-control bg-success-soft text-success">
                <MessageCircle size={18} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body-sm font-semibold text-ink">WhatsApp</span>
                <span className="block text-caption text-muted">+221 71 127 95 03</span>
              </span>
              <Badge tone="success" size="sm" dot>7j/7</Badge>
            </a>
            <a
              href="mailto:perceptasn@gmail.com"
              className="group flex items-center gap-3 rounded-control border border-line px-4 py-3 transition duration-base ease-smooth hover:border-primary/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                <Mail size={18} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body-sm font-semibold text-ink">Email</span>
                <span className="block truncate text-caption text-muted">perceptasn@gmail.com</span>
              </span>
              <ArrowRight size={16} aria-hidden className="text-subtle transition-transform duration-base group-hover:translate-x-0.5 group-hover:text-primary" />
            </a>
            <p className="pt-1 text-caption text-muted">Délai de réponse moyen : moins de 24 h ouvrées.</p>
          </div>
        </Card>

        {/* ── FAQ rapide ── */}
        <Card title="FAQ rapide" icon={HelpCircle} padding="none" className="lg:col-span-3">
          <ul className="divide-y divide-line">
            {faqData.map((faq) => {
              const open = expandedFAQ === faq.id
              return (
                <li key={faq.id}>
                  <button
                    type="button"
                    onClick={() => toggleFAQ(faq.id)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-fast hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none"
                  >
                    <span className="text-body-sm font-semibold text-ink">{faq.question}</span>
                    <ChevronDown size={18} aria-hidden className={`flex-shrink-0 text-muted transition-transform duration-base ease-smooth ${open ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-body-sm leading-relaxed text-muted">{faq.reponse}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
    </PageContainer>
  )
}

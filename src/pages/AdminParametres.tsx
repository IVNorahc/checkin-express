import { useState, useEffect } from 'react'
import { AppWindow, Cpu, Info, LifeBuoy, Megaphone, Send, Settings } from 'lucide-react'
import { supabase } from '../lib/supabase'
import AdminHeader from '../components/AdminHeader'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Button, Card, Input, Textarea } from '../components/ui'

const APP_VERSION = '1.0.0'
const SUPPORT_EMAIL = 'perceptasn@gmail.com'
const SUPPORT_WHATSAPP = '+221711279503'

type BroadcastFilter = 'all' | 'trial_active' | 'starter' | 'business' | 'trial_expired'

const FILTER_LABELS: Record<BroadcastFilter, string> = {
  all: 'Tous les hôtels',
  trial_active: 'Trial actif',
  starter: 'Abonnés Starter',
  business: 'Abonnés Business',
  trial_expired: 'Trial expiré',
}

interface InfoRow {
  label: string
  value: string
  mono?: boolean
}

function InfoCard({ title, icon, rows }: { title: string; icon: typeof Info; rows: InfoRow[] }) {
  return (
    <Card title={title} icon={icon}>
      <dl className="divide-y divide-line">
        {rows.map(({ label, value, mono }) => (
          <div key={label} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="shrink-0 text-body-sm text-muted">{label}</dt>
            <dd className={`text-right text-body-sm font-medium text-ink ${mono ? 'font-mono' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

export default function AdminParametres() {
  const [buildId, setBuildId] = useState<string>('—')

  // Broadcast state
  const [bSubject, setBSubject] = useState('')
  const [bMessage, setBMessage] = useState('')
  const [bFilter, setBFilter] = useState<BroadcastFilter>('all')
  const [sending, setSending] = useState(false)
  const [bResult, setBResult] = useState<{ sent: number; failed: number; total: number } | null>(null)
  const [bError, setBError] = useState('')

  useEffect(() => {
    fetch('/version.json')
      .then(r => r.json())
      .then(d => setBuildId(String(d.v ?? '—')))
      .catch(() => setBuildId('—'))
  }, [])

  const handleBroadcast = async () => {
    if (!bSubject.trim() || !bMessage.trim() || sending) return
    setSending(true)
    setBResult(null)
    setBError('')
    try {
      const { data, error } = await supabase.functions.invoke('broadcast-email', {
        body: { subject: bSubject.trim(), message: bMessage.trim(), filter: bFilter },
      })
      if (error) throw error
      setBResult(data as { sent: number; failed: number; total: number })
      setBSubject('')
      setBMessage('')
    } catch (err) {
      setBError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setSending(false)
    }
  }

  const appRows: InfoRow[] = [
    { label: 'Nom de l\'application', value: 'Check-in Express' },
    { label: 'Version', value: APP_VERSION },
    { label: 'Build ID', value: buildId, mono: true },
    { label: 'Environnement', value: import.meta.env.MODE === 'production' ? 'Production' : 'Développement' },
  ]

  const contactRows: InfoRow[] = [
    { label: 'Email support', value: SUPPORT_EMAIL },
    { label: 'WhatsApp', value: SUPPORT_WHATSAPP },
    { label: 'Éditeur', value: 'Percepta SUARL' },
  ]

  const techRows: InfoRow[] = [
    { label: 'Frontend', value: 'React + Vite + Tailwind CSS' },
    { label: 'Backend', value: 'Supabase (PostgreSQL)' },
    { label: 'OCR', value: 'Google Gemini 2.0 Flash' },
    { label: 'Paiement', value: 'Manuel (onglet Paiements)' },
    { label: 'Hébergement', value: 'Netlify / Supabase Edge' },
  ]

  return (
    <div className="min-h-screen bg-canvas">
    <AdminHeader />
    <PageContainer>
      <PageHeader icon={Settings} eyebrow="Administration" title="Paramètres système" subtitle="Informations de la plateforme Check-in Express" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* ── Diffusion email ── */}
        <Card
          className="lg:col-span-3"
          title="Envoyer un message aux hôtels"
          description="Email envoyé via Resend à tous les destinataires sélectionnés."
          icon={Megaphone}
        >
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-body-sm font-medium text-ink">Destinataires</legend>
              <div role="radiogroup" className="flex flex-wrap gap-2">
                {(Object.entries(FILTER_LABELS) as [BroadcastFilter, string][]).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={bFilter === key}
                    onClick={() => setBFilter(key)}
                    className={`rounded-full border px-3.5 py-1.5 text-body-sm font-medium transition duration-base ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      bFilter === key
                        ? 'border-primary bg-primary text-white shadow-xs'
                        : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-primary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <Input
              label="Sujet"
              required
              value={bSubject}
              onChange={e => setBSubject(e.target.value)}
              placeholder="Ex : Nouvelle fonctionnalité disponible"
            />

            <Textarea
              label="Message"
              required
              value={bMessage}
              onChange={e => setBMessage(e.target.value)}
              rows={7}
              className="resize-y"
              placeholder="Rédigez votre message ici…"
              hint="Les sauts de ligne sont préservés dans l'email."
            />

            {bResult && (
              <Alert tone={bResult.failed > 0 ? 'warning' : 'success'} title="Envoi terminé">
                {bResult.sent} email{bResult.sent > 1 ? 's' : ''} envoyé{bResult.sent > 1 ? 's' : ''}
                {bResult.failed > 0 && <> · {bResult.failed} échec{bResult.failed > 1 ? 's' : ''}</>}
                {' '}sur {bResult.total} destinataire{bResult.total > 1 ? 's' : ''}
              </Alert>
            )}
            {bError && <Alert tone="danger">{bError}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Send}
              loading={sending}
              onClick={() => void handleBroadcast()}
              disabled={sending || !bSubject.trim() || !bMessage.trim()}
            >
              {sending ? 'Envoi en cours…' : `Envoyer à : ${FILTER_LABELS[bFilter]}`}
            </Button>
          </div>
        </Card>

        {/* ── Informations plateforme ── */}
        <div className="space-y-6 lg:col-span-2">
          <InfoCard title="Application" icon={AppWindow} rows={appRows} />
          <InfoCard title="Contact & Support" icon={LifeBuoy} rows={contactRows} />
          <InfoCard title="Stack technique" icon={Cpu} rows={techRows} />
          <Alert tone="info" icon={Info}>
            Les paramètres avancés (limites de plans, webhooks, clés API) sont gérés dans les variables d'environnement Supabase et Netlify.
          </Alert>
        </div>
      </div>
    </PageContainer>
    </div>
  )
}

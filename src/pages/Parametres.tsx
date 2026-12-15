import { useState, useEffect, useRef } from 'react'
import {
  Settings, Building2, ShieldCheck, Users, CreditCard, History, Upload, RefreshCw, KeyRound, Mail,
  UserPlus, Monitor, Smartphone, Save, Power, Trash2, ImageIcon, Lock,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Badge, Button, Card, EmptyState, Input, LoadingState, Spinner } from '../components/ui'
import { buttonClasses } from '../components/ui/styles'
import { motionTokens } from '../design/tokens'
// ── Types ─────────────────────────────────────────────────────────────────────

interface LoginLog {
  id: string
  device: string | null
  browser: string | null
  created_at: string
}

interface Employee {
  id: string
  email: string
  nom: string
  role: string
  status: 'pending' | 'active' | 'inactive'
  created_at: string
}

interface Hotel {
  id: string
  hotel_name: string
  address?: string
  phone: string
  email?: string
  city?: string
  website?: string
  logo_url?: string
  numero_registre?: string
  numero_agrement?: string
  subscription_status: string
  trial_end?: string
  created_at: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const isValidPhone = (phone: string): boolean => {
  const cleaned = phone.replace(/[\s\-.]/g, '')
  return /^(\+221|221)?[73]\d{8}$/.test(cleaned) || /^\+[1-9]\d{6,14}$/.test(cleaned)
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
}

function Field({
  label, name, value, onChange, type = 'text', required = false,
  placeholder = '', hint = '', span = false,
}: {
  label: string; name: string; value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  type?: string; required?: boolean; placeholder?: string; hint?: string; span?: boolean
}) {
  return (
    <Input
      label={label}
      name={name}
      value={value}
      onChange={onChange}
      type={type}
      required={required}
      placeholder={placeholder}
      hint={hint || undefined}
      containerClassName={span ? 'sm:col-span-2' : undefined}
    />
  )
}

function StatusBanner({ text, type, onDismiss }: {
  text: string; type: 'error' | 'success'; onDismiss: () => void
}) {
  return (
    <Alert
      tone={type === 'error' ? 'danger' : 'success'}
      className="mb-4"
      action={<Button variant="ghost" size="sm" onClick={onDismiss}>Fermer</Button>}
    >
      {text}
    </Alert>
  )
}

type TabKey = 'hotel' | 'securite' | 'employes' | 'abonnement' | 'connexions'
const TABS: { key: TabKey; label: string; desc: string; Icon: typeof Settings }[] = [
  { key: 'hotel', label: 'Établissement', desc: 'Coordonnées, logo, mentions légales', Icon: Building2 },
  { key: 'securite', label: 'Compte & sécurité', desc: 'Email, mot de passe, 2FA', Icon: ShieldCheck },
  { key: 'employes', label: 'Employés', desc: 'Invitations et accès', Icon: Users },
  { key: 'abonnement', label: 'Abonnement', desc: 'Formule et statut', Icon: CreditCard },
  { key: 'connexions', label: 'Connexions', desc: 'Activité récente', Icon: History },
]

// ── Component ─────────────────────────────────────────────────────────────────

export default function Parametres() {
  const [userEmail, setUserEmail] = useState('')
  const [hotel, setHotel]         = useState<Hotel | null>(null)
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [logoUploading, setLogoUploading] = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [success, setSuccess]     = useState<string | null>(null)
  const [logoCacheBust, setLogoCacheBust] = useState(Date.now())
  const [loginLogs, setLoginLogs] = useState<LoginLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [mfaEnabled, setMfaEnabled]       = useState(false)
  const [mfaFactorId, setMfaFactorId]     = useState<string | null>(null)
  const [mfaEnrolling, setMfaEnrolling]   = useState(false)
  const [enrollData, setEnrollData]       = useState<{ qr_code: string; secret: string; factorId: string } | null>(null)
  const [mfaCode, setMfaCode]             = useState('')
  const [mfaVerifying, setMfaVerifying]   = useState(false)
  const [mfaDisabling, setMfaDisabling]   = useState(false)
  const [mfaError, setMfaError]           = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Employee state ───────────────────────────────────────────────────────────
  const [employees, setEmployees]       = useState<Employee[]>([])
  const [empLoading, setEmpLoading]     = useState(false)
  const [inviteEmail, setInviteEmail]   = useState('')
  const [inviteNom, setInviteNom]       = useState('')
  const [inviting, setInviting]         = useState(false)
  const [empError, setEmpError]         = useState<string | null>(null)
  const [empSuccess, setEmpSuccess]     = useState<string | null>(null)

  const [tab, setTab] = useState<TabKey>('hotel')
  const [form, setForm] = useState({
    hotel_name:       '',
    address:          '',
    city:             '',
    phone:            '',
    email:            '',
    website:          '',
    numero_registre:  '',
    numero_agrement:  '',
  })

  // ── Load ────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        setUserEmail(user.email ?? '')

        const { data, error: err } = await supabase
          .from('hotels')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (err) { setError('Erreur chargement des données'); return }

        setHotel(data)
        setForm({
          hotel_name:      data.hotel_name      ?? '',
          address:         data.address         ?? '',
          city:            data.city            ?? '',
          phone:           data.phone           ?? '',
          email:           data.email           ?? '',
          website:         data.website         ?? '',
          numero_registre: data.numero_registre ?? '',
          numero_agrement: data.numero_agrement ?? '',
        })

        // Isolated — never blocks page render
        loadEmployees(data.id)
        loadLoginLogs(data.id)
        checkMfaStatus()
      } catch {
        setError('Erreur lors du chargement')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  // ── Save hotel info + legal ──────────────────────────────────────────────────

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hotel?.id) return
    setError(null); setSuccess(null); setSaving(true)

    if (!form.phone) {
      setError('Le téléphone est obligatoire.'); setSaving(false); return
    }
    if (!isValidPhone(form.phone)) {
      setError('Téléphone invalide — format attendu : +221XXXXXXXXX, 7XXXXXXXX ou +33XXXXXXXXX')
      setSaving(false); return
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Adresse email invalide.')
      setSaving(false); return
    }

    try {
      const payload = {
        hotel_name:      form.hotel_name.trim(),
        address:         form.address.trim(),
        city:            form.city.trim(),
        phone:           form.phone.trim(),
        email:           form.email.trim(),
        website:         form.website.trim(),
        numero_registre: form.numero_registre.trim(),
        numero_agrement: form.numero_agrement.trim(),
      }
      const { error: err } = await supabase
        .from('hotels')
        .update(payload)
        .eq('id', hotel.id)

      if (err) {
        console.error('[Parametres] Supabase error:', err)
        setError(`Erreur Supabase (${err.code}) : ${err.message}`)
        return
      }

      setHotel(prev => prev ? { ...prev, ...form } : null)
      setSuccess('Informations enregistrées avec succès.')
    } catch (err) {
      console.error('[Parametres] Unexpected error:', err)
      setError('Erreur inattendue lors de la sauvegarde.')
    } finally {
      setSaving(false)
    }
  }

  // ── Logo upload ──────────────────────────────────────────────────────────────

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !hotel?.id) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Format invalide — JPG, PNG ou WebP uniquement.'); return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 2 Mo."); return
    }

    setLogoUploading(true); setError(null); setSuccess(null)

    try {
      const storagePath = `${hotel.id}/logo`

      const { error: uploadErr } = await supabase.storage
        .from('hotel-logos')
        .upload(storagePath, file, { upsert: true, contentType: file.type })

      if (uploadErr) {
        console.error('[Logo] Storage upload error:', uploadErr)
        // Extraire le message d'un StorageError (ce n'est pas un JS Error)
        const storageMsg = (uploadErr as { message?: string }).message ?? JSON.stringify(uploadErr)
        const statusCode = (uploadErr as { statusCode?: string }).statusCode ?? ''
        throw new Error(`Storage [${statusCode}] : ${storageMsg}`)
      }

      const { data: { publicUrl } } = supabase.storage
        .from('hotel-logos')
        .getPublicUrl(storagePath)

      const { error: updateErr } = await supabase
        .from('hotels')
        .update({ logo_url: publicUrl })
        .eq('id', hotel.id)

      if (updateErr) {
        console.error('[Logo] hotels.logo_url update error:', updateErr)
        throw new Error(`DB update [${updateErr.code}] : ${updateErr.message}`)
      }

      setHotel(prev => prev ? { ...prev, logo_url: publicUrl } : null)
      setLogoCacheBust(Date.now())
      setSuccess('Logo mis à jour avec succès.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : JSON.stringify(err)
      console.error('[Logo] Final catch:', msg)
      setError(
        msg.includes('Bucket not found') || msg.includes('404')
          ? "Bucket 'hotel-logos' introuvable — créez-le dans Supabase Storage (public)."
          : msg.includes('403') || msg.includes('Unauthorized') || msg.includes('policy')
            ? `Accès refusé au Storage — vérifiez les policies RLS du bucket hotel-logos. (${msg})`
            : `Erreur upload logo : ${msg}`
      )
    } finally {
      setLogoUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // ── Change password ──────────────────────────────────────────────────────────

  const handleChangePassword = async () => {
    if (!userEmail) return
    setError(null); setSuccess(null)
    const { error: err } = await supabase.auth.resetPasswordForEmail(userEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (err) setError("Erreur lors de l'envoi de l'email.")
    else setSuccess('Email de réinitialisation envoyé. Vérifiez votre boîte.')
  }

  // ── 2FA helpers ──────────────────────────────────────────────────────────────

  const checkMfaStatus = async () => {
    const { data } = await supabase.auth.mfa.listFactors()
    const verified = data?.totp?.find(f => f.status === 'verified')
    if (verified) {
      setMfaEnabled(true)
      setMfaFactorId(verified.id)
    }
  }

  const handleStartEnroll = async () => {
    setMfaError(null)
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' })
    if (error || !data) {
      setMfaError('Erreur lors de la génération du QR code.')
      return
    }
    setEnrollData({ qr_code: data.totp.qr_code, secret: data.totp.secret, factorId: data.id })
    setMfaEnrolling(true)
  }

  const handleVerifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!enrollData) return
    setMfaVerifying(true)
    setMfaError(null)
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollData.factorId,
      code: mfaCode,
    })
    if (error) {
      setMfaError("Code incorrect. Réessayez avec un nouveau code de l'application.")
      setMfaCode('')
      setMfaVerifying(false)
      return
    }
    setMfaEnabled(true)
    setMfaFactorId(enrollData.factorId)
    setMfaEnrolling(false)
    setEnrollData(null)
    setMfaCode('')
    setMfaVerifying(false)
    setSuccess('Double authentification activée avec succès.')
  }

  const handleUnenroll = async () => {
    if (!mfaFactorId) return
    if (!window.confirm('Désactiver la double authentification ? Votre compte sera moins sécurisé.')) return
    setMfaDisabling(true)
    setMfaError(null)
    const { error } = await supabase.auth.mfa.unenroll({ factorId: mfaFactorId })
    if (error) {
      setMfaError('Erreur lors de la désactivation.')
      setMfaDisabling(false)
      return
    }
    setMfaEnabled(false)
    setMfaFactorId(null)
    setMfaDisabling(false)
    setSuccess('Double authentification désactivée.')
  }

  // ── Employee helpers ──────────────────────────────────────────────────────────

  const loadLoginLogs = async (hotelId: string) => {
    setLogsLoading(true)
    try {
      const { data } = await supabase
        .from('login_logs')
        .select('id, device, browser, created_at')
        .eq('hotel_id', hotelId)
        .order('created_at', { ascending: false })
        .limit(10)
      if (data) setLoginLogs(data as LoginLog[])
    } catch {
      // table may not exist yet — silently ignore
    } finally {
      setLogsLoading(false)
    }
  }

  const loadEmployees = async (hotelId: string) => {
    setEmpLoading(true)
    try {
      const { data, error: err } = await supabase
        .from('hotel_employees')
        .select('id, email, nom, role, status, created_at')
        .eq('hotel_id', hotelId)
        .order('created_at', { ascending: false })
      if (err) {
        console.warn('[Employees] Query error (table may not exist yet):', err.message)
      } else if (data) {
        setEmployees(data as Employee[])
      }
    } catch (e) {
      console.warn('[Employees] Unexpected error in loadEmployees:', e)
    } finally {
      setEmpLoading(false)
    }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hotel?.id) return
    setEmpError(null); setEmpSuccess(null)

    if (!inviteEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) {
      setEmpError('Adresse email invalide.'); return
    }
    if (!inviteNom.trim()) {
      setEmpError('Le nom est obligatoire.'); return
    }

    setInviting(true)
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('invite-employee', {
        body: { hotel_id: hotel.id, email: inviteEmail.trim(), nom: inviteNom.trim() },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      setEmpSuccess(`Invitation envoyée à ${inviteEmail.trim()}`)
      setInviteEmail('')
      setInviteNom('')
      await loadEmployees(hotel.id)
    } catch (err: any) {
      setEmpError(err?.message || "Erreur lors de l'invitation.")
    } finally {
      setInviting(false)
    }
  }

  const handleToggleEmployee = async (emp: Employee) => {
    if (!hotel?.id) return
    const newStatus = emp.status === 'active' ? 'inactive' : 'active'
    const { error: err } = await supabase
      .from('hotel_employees')
      .update({ status: newStatus })
      .eq('id', emp.id)
    if (err) { setEmpError('Erreur lors de la mise à jour.'); return }
    setEmployees(prev => prev.map(e => e.id === emp.id ? { ...e, status: newStatus } : e))
  }

  const handleDeleteEmployee = async (emp: Employee) => {
    if (!hotel?.id) return
    if (!window.confirm(`Supprimer ${emp.nom} (${emp.email}) ?`)) return
    const { error: err } = await supabase
      .from('hotel_employees')
      .delete()
      .eq('id', emp.id)
    if (err) { setEmpError('Erreur lors de la suppression.'); return }
    setEmployees(prev => prev.filter(e => e.id !== emp.id))
  }

  // ── Statut de l'abonnement ─────────────────────────────────────────────────

  const subBadge = () => {
    if (!hotel) return null
    const { subscription_status: s, trial_end } = hotel
    const expired = s === 'expired'
      || (s === 'trial' && (!trial_end || new Date(trial_end) <= new Date()))
    const isTrial = !expired && s === 'trial'
    const tone = expired ? 'danger' : isTrial ? 'primary' : 'success'
    const label = expired ? 'Expiré'
      : isTrial ? 'Essai gratuit'
      : s === 'starter' ? 'Starter'
      : s === 'business' ? 'Business'
      : 'Actif'
    const expiry = (!expired && s === 'trial' && trial_end)
      ? ` · jusqu'au ${new Date(trial_end).toLocaleDateString('fr-FR')}`
      : ''
    return <Badge tone={tone} dot>{label}{expiry}</Badge>
  }

  // ── Loading ───────────────────────────────────────────────────────────────────

  if (loading) {
    return <LoadingState label="Chargement des paramètres…" className="min-h-[60vh]" />
  }

  const pendingCount = employees.filter(e => e.status === 'pending').length

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <PageContainer>
      <PageHeader icon={Settings} title="Paramètres" subtitle="Établissement, compte, sécurité, employés et abonnement" />

      {error   && <StatusBanner text={error}   type="error"   onDismiss={() => setError(null)} />}
      {success && <StatusBanner text={success} type="success" onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[15rem_1fr]">
        {/* ── Navigation des sections ── */}
        <nav aria-label="Sections des paramètres" className="lg:sticky lg:top-6 lg:self-start">
          <ul role="tablist" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {TABS.map(({ key, label, desc, Icon }) => {
              const active = tab === key
              return (
                <li key={key} className="flex-shrink-0">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(key)}
                    className={`relative flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left transition-colors duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      active ? 'text-primary' : 'text-muted hover:bg-surface-muted hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-tab"
                        className="absolute inset-0 rounded-control border border-primary/15 bg-primary-soft"
                        transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
                      />
                    )}
                    <Icon size={18} className="relative flex-shrink-0" aria-hidden />
                    <span className="relative min-w-0">
                      <span className="block whitespace-nowrap text-body-sm font-semibold">{label}</span>
                      <span className="hidden truncate text-caption text-muted lg:block">{desc}</span>
                    </span>
                    {key === 'employes' && pendingCount > 0 && (
                      <span className="relative ml-auto rounded-full bg-warning-soft px-1.5 text-caption font-semibold text-warning">{pendingCount}</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* ── Contenu ── */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            role="tabpanel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
            className="min-w-0 space-y-6"
          >
            {tab === 'hotel' && (
              <>
                <Card title="Informations de l'établissement" description="Ces informations figurent sur vos fiches de police." icon={Building2}>
                  <form onSubmit={handleSave} className="space-y-4">
                    <FieldRow>
                      <Field label="Nom de l'hôtel" name="hotel_name" value={form.hotel_name}
                        onChange={onChange} required placeholder="Hôtel de la Paix" />
                      <Field label="Téléphone" name="phone" value={form.phone}
                        onChange={onChange} required type="tel"
                        placeholder="+221 77 000 00 00"
                        hint="Format : +221XXXXXXXXX ou 7XXXXXXXX" />
                    </FieldRow>
                    <Field label="Adresse complète" name="address" value={form.address}
                      onChange={onChange} placeholder="123 Rue Carnot" span />
                    <FieldRow>
                      <Field label="Ville" name="city" value={form.city}
                        onChange={onChange} placeholder="Dakar" />
                      <Field label="Email de contact" name="email" value={form.email}
                        onChange={onChange} type="email" placeholder="contact@monhotel.sn" />
                    </FieldRow>
                    <Field label="Site web" name="website" value={form.website}
                      onChange={onChange} type="url" placeholder="https://monhotel.sn"
                      hint="Optionnel" span />

                    <fieldset className="border-t border-line pt-4">
                      <legend className="sr-only">Informations légales</legend>
                      <p className="mb-3 text-overline uppercase text-subtle">Informations légales</p>
                      <FieldRow>
                        <Field label="N° registre de commerce" name="numero_registre"
                          value={form.numero_registre} onChange={onChange}
                          placeholder="RCCM SN-DKR-…" hint="Optionnel" />
                        <Field label="N° agrément hôtelier" name="numero_agrement"
                          value={form.numero_agrement} onChange={onChange}
                          placeholder="AGR-…" hint="Optionnel" />
                      </FieldRow>
                    </fieldset>

                    <div className="flex justify-end pt-2">
                      <Button type="submit" icon={Save} loading={saving} disabled={saving}>
                        {saving ? 'Enregistrement…' : 'Enregistrer'}
                      </Button>
                    </div>
                  </form>
                </Card>

                <Card title="Logo de l'hôtel" icon={ImageIcon}>
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-surface-muted">
                      {hotel?.logo_url ? (
                        <img
                          src={`${hotel.logo_url}?cb=${logoCacheBust}`}
                          alt="Logo hôtel"
                          className="h-full w-full object-contain p-1"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      ) : (
                        <Building2 size={32} className="text-subtle" aria-hidden />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="mb-3 text-body-sm text-muted">
                        Le logo s'affiche dans l'en-tête des fiches de police PDF générées.
                      </p>
                      <label className={buttonClasses({ variant: 'secondary' }) + ` cursor-pointer ${logoUploading ? 'pointer-events-none opacity-50' : ''}`}>
                        {logoUploading ? (
                          <><Spinner size={16} /> Téléchargement…</>
                        ) : (
                          <>{hotel?.logo_url ? <RefreshCw size={16} aria-hidden /> : <Upload size={16} aria-hidden />} {hotel?.logo_url ? 'Changer le logo' : 'Choisir un logo'}</>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={handleLogoUpload}
                          disabled={logoUploading}
                        />
                      </label>
                      <p className="mt-2 text-caption text-muted">JPG, PNG ou WebP · max 2 Mo</p>
                    </div>
                  </div>
                </Card>
              </>
            )}

            {tab === 'securite' && (
              <>
                <Card title="Compte utilisateur" icon={KeyRound}>
                  <div className="space-y-4">
                    <Input label="Adresse email" type="email" value={userEmail} disabled leftIcon={Mail} hint="Non modifiable" />
                    <Button variant="secondary" icon={Lock} onClick={handleChangePassword}>
                      Envoyer un lien de réinitialisation du mot de passe
                    </Button>
                  </div>
                </Card>

                <Card
                  title="Double authentification (2FA)"
                  description="Protégez votre compte avec Google Authenticator ou Authy."
                  icon={ShieldCheck}
                  action={<Badge tone={mfaEnabled ? 'success' : 'danger'} dot>{mfaEnabled ? 'Activé' : 'Inactif'}</Badge>}
                >
                  <div className="space-y-4">
                    {mfaError && <Alert tone="danger">{mfaError}</Alert>}

                    {!mfaEnabled && !mfaEnrolling && (
                      <Button icon={ShieldCheck} onClick={() => void handleStartEnroll()}>
                        Activer la double authentification
                      </Button>
                    )}

                    {mfaEnrolling && enrollData && (
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
                        <div className="text-center">
                          <div className="inline-block rounded-card border border-line bg-surface p-3 shadow-sm">
                            <img src={enrollData.qr_code} alt="QR Code 2FA" className="mx-auto h-44 w-44" />
                          </div>
                          <details className="mt-3 max-w-[13rem] text-left">
                            <summary className="cursor-pointer text-center text-caption text-muted hover:text-ink">Code secret (saisie manuelle)</summary>
                            <p className="mt-1.5 select-all break-all rounded-control border border-line bg-surface-muted px-3 py-2 font-mono text-caption text-muted">{enrollData.secret}</p>
                          </details>
                        </div>
                        <form onSubmit={e => void handleVerifyEnroll(e)} className="space-y-4">
                          <p className="text-body-sm text-muted">
                            Scannez ce QR code avec <strong className="text-ink">Google Authenticator</strong> ou <strong className="text-ink">Authy</strong>, puis entrez le code généré.
                          </p>
                          <Input
                            label="Code de vérification (6 chiffres)"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            placeholder="000000"
                            value={mfaCode}
                            onChange={e => setMfaCode(e.target.value.replace(/\D/g, ''))}
                            autoFocus
                            className="h-14 text-center font-display text-2xl tracking-[0.4em]"
                          />
                          <div className="flex gap-3">
                            <Button
                              variant="secondary"
                              className="flex-1"
                              onClick={() => { setMfaEnrolling(false); setEnrollData(null); setMfaCode(''); setMfaError(null) }}
                            >
                              Annuler
                            </Button>
                            <Button type="submit" className="flex-1" loading={mfaVerifying} disabled={mfaVerifying || mfaCode.length !== 6}>
                              {mfaVerifying ? 'Vérification…' : 'Confirmer'}
                            </Button>
                          </div>
                        </form>
                      </div>
                    )}

                    {mfaEnabled && !mfaEnrolling && (
                      <Button variant="secondary" icon={Power} className="text-danger" loading={mfaDisabling} disabled={mfaDisabling} onClick={() => void handleUnenroll()}>
                        {mfaDisabling ? 'Désactivation…' : 'Désactiver le 2FA'}
                      </Button>
                    )}
                  </div>
                </Card>
              </>
            )}

            {tab === 'employes' && (
              <>
                <Card
                  title="Inviter un employé"
                  description="Vos réceptionnistes pourront scanner, consulter l'historique et générer des fiches, sans accès aux paramètres ni à la facturation."
                  icon={UserPlus}
                >
                  <form onSubmit={handleInvite} className="space-y-4">
                    {empError   && <Alert tone="danger">{empError}</Alert>}
                    {empSuccess && <Alert tone="success">{empSuccess}</Alert>}
                    <FieldRow>
                      <Input label="Nom complet" placeholder="Marie Diop" value={inviteNom} onChange={e => setInviteNom(e.target.value)} />
                      <Input label="Email" type="email" placeholder="marie@monhotel.sn" leftIcon={Mail} value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
                    </FieldRow>
                    <div className="flex justify-end">
                      <Button type="submit" icon={UserPlus} loading={inviting} disabled={inviting}>
                        {inviting ? 'Envoi…' : 'Inviter un employé'}
                      </Button>
                    </div>
                  </form>
                </Card>

                <Card title="Équipe" description={employees.length ? `${employees.length} membre${employees.length > 1 ? 's' : ''}` : undefined} icon={Users} padding="none">
                  {empLoading ? (
                    <div className="flex justify-center py-8"><Spinner size={20} className="text-primary" /></div>
                  ) : employees.length === 0 ? (
                    <EmptyState compact illustration="list" title="Aucun employé pour le moment" description="Invitez votre première réceptionniste avec le formulaire ci-dessus." />
                  ) : (
                    <ul className="divide-y divide-line">
                      {employees.map(emp => (
                        <li key={emp.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft font-display text-body-sm font-bold text-primary">
                              {(emp.nom || emp.email).charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-body-sm font-semibold text-ink">{emp.nom}</p>
                              <p className="truncate text-caption text-muted">{emp.email}</p>
                            </div>
                            <Badge
                              size="sm"
                              dot
                              className="ml-1 flex-shrink-0"
                              tone={emp.status === 'active' ? 'success' : emp.status === 'pending' ? 'warning' : 'neutral'}
                            >
                              {emp.status === 'active' ? 'Actif' : emp.status === 'pending' ? 'Invitation envoyée' : 'Inactif'}
                            </Badge>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {emp.status !== 'pending' && (
                              <Button size="sm" variant={emp.status === 'active' ? 'secondary' : 'soft'} icon={Power} onClick={() => handleToggleEmployee(emp)}>
                                {emp.status === 'active' ? 'Désactiver' : 'Réactiver'}
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" icon={Trash2} className="text-danger hover:bg-danger-soft" onClick={() => handleDeleteEmployee(emp)}>
                              Supprimer
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </>
            )}

            {tab === 'abonnement' && (
              <Card title="Abonnement" icon={CreditCard}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-body-sm text-muted">Statut de l'accès</p>
                    {subBadge()}
                  </div>
                  {hotel && ['trial', 'expired'].includes(hotel.subscription_status) ? (
                    <a href="/subscribe" className={buttonClasses()}>
                      <CreditCard size={16} aria-hidden /> Passer à l'abonnement
                    </a>
                  ) : (
                    <a href="mailto:perceptasn@gmail.com?subject=Abonnement%20Check-in%20Express" className={buttonClasses({ variant: 'secondary' })}>
                      <Mail size={16} aria-hidden /> Nous contacter
                    </a>
                  )}
                </div>
              </Card>
            )}

            {tab === 'connexions' && (
              <Card title="Connexions récentes" icon={History} padding="none">
                {logsLoading ? (
                  <div className="flex justify-center py-8"><Spinner size={20} className="text-primary" /></div>
                ) : loginLogs.length === 0 ? (
                  <EmptyState compact illustration="list" title="Aucune connexion enregistrée" description="Vos prochaines connexions apparaîtront ici." />
                ) : (
                  <ul className="divide-y divide-line">
                    {loginLogs.map((log, idx) => {
                      const DeviceIcon = log.device === 'mobile' ? Smartphone : Monitor
                      const date = new Date(log.created_at)
                      const label = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
                        + ' à ' + date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                      return (
                        <li key={log.id} className="flex items-center justify-between gap-3 px-5 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-surface-muted text-muted">
                              <DeviceIcon size={17} aria-hidden />
                            </span>
                            <div className="min-w-0">
                              <p className="text-body-sm font-medium text-ink">
                                {log.browser ?? 'Navigateur inconnu'} · {log.device === 'mobile' ? 'Mobile' : 'Bureau'}
                              </p>
                              <p className="text-caption text-muted">{label}</p>
                            </div>
                          </div>
                          {idx === 0 && <Badge tone="success" size="sm" dot>Actuelle</Badge>}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer légal */}
      <footer className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-line pt-4 pb-4 text-caption text-muted">
        <a href="/cgu" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[2.5rem] items-center transition-colors hover:text-primary sm:min-h-0">CGU</a>
        <span aria-hidden>·</span>
        <a href="/confidentialite" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[2.5rem] items-center transition-colors hover:text-primary sm:min-h-0">Politique de confidentialité</a>
        <span aria-hidden>·</span>
        <a href="mailto:perceptasn@gmail.com" className="inline-flex min-h-[2.5rem] items-center transition-colors hover:text-primary sm:min-h-0">perceptasn@gmail.com</a>
      </footer>
    </PageContainer>
  )
}

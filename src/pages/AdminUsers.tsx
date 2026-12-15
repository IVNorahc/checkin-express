import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { CalendarPlus, MoreHorizontal, Pause, Play, Plus, Power, RefreshCw, Search, Trash2, UserPlus, Users } from 'lucide-react'
import AdminHeader from '../components/AdminHeader'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Badge, Button, Card, Dropdown, EmptyState, Input, Modal, Select, Skeleton, Table, TBody, TD, TH, THead, TR, type DropdownItem } from '../components/ui'
import { buttonClasses } from '../components/ui/styles'
async function callAdminApi(action: string, params?: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action, ...params },
  })
  if (error) throw error
  return data
}

interface Hotel {
  id: string
  hotel_name: string
  email: string
  subscription_status: string
  status: string
  trial_end: string
  created_at: string
  last_sign_in_at?: string
  ocr_scans_used?: number
  user_id: string
}

interface CreateForm {
  email: string
  password: string
  hotel_name: string
  phone: string
  address: string
  city: string
  country: string
  subscription_status: string
  trial_days: number
}

const EMPTY_FORM: CreateForm = {
  email: '',
  password: '',
  hotel_name: '',
  phone: '',
  address: '',
  city: '',
  country: 'Sénégal',
  subscription_status: 'trial',
  trial_days: 7,
}

const AdminUsers: React.FC = () => {
  const [hotels, setHotels] = useState<Hotel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'trial' | 'starter' | 'business' | 'expired'>('all')

  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState<CreateForm>(EMPTY_FORM)
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createSuccess, setCreateSuccess] = useState<string | null>(null)

  const fetchHotels = async () => {
    setLoading(true)
    setError(null)
    try {
      const { hotels: data } = await callAdminApi('listHotels')
      setHotels(data ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void fetchHotels() }, [])

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleSuspend = async (hotel: Hotel) => {
    if (!confirm(`Suspendre le compte de ${hotel.hotel_name} ?`)) return
    try {
      await callAdminApi('updateHotel', { hotelId: hotel.id, updateData: { status: 'suspended' } })
      void fetchHotels()
    } catch (err) { alert('Erreur : ' + String(err)) }
  }

  const handleDeactivate = async (hotel: Hotel) => {
    if (!confirm(`Désactiver définitivement ${hotel.hotel_name} ?`)) return
    try {
      await callAdminApi('updateHotel', { hotelId: hotel.id, updateData: { status: 'disabled' } })
      void fetchHotels()
    } catch (err) { alert('Erreur : ' + String(err)) }
  }

  const handleReactivate = async (hotel: Hotel) => {
    if (!confirm(`Réactiver ${hotel.hotel_name} ?`)) return
    try {
      await callAdminApi('updateHotel', { hotelId: hotel.id, updateData: { status: 'active' } })
      void fetchHotels()
    } catch (err) { alert('Erreur : ' + String(err)) }
  }

  const handleExtendTrial = async (hotel: Hotel, days: number) => {
    if (!confirm(`Prolonger le trial de ${hotel.hotel_name} de ${days} jours ?`)) return
    const end = new Date(); end.setDate(end.getDate() + days)
    try {
      await callAdminApi('updateHotel', {
        hotelId: hotel.id,
        updateData: { subscription_status: 'trial', trial_end: end.toISOString(), status: 'active' },
      })
      void fetchHotels()
    } catch (err) { alert('Erreur : ' + String(err)) }
  }

  const handleDelete = async (hotel: Hotel) => {
    if (!confirm(`⚠️ Supprimer DÉFINITIVEMENT le compte de ${hotel.hotel_name} (${hotel.email}) ?\n\nAction irréversible.`)) return
    try {
      await callAdminApi('deleteHotel', { hotelId: hotel.id, userId: hotel.user_id })
      void fetchHotels()
    } catch (err) { alert('Erreur suppression : ' + String(err)) }
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError(null)
    setCreateSuccess(null)
    setCreateLoading(true)
    try {
      await callAdminApi('createHotelAccount', {
        email: createForm.email.trim(),
        password: createForm.password,
        hotel_name: createForm.hotel_name.trim(),
        phone: createForm.phone.trim(),
        address: createForm.address.trim() || undefined,
        city: createForm.city.trim() || undefined,
        country: createForm.country,
        subscription_status: createForm.subscription_status,
        trial_days: Number(createForm.trial_days),
      })
      setCreateSuccess(`✅ Compte créé pour ${createForm.email}`)
      setCreateForm(EMPTY_FORM)
      void fetchHotels()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erreur lors de la création')
    } finally {
      setCreateLoading(false)
    }
  }

  // ── Badges ─────────────────────────────────────────────────────────────────

  const subBadge = (hotel: Hotel) => {
    const isExpired = hotel.subscription_status === 'trial' && new Date(hotel.trial_end) < new Date()
    if (isExpired) return <Badge tone="danger" size="sm">Expiré</Badge>
    const tones: Record<string, 'warning' | 'success' | 'primary'> = { trial: 'warning', starter: 'success', business: 'primary' }
    const labels: Record<string, string> = { trial: 'Trial', starter: 'Starter', business: 'Business' }
    return (
      <Badge tone={tones[hotel.subscription_status] ?? 'neutral'} size="sm">
        {labels[hotel.subscription_status] ?? hotel.subscription_status}
        {hotel.subscription_status === 'trial' && hotel.trial_end && (
          <span className="ml-1 opacity-70">
            ({Math.max(0, Math.ceil((new Date(hotel.trial_end).getTime() - Date.now()) / 86_400_000))}j)
          </span>
        )}
      </Badge>
    )
  }

  const statusBadge = (status: string) => {
    const tones: Record<string, 'success' | 'warning' | 'danger'> = { active: 'success', suspended: 'warning', disabled: 'danger' }
    const labels: Record<string, string> = { active: 'Actif', suspended: 'Suspendu', disabled: 'Désactivé' }
    return <Badge tone={tones[status] ?? 'neutral'} size="sm" dot>{labels[status] ?? status}</Badge>
  }

  const rowActions = (hotel: Hotel, isExpiredTrial: boolean): DropdownItem[] => {
    const items: DropdownItem[] = []
    if (hotel.status === 'active' && !isExpiredTrial) {
      items.push({ label: 'Suspendre', icon: Pause, onSelect: () => handleSuspend(hotel) })
      items.push({ label: 'Désactiver', icon: Power, onSelect: () => handleDeactivate(hotel) })
    }
    if (hotel.status === 'suspended' || hotel.status === 'disabled' || isExpiredTrial) {
      items.push({ label: 'Réactiver', icon: Play, onSelect: () => handleReactivate(hotel) })
    }
    items.push({ label: 'Prolonger le trial de 7 jours', icon: CalendarPlus, onSelect: () => handleExtendTrial(hotel, 7) })
    items.push({ label: 'Prolonger le trial de 30 jours', icon: CalendarPlus, onSelect: () => handleExtendTrial(hotel, 30) })
    items.push({ type: 'separator' })
    items.push({ label: 'Supprimer le compte', icon: Trash2, danger: true, onSelect: () => handleDelete(hotel) })
    return items
  }

  // ── Filtres ───────────────────────────────────────────────────────────────

  const now = new Date()
  const filtered = hotels
    .filter(h => {
      const q = search.toLowerCase()
      if (q && !h.hotel_name?.toLowerCase().includes(q) && !h.email?.toLowerCase().includes(q)) return false
      if (filter === 'all') return true
      if (filter === 'expired') return h.subscription_status === 'trial' && new Date(h.trial_end) < now
      return h.subscription_status === filter
    })

  const counts = {
    all:      hotels.length,
    trial:    hotels.filter(h => h.subscription_status === 'trial' && new Date(h.trial_end) >= now).length,
    expired:  hotels.filter(h => h.subscription_status === 'trial' && new Date(h.trial_end) < now).length,
    starter:  hotels.filter(h => h.subscription_status === 'starter').length,
    business: hotels.filter(h => h.subscription_status === 'business').length,
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const FILTERS = [
    { key: 'all', label: 'Tous' },
    { key: 'trial', label: 'Trial' },
    { key: 'expired', label: 'Expirés' },
    { key: 'starter', label: 'Starter' },
    { key: 'business', label: 'Business' },
  ] as const
  const setCF = <K extends keyof CreateForm>(k: K, v: CreateForm[K]) => setCreateForm(f => ({ ...f, [k]: v }))

  return (
    <div className="min-h-screen bg-canvas">
      <AdminHeader />

      <PageContainer>
        <PageHeader
          icon={Users}
          eyebrow="Administration"
          title="Gestion des utilisateurs"
          subtitle={`${hotels.length} établissement${hotels.length > 1 ? 's' : ''} inscrit${hotels.length > 1 ? 's' : ''}`}
          actions={
            <>
              <Button variant="secondary" icon={RefreshCw} onClick={fetchHotels} loading={loading}>Actualiser</Button>
              <Button icon={Plus} onClick={() => { setShowCreate(true); setCreateError(null); setCreateSuccess(null) }}>
                Créer un compte
              </Button>
            </>
          }
        />

        {/* ── Recherche + filtres ── */}
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="lg:max-w-sm lg:flex-1">
            <Input aria-label="Rechercher" placeholder="Rechercher hôtel ou email…" leftIcon={Search} value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div role="tablist" aria-label="Filtrer par formule" className="flex flex-wrap gap-1.5">
            {FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-body-sm font-medium transition duration-base ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  filter === key ? 'border-primary bg-primary text-white shadow-xs' : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                {label}
                <span className={`rounded-full px-1.5 text-caption ${filter === key ? 'bg-white/20' : 'bg-surface-muted'}`}>{counts[key]}</span>
              </button>
            ))}
          </div>
        </div>

        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}

        {loading ? (
          <Card padding="none">
            <div className="space-y-4 p-5">
              {[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-10 w-full" rounded="rounded-control" />)}
            </div>
          </Card>
        ) : filtered.length === 0 ? (
          <Card padding="none">
            <EmptyState compact illustration="list" title="Aucun résultat" description="Aucun établissement ne correspond à la recherche ou au filtre." />
          </Card>
        ) : (
          <>
            {/* ── Desktop : tableau ── */}
            <div className="hidden lg:block">
              <p className="mb-2 text-caption text-muted" role="status">
                {filtered.length} hôtel{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''}
              </p>
              <Table caption="Établissements">
                <THead>
                  <tr>
                    <TH>Hôtel</TH>
                    <TH>Plan</TH>
                    <TH>Statut</TH>
                    <TH>Créé le</TH>
                    <TH>Fin essai</TH>
                    <TH>Dernière connexion</TH>
                    <TH align="right">Scans</TH>
                    <TH align="right"><span className="sr-only">Actions</span></TH>
                  </tr>
                </THead>
                <TBody>
                  {filtered.map(hotel => {
                    const isExpiredTrial = hotel.subscription_status === 'trial' && new Date(hotel.trial_end) < now
                    return (
                      <TR key={hotel.id}>
                        <TD className="max-w-[16rem]">
                          <p className="truncate font-semibold text-ink">{hotel.hotel_name || '—'}</p>
                          <p className="truncate text-caption text-muted">{hotel.email}</p>
                        </TD>
                        <TD>{subBadge(hotel)}</TD>
                        <TD>{statusBadge(hotel.status)}</TD>
                        <TD className="whitespace-nowrap text-caption text-muted">{new Date(hotel.created_at).toLocaleDateString('fr-FR')}</TD>
                        <TD className="whitespace-nowrap text-caption text-muted">{hotel.trial_end ? new Date(hotel.trial_end).toLocaleDateString('fr-FR') : '—'}</TD>
                        <TD className="whitespace-nowrap text-caption text-muted">
                          {hotel.last_sign_in_at ? new Date(hotel.last_sign_in_at).toLocaleDateString('fr-FR') : 'Jamais'}
                        </TD>
                        <TD align="right" className="tabular-nums text-muted">{hotel.ocr_scans_used ?? 0}</TD>
                        <TD align="right">
                          <Dropdown
                            trigger={<MoreHorizontal size={16} />}
                            triggerLabel={`Actions pour ${hotel.hotel_name}`}
                            triggerClassName={buttonClasses({ variant: 'ghost', size: 'sm' }) + ' !px-2'}
                            items={rowActions(hotel, isExpiredTrial)}
                          />
                        </TD>
                      </TR>
                    )
                  })}
                </TBody>
              </Table>
            </div>

            {/* ── Mobile : cartes ── */}
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
              {filtered.map(hotel => {
                const isExpiredTrial = hotel.subscription_status === 'trial' && new Date(hotel.trial_end) < now
                return (
                  <li key={hotel.id} className="rounded-card border border-line bg-surface p-4 shadow-xs">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{hotel.hotel_name || '—'}</p>
                        <p className="truncate text-caption text-muted">{hotel.email}</p>
                        <p className="mt-0.5 text-caption text-muted">Inscrit le {new Date(hotel.created_at).toLocaleDateString('fr-FR')}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {subBadge(hotel)}
                        {statusBadge(hotel.status)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                      <p className="text-caption text-muted">
                        {hotel.ocr_scans_used ?? 0} scans
                        {hotel.trial_end && <> · Fin essai {new Date(hotel.trial_end).toLocaleDateString('fr-FR')}</>}
                      </p>
                      <Dropdown
                        trigger={<><MoreHorizontal size={16} /> Actions</>}
                        triggerLabel={`Actions pour ${hotel.hotel_name}`}
                        triggerClassName={buttonClasses({ variant: 'secondary', size: 'sm' })}
                        items={rowActions(hotel, isExpiredTrial)}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </PageContainer>

      {/* ── Modale création compte hôtel ── */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        dismissible={!createLoading}
        size="lg"
        title="Créer un compte hôtel"
        description="Le compte est créé immédiatement avec un mot de passe temporaire."
      >
        <form onSubmit={handleCreateAccount} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Email" type="email" required placeholder="hotel@exemple.com" value={createForm.email} onChange={e => setCF('email', e.target.value)} />
            <Input label="Mot de passe temporaire" type="text" required placeholder="MotDePasse123!" value={createForm.password} onChange={e => setCF('password', e.target.value)} />
            <Input label="Nom de l'hôtel" required placeholder="Hôtel Terrou-Bi" value={createForm.hotel_name} onChange={e => setCF('hotel_name', e.target.value)} />
            <Input label="Téléphone" type="tel" required placeholder="+221 33 123 45 67" value={createForm.phone} onChange={e => setCF('phone', e.target.value)} />
            <Input label="Ville" placeholder="Dakar" value={createForm.city} onChange={e => setCF('city', e.target.value)} />
            <Select
              label="Pays"
              value={createForm.country}
              onChange={e => setCF('country', e.target.value)}
              options={["Sénégal", "France", "Belgique", "Suisse", "Maroc", "Tunisie", "Côte d'Ivoire", "Mali", "Autre"].map(c => ({ value: c, label: c }))}
            />
            <Input label="Adresse" placeholder="123 Rue de la République" value={createForm.address} onChange={e => setCF('address', e.target.value)} containerClassName="sm:col-span-2" />
            <Select
              label="Plan"
              value={createForm.subscription_status}
              onChange={e => setCF('subscription_status', e.target.value)}
              options={[
                { value: 'trial', label: 'Trial' },
                { value: 'starter', label: 'Starter' },
                { value: 'business', label: 'Business' },
                { value: 'active', label: 'Active' },
              ]}
            />
            <Input label="Durée trial (jours)" type="number" min={1} max={365} value={createForm.trial_days} onChange={e => setCF('trial_days', Number(e.target.value))} />
          </div>

          {createError && <Alert tone="danger">{createError}</Alert>}
          {createSuccess && <Alert tone="success">{createSuccess}</Alert>}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowCreate(false)} disabled={createLoading}>Annuler</Button>
            <Button type="submit" icon={UserPlus} loading={createLoading} disabled={createLoading}>
              {createLoading ? 'Création…' : 'Créer le compte'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default AdminUsers

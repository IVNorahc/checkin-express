import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Pencil, DoorOpen, X, Clock, Camera, Download, Eye, Save, Hash } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useHotel } from '../contexts/HotelContext'
import { getDB } from '../lib/db'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Badge, Button, Card, EmptyState, Input, LoadingState, Modal, Pagination, Select, Table, TBody, TD, TH, THead, TR, Tooltip } from '../components/ui'

const PAGE_SIZE = 20

interface Client {
  id: string
  hotel_id: string
  nom: string
  prenoms: string
  date_naissance: string
  lieu_naissance: string
  nationalite: string
  document_type: string
  numero_document: string
  date_delivrance: string
  date_expiration: string
  chambre: string
  profession: string
  domicile: string
  venant_de: string
  allant_a: string
  objet_voyage: string
  nb_enfants: string
  immatriculation: string
  signature: string
  created_at: string
  numero_registre?: string
  checkout_status?: 'present' | 'departed'
  checkout_date?: string | null
}

function EditModal({
  client,
  onClose,
  onSaved,
}: {
  client: Client
  onClose: () => void
  onSaved: (updated: Client) => void
}) {
  const [form, setForm] = useState({
    nom: client.nom ?? '',
    prenoms: client.prenoms ?? '',
    date_naissance: client.date_naissance ? client.date_naissance.slice(0, 10) : '',
    nationalite: client.nationalite ?? '',
    numero_document: client.numero_document ?? '',
    chambre: client.chambre ?? '',
    venant_de: client.venant_de ?? '',
    allant_a: client.allant_a ?? '',
    objet_voyage: client.objet_voyage ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const setField = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  const handleSave = async () => {
    setSaving(true)
    setSaveError(null)
    try {
      const { error: updateError } = await supabase
        .from('clients')
        .update({
          nom: form.nom,
          prenoms: form.prenoms,
          date_naissance: form.date_naissance || null,
          nationalite: form.nationalite,
          numero_document: form.numero_document,
          chambre: form.chambre,
          venant_de: form.venant_de,
          allant_a: form.allant_a,
          objet_voyage: form.objet_voyage,
        })
        .eq('id', client.id)

      if (updateError) throw updateError

      // Best-effort IndexedDB sync (match par documentNumber original)
      try {
        const db = getDB()
        const existing = await db.clients
          .where('documentNumber')
          .equals(client.numero_document)
          .first()
        if (existing?.id !== undefined) {
          await db.clients.update(existing.id, {
            surname: form.nom,
            givenNames: form.prenoms,
            dateOfBirth: form.date_naissance,
            nationality: form.nationalite,
            documentNumber: form.numero_document,
            roomNumber: form.chambre,
          })
        }
      } catch {
        // DB non initialisée ou enregistrement absent — non bloquant
      }

      const updated: Client = {
        ...client,
        nom: form.nom,
        prenoms: form.prenoms,
        date_naissance: form.date_naissance,
        nationalite: form.nationalite,
        numero_document: form.numero_document,
        chambre: form.chambre,
        venant_de: form.venant_de,
        allant_a: form.allant_a,
        objet_voyage: form.objet_voyage,
      }
      setSuccess(true)
      setTimeout(() => {
        onSaved(updated)
        onClose()
      }, 1200)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setSaveError(`Erreur lors de la sauvegarde : ${msg}`)
    } finally {
      setSaving(false)
    }
  }

  const FIELDS: { label: string; field: keyof typeof form; type: string }[] = [
    { label: 'Nom', field: 'nom', type: 'text' },
    { label: 'Prénoms', field: 'prenoms', type: 'text' },
    { label: 'Date de naissance', field: 'date_naissance', type: 'date' },
    { label: 'Nationalité', field: 'nationalite', type: 'text' },
    { label: 'N° document', field: 'numero_document', type: 'text' },
    { label: 'Chambre', field: 'chambre', type: 'text' },
    { label: 'Venant de', field: 'venant_de', type: 'text' },
    { label: 'Allant à', field: 'allant_a', type: 'text' },
    { label: 'Objet du voyage', field: 'objet_voyage', type: 'text' },
  ]

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      title={<span className="flex items-center gap-2"><Pencil size={16} className="text-primary" aria-hidden /> Modifier la fiche</span>}
      description={`${client.nom ?? ''} ${client.prenoms ?? ''}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button icon={Save} onClick={handleSave} loading={saving} disabled={saving || success}>
            {saving ? 'Enregistrement…' : success ? 'Enregistré' : 'Enregistrer'}
          </Button>
        </>
      }
    >
      {success && <Alert tone="success" className="mb-4">Fiche mise à jour avec succès !</Alert>}
      {saveError && <Alert tone="danger" className="mb-4">{saveError}</Alert>}
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        {FIELDS.map(({ label, field, type }) => (
          <Input
            key={field}
            label={label}
            type={type}
            value={form[field]}
            onChange={setField(field)}
            disabled={saving || success}
          />
        ))}
      </div>
    </Modal>
  )
}

function ClientModal({ client, onClose }: { client: Client; onClose: () => void }) {
  const fmt = (v: string | undefined | null) => v || '—'
  const fmtDate = (v: string | undefined | null) => {
    if (!v) return '—'
    try { return new Date(v).toLocaleDateString('fr-FR') } catch { return v }
  }

  const fields: { label: string; value: string }[] = [
    { label: 'N° Registre', value: fmt(client.numero_registre) },
    { label: 'Nom', value: fmt(client.nom) },
    { label: 'Prénoms', value: fmt(client.prenoms) },
    { label: 'Date de naissance', value: fmtDate(client.date_naissance) },
    { label: 'Lieu de naissance', value: fmt(client.lieu_naissance) },
    { label: 'Nationalité', value: fmt(client.nationalite) },
    { label: 'Type de document', value: fmt(client.document_type) },
    { label: 'N° document', value: fmt(client.numero_document) },
    { label: 'Date de délivrance', value: fmtDate(client.date_delivrance) },
    { label: "Date d'expiration", value: fmtDate(client.date_expiration) },
    { label: 'Chambre', value: fmt(client.chambre) },
    { label: 'Profession', value: fmt(client.profession) },
    { label: 'Domicile habituel', value: fmt(client.domicile) },
    { label: 'Venant de', value: fmt(client.venant_de) },
    { label: 'Allant à', value: fmt(client.allant_a) },
    { label: 'Objet du voyage', value: fmt(client.objet_voyage) },
    { label: "Date d'arrivée", value: fmtDate(client.created_at) },
  ]

  const present = (client.checkout_status ?? 'present') === 'present'
  return (
    <Modal
      open
      onClose={onClose}
      title={`${client.nom ?? ''} ${client.prenoms ?? ''}`}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {client.numero_registre && <Badge tone="primary" size="sm" icon={Hash}>{client.numero_registre}</Badge>}
          <Badge tone={present ? 'success' : 'neutral'} size="sm" dot>{present ? 'Présent' : 'Parti'}</Badge>
        </span>
      }
      footer={<Button onClick={onClose}>Fermer</Button>}
    >
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {fields.map(({ label, value }) => (
          <div key={label} className="min-w-0 rounded-control bg-surface-muted/60 px-3 py-2">
            <dt className="text-overline uppercase text-subtle">{label}</dt>
            <dd className="mt-0.5 break-words text-body-sm font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}

export default function Historique() {
  const navigate = useNavigate()
  const { hotelId: ctxHotelId } = useHotel()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all')
  const [nationaliteFilter, setNationaliteFilter] = useState('')
  const [chambreFilter, setChambreFilter] = useState('')
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [checkingOut, setCheckingOut] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)

  const handleClientSaved = (updated: Client) => {
    setClients(prev => prev.map(c => c.id === updated.id ? updated : c))
  }

  const handleCheckout = async (clientId: string) => {
    if (checkingOut.has(clientId)) return
    setCheckingOut(prev => new Set(prev).add(clientId))
    try {
      const ts = new Date().toISOString()
      const { error } = await supabase
        .from('clients')
        .update({ checkout_status: 'departed', checkout_date: ts })
        .eq('id', clientId)
      if (!error) {
        setClients(prev =>
          prev.map(c => c.id === clientId ? { ...c, checkout_status: 'departed' as const, checkout_date: ts } : c)
        )
      }
    } finally {
      setCheckingOut(prev => { const s = new Set(prev); s.delete(clientId); return s })
    }
  }


  useEffect(() => {
    const loadClients = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        // Use hotel_id from context (employee or owner), fall back to owner lookup
        let hotelId: string | null = ctxHotelId

        if (!hotelId) {
          const { data: hotelData } = await supabase
            .from('hotels')
            .select('id')
            .eq('user_id', user.id)
            .single()
          hotelId = hotelData?.id ?? null
        }

        if (!hotelId) {
          setClients([])
          return
        }

        const { data: clientsData, error: clientsError } = await supabase
          .from('clients')
          .select('*')
          .eq('hotel_id', hotelId)
          .order('created_at', { ascending: false })

        if (clientsError) {
          console.error('Erreur chargement clients:', clientsError)
          setError('Erreur lors du chargement des clients')
          return
        }

        setClients(clientsData || [])
      } catch (err) {
        console.error('Erreur:', err)
        setError('Erreur lors du chargement')
      } finally {
        setLoading(false)
      }
    }

    loadClients()
  }, [ctxHotelId])

  const nationalites = useMemo(() => {
    const set = new Set(clients.map(c => c.nationalite).filter(Boolean))
    return Array.from(set).sort()
  }, [clients])

  const chambres = useMemo(() => {
    const set = new Set(clients.map(c => c.chambre).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  }, [clients])

  const presentCount = useMemo(
    () => clients.filter(c => (c.checkout_status ?? 'present') === 'present').length,
    [clients],
  )
  const resetFilters = () => { setSearch(''); setDateFilter('all'); setNationaliteFilter(''); setChambreFilter(''); setPage(1) }
  const hasActiveFilters = search !== '' || dateFilter !== 'all' || nationaliteFilter !== '' || chambreFilter !== ''

  const filteredClients = useMemo(() => {
    const q = search.toLowerCase().trim()
    const now = new Date()

    return clients.filter(client => {
      // Recherche texte : nom, prénom, chambre, n° document
      if (q) {
        const inNom = (client.nom ?? '').toLowerCase().includes(q)
        const inPrenoms = (client.prenoms ?? '').toLowerCase().includes(q)
        const inChambre = (client.chambre ?? '').toLowerCase().includes(q)
        const inDoc = (client.numero_document ?? '').toLowerCase().includes(q)
        if (!inNom && !inPrenoms && !inChambre && !inDoc) return false
      }

      // Filtre date
      if (dateFilter !== 'all') {
        const d = new Date(client.created_at)
        if (dateFilter === 'today') {
          if (d.toDateString() !== now.toDateString()) return false
        } else if (dateFilter === 'week') {
          const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7)
          if (d < weekAgo) return false
        } else if (dateFilter === 'month') {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false
        }
      }

      // Filtre nationalité
      if (nationaliteFilter && client.nationalite !== nationaliteFilter) return false

      // Filtre chambre
      if (chambreFilter && client.chambre !== chambreFilter) return false

      return true
    })
  }, [clients, search, dateFilter, nationaliteFilter, chambreFilter])

  const handleExportCSV = () => {
    const headers = ['N° Registre', 'Nom', 'Prénoms', 'Type pièce', 'N° document', 'Chambre', 'Date check-in', 'Nationalité', 'Profession', 'Objet du voyage']
    const csvData = filteredClients.map(client => [
      client.numero_registre || '',
      client.nom,
      client.prenoms,
      client.document_type,
      client.numero_document,
      client.chambre || '',
      new Date(client.created_at).toLocaleDateString('fr-FR'),
      client.nationalite,
      client.profession || '',
      client.objet_voyage || ''
    ])

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `historique-clients-${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return <LoadingState label="Chargement de l'historique…" className="min-h-[60vh]" />
  }

  if (error) {
    return (
      <PageContainer>
        <Alert
          tone="danger"
          title="Impossible de charger l'historique"
          action={<Button size="sm" variant="secondary" onClick={() => window.location.reload()}>Réessayer</Button>}
        >
          {error}
        </Alert>
      </PageContainer>
    )
  }

  const pageCount = Math.max(1, Math.ceil(filteredClients.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageClients = filteredClients.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const isPresent = (c: Client) => (c.checkout_status ?? 'present') === 'present'

  const DATE_FILTERS: { v: typeof dateFilter; label: string }[] = [
    { v: 'all', label: 'Toutes' },
    { v: 'today', label: "Aujourd'hui" },
    { v: 'week', label: '7 jours' },
    { v: 'month', label: 'Ce mois' },
  ]

  const emptyState = (
    <Card padding="none">
      {hasActiveFilters ? (
        <EmptyState
          illustration="list"
          title="Aucun résultat"
          description="Aucun client ne correspond aux filtres sélectionnés."
          action={{ label: 'Réinitialiser les filtres', icon: X, onClick: resetFilters }}
        />
      ) : (
        <EmptyState
          illustration="scan"
          title="Aucun check-in effectué"
          description="Scannez la pièce d'identité de votre premier client : sa fiche apparaîtra ici."
          action={{ label: 'Scanner un document', icon: Camera, onClick: () => navigate('/scan') }}
        />
      )}
    </Card>
  )

  return (
    <div>
      {selectedClient && (
        <ClientModal client={selectedClient} onClose={() => setSelectedClient(null)} />
      )}
      {editingClient && (
        <EditModal
          client={editingClient}
          onClose={() => setEditingClient(null)}
          onSaved={handleClientSaved}
        />
      )}

      <PageContainer>
        <PageHeader
          icon={Clock}
          title="Historique des clients"
          subtitle={`${clients.length} check-in${clients.length > 1 ? 's' : ''} · ${presentCount} client${presentCount > 1 ? 's' : ''} présent${presentCount > 1 ? 's' : ''}`}
          actions={
            <Button variant="secondary" icon={Download} onClick={handleExportCSV} disabled={filteredClients.length === 0}>
              Exporter CSV
            </Button>
          }
        />

        {/* ── Recherche + filtres ── */}
        <Card className="mb-5" padding="sm">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="xl:min-w-[14rem] xl:flex-1">
              <Input
                aria-label="Rechercher un client"
                placeholder="Nom, prénom, chambre, n° document…"
                leftIcon={Search}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                rightSlot={search ? (
                  <button type="button" onClick={() => { setSearch(''); setPage(1) }} aria-label="Effacer la recherche" className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:text-ink">
                    <X size={14} />
                  </button>
                ) : undefined}
              />
            </div>
            <div role="tablist" aria-label="Période" className="grid flex-shrink-0 grid-cols-2 gap-1 rounded-control border border-line bg-surface-muted p-1 text-body-sm font-semibold min-[400px]:grid-cols-4 sm:inline-flex sm:gap-0 sm:self-start">
              {DATE_FILTERS.map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={dateFilter === v}
                  onClick={() => { setDateFilter(v); setPage(1) }}
                  className={`min-h-[2.5rem] whitespace-nowrap rounded-[9px] px-3 py-1.5 transition duration-base sm:min-h-0 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    dateFilter === v ? 'bg-surface text-primary shadow-xs' : 'text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 xl:w-[22rem]">
              <Select
                aria-label="Filtrer par nationalité"
                value={nationaliteFilter}
                onChange={(e) => { setNationaliteFilter(e.target.value); setPage(1) }}
                options={[{ value: '', label: 'Toutes nationalités' }, ...nationalites.map(n => ({ value: n, label: n }))]}
              />
              <Select
                aria-label="Filtrer par chambre"
                value={chambreFilter}
                onChange={(e) => { setChambreFilter(e.target.value); setPage(1) }}
                options={[{ value: '', label: 'Toutes chambres' }, ...chambres.map(c => ({ value: c, label: `Chambre ${c}` }))]}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <span className="text-caption text-muted" role="status">
              {filteredClients.length === clients.length
                ? `${clients.length} client${clients.length !== 1 ? 's' : ''} au total`
                : `${filteredClients.length} résultat${filteredClients.length !== 1 ? 's' : ''} sur ${clients.length}`}
            </span>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" icon={X} onClick={resetFilters}>
                Réinitialiser
              </Button>
            )}
          </div>
        </Card>

        {filteredClients.length === 0 ? emptyState : (
          <>
            {/* ── Grand écran : tableau (8 colonnes, lisible sans défilement à partir de xl) ── */}
            <div className="hidden xl:block">
              <Table caption="Historique des clients">
                <THead>
                  <tr>
                    <TH>N° Registre</TH>
                    <TH>Client</TH>
                    <TH>Pièce</TH>
                    <TH>Chambre</TH>
                    <TH>Check-in</TH>
                    <TH className="hidden min-[1400px]:table-cell">Nationalité</TH>
                    <TH>Statut</TH>
                    <TH align="right">Actions</TH>
                  </tr>
                </THead>
                <TBody>
                  {pageClients.map(client => (
                    <TR key={client.id}>
                      <TD className="whitespace-nowrap font-mono text-caption text-muted">{client.numero_registre || '—'}</TD>
                      <TD className="max-w-[14rem]">
                        <button type="button" onClick={() => setSelectedClient(client)} className="block max-w-full truncate rounded text-left font-semibold text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                          {client.nom} {client.prenoms}
                        </button>
                      </TD>
                      <TD className="whitespace-nowrap">
                        <span className="block text-ink">{client.document_type || '—'}</span>
                        <span className="block text-caption text-muted">{client.numero_document}</span>
                      </TD>
                      <TD className="whitespace-nowrap text-muted">{client.chambre || 'Non spécifiée'}</TD>
                      <TD className="whitespace-nowrap text-muted">{new Date(client.created_at).toLocaleDateString('fr-FR')}</TD>
                      <TD className="hidden whitespace-nowrap text-muted min-[1400px]:table-cell">{client.nationalite}</TD>
                      <TD>
                        <Badge tone={isPresent(client) ? 'success' : 'neutral'} dot>{isPresent(client) ? 'Présent' : 'Parti'}</Badge>
                      </TD>
                      <TD align="right" className="whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Tooltip content="Voir la fiche">
                            <Button variant="ghost" size="sm" className="!px-2" aria-label="Voir la fiche" onClick={() => setSelectedClient(client)}>
                              <Eye size={16} />
                            </Button>
                          </Tooltip>
                          <Tooltip content="Modifier">
                            <Button variant="ghost" size="sm" className="!px-2" aria-label="Modifier" onClick={() => setEditingClient(client)}>
                              <Pencil size={15} />
                            </Button>
                          </Tooltip>
                          {isPresent(client) && (
                            <Button
                              variant="soft"
                              size="sm"
                              icon={DoorOpen}
                              loading={checkingOut.has(client.id)}
                              disabled={checkingOut.has(client.id)}
                              onClick={() => handleCheckout(client.id)}
                            >
                              Départ
                            </Button>
                          )}
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>

            {/* ── Mobile et tablette : cartes (2 colonnes à partir de md) ── */}
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:hidden">
              {pageClients.map(client => (
                <li key={client.id} className="flex flex-col rounded-card border border-line bg-surface p-4 shadow-xs">
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <h3 className="text-body font-semibold text-ink">{client.nom} {client.prenoms}</h3>
                    <Badge tone={isPresent(client) ? 'success' : 'neutral'} dot size="sm" className="flex-shrink-0">
                      {isPresent(client) ? 'Présent' : 'Parti'}
                    </Badge>
                  </div>
                  {client.numero_registre && (
                    <p className="mb-3 font-mono text-caption font-medium text-primary">N° {client.numero_registre}</p>
                  )}
                  <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-body-sm">
                    {[
                      ['Pièce', client.document_type],
                      ['N° document', client.numero_document],
                      ['Chambre', client.chambre || 'Non spécifiée'],
                      ['Check-in', new Date(client.created_at).toLocaleDateString('fr-FR')],
                      ['Nationalité', client.nationalite],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-caption text-muted">{label}</dt>
                        <dd className="truncate text-ink">{value || '—'}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto grid grid-cols-2 gap-2 border-t border-line pt-3">
                    <Button size="sm" icon={Eye} onClick={() => setSelectedClient(client)}>Voir fiche</Button>
                    <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditingClient(client)}>Modifier</Button>
                    {isPresent(client) && (
                      <Button
                        size="sm"
                        variant="soft"
                        icon={DoorOpen}
                        className="col-span-2"
                        loading={checkingOut.has(client.id)}
                        disabled={checkingOut.has(client.id)}
                        onClick={() => handleCheckout(client.id)}
                      >
                        {checkingOut.has(client.id) ? 'Enregistrement…' : 'Enregistrer le départ'}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {pageCount > 1 && (
              <Pagination
                className="mt-5"
                page={currentPage}
                pageCount={pageCount}
                onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                pageSize={PAGE_SIZE}
                total={filteredClients.length}
              />
            )}
          </>
        )}
      </PageContainer>
    </div>
  )
}

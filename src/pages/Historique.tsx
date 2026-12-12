import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Pencil, DoorOpen, X, Clock, Camera } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useHotel } from '../contexts/HotelContext'
import { getDB } from '../lib/db'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5"><Pencil size={14} /> Modifier la fiche</h2>
            <p className="text-xs text-slate-500 mt-0.5">{client.nom} {client.prenoms}</p>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="text-slate-400 hover:text-slate-700 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        {/* Bandeau succès */}
        {success && (
          <div className="mx-5 mt-4 bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-2">
            <span className="text-green-600 text-base">✓</span>
            <p className="text-sm text-green-700 font-medium">Fiche mise à jour avec succès !</p>
          </div>
        )}

        {/* Bandeau erreur */}
        {saveError && (
          <div className="mx-5 mt-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <p className="text-sm text-red-700">{saveError}</p>
          </div>
        )}

        {/* Formulaire */}
        <div className="px-5 py-4 space-y-4">
          {FIELDS.map(({ label, field, type }) => (
            <div key={field}>
              <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
              <input
                type={type}
                value={form[field]}
                onChange={setField(field)}
                disabled={saving || success}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:border-brand transition-colors disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>
          ))}
        </div>

        {/* Boutons */}
        <div className="px-5 pb-5 flex gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 border border-slate-200 text-slate-600 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving || success}
            className="flex-1 bg-brand text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-brand/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Enregistrement…
              </>
            ) : success ? '✓ Enregistré' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header modale */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {client.nom} {client.prenoms}
            </h2>
            {client.numero_registre && (
              <p className="text-xs font-mono text-brand mt-0.5">N° {client.numero_registre}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-xl leading-none w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {/* Champs */}
        <div className="px-5 py-4 space-y-3">
          {fields.map(({ label, value }) => (
            <div key={label} className="flex justify-between items-start gap-3">
              <span className="text-xs text-slate-500 flex-shrink-0 pt-0.5">{label}</span>
              <span className="text-sm text-slate-900 font-medium text-right">{value}</span>
            </div>
          ))}
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={onClose}
            className="w-full bg-brand text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-brand/90"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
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
  const resetFilters = () => { setSearch(''); setDateFilter('all'); setNationaliteFilter(''); setChambreFilter('') }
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
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto"></div>
          <p className="mt-4 text-slate-600">Chargement de l'historique...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">Erreur</div>
          <p className="text-slate-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-brand text-white px-4 py-2 rounded-xl hover:bg-brand/90"
          >
            Réessayer
          </button>
        </div>
      </div>
    )
  }

  const emptyState = (
    <div className="rounded-2xl border border-slate-200 bg-white">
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
    </div>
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
        />

        {/* Barre de recherche + filtres */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-5 space-y-3">
          {/* Recherche texte */}
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Nom, prénom, chambre, n° document…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 bg-white placeholder-slate-400 focus:outline-none focus:border-brand transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Ligne de filtres */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:border-brand transition-colors"
            >
              <option value="all">Toutes les dates</option>
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
            </select>

            <select
              value={nationaliteFilter}
              onChange={(e) => setNationaliteFilter(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:border-brand transition-colors"
            >
              <option value="">Toutes nationalités</option>
              {nationalites.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            <select
              value={chambreFilter}
              onChange={(e) => setChambreFilter(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:border-brand transition-colors"
            >
              <option value="">Toutes chambres</option>
              {chambres.map(c => (
                <option key={c} value={c}>Chambre {c}</option>
              ))}
            </select>
          </div>

          {/* Barre de résultats */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-500">
              {filteredClients.length === clients.length
                ? `${clients.length} client${clients.length !== 1 ? 's' : ''} au total`
                : `${filteredClients.length} résultat${filteredClients.length !== 1 ? 's' : ''} sur ${clients.length}`}
            </span>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="text-xs text-brand hover:underline font-medium"
                >
                  Réinitialiser les filtres
                </button>
              )}
              <button
                onClick={handleExportCSV}
                className="text-xs font-semibold bg-brand text-white px-3 py-1.5 rounded-xl hover:bg-brand/90 transition-colors"
              >
                ↓ CSV
              </button>
            </div>
          </div>
        </div>

        {/* Version Desktop - Tableau */}
        <div className="hidden md:block">
          {filteredClients.length > 0 ? (
            <table className="w-full bg-white rounded-xl shadow-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    N° Registre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Nom complet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Type pièce
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    N° document
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Chambre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Date check-in
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Nationalité
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.map(client => (
                  <tr key={client.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-700">
                      {client.numero_registre || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-900">
                      {client.nom} {client.prenoms}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {client.document_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {client.numero_document}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {client.chambre || 'Non spécifiée'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {new Date(client.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {client.nationalite}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {(client.checkout_status ?? 'present') === 'present' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-full px-2.5 py-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" /> Présent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded-full px-2.5 py-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0" /> Parti
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setSelectedClient(client)}
                          className="text-brand hover:text-brand/80 font-medium text-sm"
                        >
                          Voir fiche
                        </button>
                        <button
                          onClick={() => setEditingClient(client)}
                          className="text-slate-500 hover:text-brand font-medium text-sm inline-flex items-center gap-1"
                        >
                          <Pencil size={13} /> Modifier
                        </button>
                        {(client.checkout_status ?? 'present') === 'present' && (
                          <button
                            onClick={() => handleCheckout(client.id)}
                            disabled={checkingOut.has(client.id)}
                            className="text-amber-600 hover:text-amber-800 font-medium text-sm disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            {checkingOut.has(client.id) ? '…' : <><DoorOpen size={13} /> Départ</>}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : emptyState}
        </div>

        {/* Version Mobile - Cartes */}
        <div className="block md:hidden">
          {filteredClients.length > 0 ? (
            <div className="space-y-4">
              {filteredClients.map(client => (
                <div key={client.id} className="bg-white rounded-2xl p-4 shadow-sm border border-transparent">
                  <div className="flex items-start justify-between mb-1 gap-2">
                    <h3 className="font-semibold text-slate-900">
                      {client.nom} {client.prenoms}
                    </h3>
                    {(client.checkout_status ?? 'present') === 'present' ? (
                      <span className="flex-shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
                        🟢 Présent
                      </span>
                    ) : (
                      <span className="flex-shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded-full px-2 py-0.5">
                        ⚫ Parti
                      </span>
                    )}
                  </div>
                  {client.numero_registre && (
                    <p className="text-xs font-mono text-brand font-medium mb-3">N° {client.numero_registre}</p>
                  )}

                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Type pièce:</span>
                      <span className="text-sm text-slate-900">{client.document_type}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">N° document:</span>
                      <span className="text-sm text-slate-900">{client.numero_document}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Chambre:</span>
                      <span className="text-sm text-slate-900">{client.chambre || 'Non spécifiée'}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Date check-in:</span>
                      <span className="text-sm text-slate-900">
                        {new Date(client.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Nationalité:</span>
                      <span className="text-sm text-slate-900">{client.nationalite}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedClient(client)}
                        className="flex-1 bg-brand text-white px-4 py-2 rounded-xl hover:bg-brand/90 text-sm font-medium"
                      >
                        Voir fiche
                      </button>
                      <button
                        onClick={() => setEditingClient(client)}
                        className="flex-1 border border-slate-200 text-slate-800 px-4 py-2 rounded-xl hover:bg-slate-50 text-sm font-medium inline-flex items-center justify-center gap-1"
                      >
                        <Pencil size={13} /> Modifier
                      </button>
                    </div>
                    {(client.checkout_status ?? 'present') === 'present' && (
                      <button
                        onClick={() => handleCheckout(client.id)}
                        disabled={checkingOut.has(client.id)}
                        className="w-full bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2 rounded-xl hover:bg-amber-100 text-sm font-medium disabled:opacity-50 transition-colors"
                      >
                        {checkingOut.has(client.id)
                        ? 'Enregistrement…'
                        : <><DoorOpen size={13} className="inline" /> Enregistrer le départ</>}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : emptyState}
        </div>
      </PageContainer>
    </div>
  )
}


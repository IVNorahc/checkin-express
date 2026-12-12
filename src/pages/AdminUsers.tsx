import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import LogoutConfirmModal from '../components/LogoutConfirmModal'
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
  const navigate = useNavigate()
  const [showLogout, setShowLogout] = useState(false)
  const doSignOut = async () => { await supabase.auth.signOut(); window.location.replace('/login') }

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
    if (isExpired) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-danger/10 text-danger">Expiré</span>
    }
    const map: Record<string, string> = {
      trial:    'bg-yellow-100 text-yellow-800',
      starter:  'bg-success/10 text-success',
      business: 'bg-burnt-light text-ink',
    }
    const labels: Record<string, string> = { trial: 'Trial', starter: 'Starter', business: 'Business' }
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[hotel.subscription_status] ?? 'bg-cream text-ink'}`}>
        {labels[hotel.subscription_status] ?? hotel.subscription_status}
        {hotel.subscription_status === 'trial' && hotel.trial_end && (
          <span className="ml-1 opacity-70">
            ({Math.max(0, Math.ceil((new Date(hotel.trial_end).getTime() - Date.now()) / 86_400_000))}j)
          </span>
        )}
      </span>
    )
  }

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      active:    'bg-success/10 text-success',
      suspended: 'bg-yellow-100 text-yellow-800',
      disabled:  'bg-danger/10 text-danger',
    }
    const labels: Record<string, string> = { active: 'Actif', suspended: 'Suspendu', disabled: 'Désactivé' }
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[status] ?? 'bg-cream text-ink'}`}>
        {labels[status] ?? status}
      </span>
    )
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

  return (
    <div className="min-h-screen bg-cream">
      {showLogout && (
        <LogoutConfirmModal onConfirm={() => void doSignOut()} onCancel={() => setShowLogout(false)} />
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-burnt">
        <div className="flex items-center gap-3">
          <div className="bg-white/90 rounded-xl p-1.5">
            <img src="/percepta-logo.png" className="grayscale h-8 w-auto object-contain" alt="Percepta" />
          </div>
          <h1 className="text-white font-bold text-lg">Gestion des utilisateurs</h1>
        </div>
        <button
          onClick={() => setShowLogout(true)}
          className="bg-white/20 hover:bg-white/30 text-white border border-white/30 px-4 py-2 rounded-lg text-sm"
        >
          Déconnexion
        </button>
      </header>

      {/* Sub-nav */}
      <nav className="bg-white border-b border-cream-dark px-4">
        <div className="flex gap-1 max-w-7xl mx-auto">
          {[
            { label: 'Tableau de bord', path: '/admin' },
            { label: 'Utilisateurs',    path: '/admin/users',      active: true },
            { label: 'Analytics',       path: '/admin/analytics' },
            { label: 'Paramètres',      path: '/admin/parametres' },
          ].map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                item.active
                  ? 'border-burnt text-burnt'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <input
            type="text"
            placeholder="Rechercher hôtel ou email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 border border-cream-dark rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-burnt/20 focus:border-transparent outline-none"
          />
          <div className="flex gap-1 flex-wrap">
            {(['all', 'trial', 'expired', 'starter', 'business'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  filter === f
                    ? 'bg-burnt text-white'
                    : 'bg-white border border-cream-dark text-muted hover:bg-cream'
                }`}
              >
                {f === 'all' ? 'Tous' : f === 'expired' ? 'Expirés' : f.charAt(0).toUpperCase() + f.slice(1)}
                <span className="ml-1 opacity-70">({counts[f]})</span>
              </button>
            ))}
          </div>
          <button onClick={fetchHotels} className="px-4 py-2 bg-burnt text-white text-sm rounded-lg hover:bg-burnt-dark shrink-0">
            ↻ Actualiser
          </button>
          <button
            onClick={() => { setShowCreate(true); setCreateError(null); setCreateSuccess(null) }}
            className="px-4 py-2 bg-success text-white text-sm font-semibold rounded-lg hover:bg-success shrink-0 flex items-center gap-1"
          >
            + Créer un compte
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-danger/10 border border-danger/30 text-danger rounded-xl px-4 py-3 text-sm">{error}</div>
        )}

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-burnt" />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block bg-white rounded-xl border border-cream-dark overflow-hidden">
              <div className="px-5 py-3 border-b border-cream-dark text-sm text-muted">
                {filtered.length} hôtel{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-cream-dark">
                  <thead className="bg-cream">
                    <tr>
                      {['Hôtel', 'Email', 'Plan', 'Statut', 'Créé le', 'Fin essai', 'Dernière connexion', 'Scans', 'Actions'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-dark">
                    {filtered.map(hotel => {
                      const isExpiredTrial = hotel.subscription_status === 'trial' && new Date(hotel.trial_end) < now
                      return (
                        <tr key={hotel.id} className="hover:bg-cream">
                          <td className="px-4 py-3 text-sm font-medium text-ink max-w-[140px] truncate">{hotel.hotel_name || '—'}</td>
                          <td className="px-4 py-3 text-sm text-muted max-w-[180px] truncate">{hotel.email}</td>
                          <td className="px-4 py-3">{subBadge(hotel)}</td>
                          <td className="px-4 py-3">{statusBadge(hotel.status)}</td>
                          <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                            {new Date(hotel.created_at).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                            {hotel.trial_end ? new Date(hotel.trial_end).toLocaleDateString('fr-FR') : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                            {hotel.last_sign_in_at
                              ? new Date(hotel.last_sign_in_at).toLocaleDateString('fr-FR')
                              : 'Jamais'}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted">{hotel.ocr_scans_used ?? 0}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1 flex-wrap">
                              {hotel.status === 'active' && !isExpiredTrial && (
                                <button onClick={() => handleSuspend(hotel)}    className="px-2 py-1 bg-yellow-500 text-white text-xs rounded hover:bg-yellow-600">Suspendre</button>
                              )}
                              {hotel.status === 'active' && !isExpiredTrial && (
                                <button onClick={() => handleDeactivate(hotel)} className="px-2 py-1 bg-burnt text-white text-xs rounded hover:bg-burnt">Désactiver</button>
                              )}
                              {(hotel.status === 'suspended' || hotel.status === 'disabled' || isExpiredTrial) && (
                                <button onClick={() => handleReactivate(hotel)} className="px-2 py-1 bg-success text-white text-xs rounded hover:bg-success">Réactiver</button>
                              )}
                              <button onClick={() => handleExtendTrial(hotel, 7)}  className="px-2 py-1 bg-burnt text-white text-xs rounded hover:bg-burnt-dark">+7j</button>
                              <button onClick={() => handleExtendTrial(hotel, 30)} className="px-2 py-1 bg-burnt text-white text-xs rounded hover:bg-burnt-dark">+30j</button>
                              <button onClick={() => handleDelete(hotel)}          className="px-2 py-1 bg-danger text-white text-xs rounded hover:bg-danger">Suppr.</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {filtered.length === 0 && <p className="text-center py-10 text-muted text-sm">Aucun résultat</p>}
              </div>
            </div>

            {/* Mobile cards */}
            <div className="lg:hidden space-y-3">
              {filtered.map(hotel => {
                const isExpiredTrial = hotel.subscription_status === 'trial' && new Date(hotel.trial_end) < now
                return (
                  <div key={hotel.id} className="bg-white rounded-xl border border-cream-dark p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-ink">{hotel.hotel_name || '—'}</p>
                        <p className="text-xs text-muted">{hotel.email}</p>
                        <p className="text-xs text-muted mt-0.5">Inscrit le {new Date(hotel.created_at).toLocaleDateString('fr-FR')}</p>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        {subBadge(hotel)}
                        {statusBadge(hotel.status)}
                      </div>
                    </div>
                    <div className="flex gap-2 text-xs text-muted mb-3">
                      <span>{hotel.ocr_scans_used ?? 0} scans</span>
                      {hotel.trial_end && <span>· Fin essai {new Date(hotel.trial_end).toLocaleDateString('fr-FR')}</span>}
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {hotel.status === 'active' && !isExpiredTrial && (
                        <button onClick={() => handleSuspend(hotel)}    className="px-3 py-1.5 bg-yellow-500 text-white text-xs rounded">Suspendre</button>
                      )}
                      {(hotel.status === 'suspended' || hotel.status === 'disabled' || isExpiredTrial) && (
                        <button onClick={() => handleReactivate(hotel)} className="px-3 py-1.5 bg-success text-white text-xs rounded">Réactiver</button>
                      )}
                      <button onClick={() => handleExtendTrial(hotel, 7)}  className="px-3 py-1.5 bg-burnt text-white text-xs rounded">+7j trial</button>
                      <button onClick={() => handleExtendTrial(hotel, 30)} className="px-3 py-1.5 bg-burnt text-white text-xs rounded">+30j trial</button>
                      <button onClick={() => handleDelete(hotel)}          className="px-3 py-1.5 bg-danger text-white text-xs rounded">Supprimer</button>
                    </div>
                  </div>
                )
              })}
              {filtered.length === 0 && <p className="text-center py-10 text-muted text-sm">Aucun résultat</p>}
            </div>
          </>
        )}
      </div>

      {/* Modale création compte hôtel */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg my-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-cream-dark">
              <h2 className="text-lg font-bold text-ink">Créer un compte hôtel</h2>
              <button onClick={() => setShowCreate(false)} className="text-muted hover:text-muted text-2xl leading-none">✕</button>
            </div>

            <form onSubmit={handleCreateAccount} className="px-6 py-5 space-y-4">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="hotel@exemple.com"
                    value={createForm.email}
                    onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Mot de passe temporaire *</label>
                  <input
                    type="text"
                    required
                    placeholder="MotDePasse123!"
                    value={createForm.password}
                    onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Nom de l'hôtel *</label>
                  <input
                    type="text"
                    required
                    placeholder="Hôtel Terrou-Bi"
                    value={createForm.hotel_name}
                    onChange={e => setCreateForm(f => ({ ...f, hotel_name: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Téléphone *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+221 33 123 45 67"
                    value={createForm.phone}
                    onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Ville</label>
                  <input
                    type="text"
                    placeholder="Dakar"
                    value={createForm.city}
                    onChange={e => setCreateForm(f => ({ ...f, city: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Pays</label>
                  <select
                    value={createForm.country}
                    onChange={e => setCreateForm(f => ({ ...f, country: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  >
                    {["Sénégal","France","Belgique","Suisse","Maroc","Tunisie","Côte d'Ivoire","Mali","Autre"].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1">Adresse</label>
                <input
                  type="text"
                  placeholder="123 Rue de la République"
                  value={createForm.address}
                  onChange={e => setCreateForm(f => ({ ...f, address: e.target.value }))}
                  className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Plan</label>
                  <select
                    value={createForm.subscription_status}
                    onChange={e => setCreateForm(f => ({ ...f, subscription_status: e.target.value }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  >
                    <option value="trial">Trial</option>
                    <option value="starter">Starter</option>
                    <option value="business">Business</option>
                    <option value="active">Active</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Durée trial (jours)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={createForm.trial_days}
                    onChange={e => setCreateForm(f => ({ ...f, trial_days: Number(e.target.value) }))}
                    className="w-full border border-cream-dark rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-burnt/20 outline-none"
                  />
                </div>
              </div>

              {createError && (
                <div className="bg-danger/10 border border-danger/30 text-danger rounded-lg px-4 py-2.5 text-sm">{createError}</div>
              )}
              {createSuccess && (
                <div className="bg-success/10 border border-success/30 text-success rounded-lg px-4 py-2.5 text-sm">{createSuccess}</div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 bg-burnt text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-burnt-dark disabled:opacity-50"
                >
                  {createLoading ? 'Création...' : 'Créer le compte'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 bg-cream text-ink px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-cream-dark"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminUsers

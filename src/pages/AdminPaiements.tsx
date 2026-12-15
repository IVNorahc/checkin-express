import { useState, useEffect, useCallback, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { chartDefs, chartFill, chartTheme } from '../design/chartTheme'
import { isAdminUser } from '../utils/isAdmin'
import LogoutConfirmModal from '../components/LogoutConfirmModal'

// ── API helper ─────────────────────────────────────────────────────────────────
async function callAdminApi(action: string, params?: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action, ...params },
  })
  if (error) throw error
  return data
}

// ── Types ─────────────────────────────────────────────────────────────────────
interface Paiement {
  id: string
  hotel_id: string
  montant: number
  date_paiement: string
  periode_debut: string
  periode_fin: string
  moyen: string
  reference: string | null
  note: string | null
  created_at: string
  hotels?: { hotel_name: string }
}

interface HotelOption {
  id: string
  hotel_name: string
  email: string
  subscription_status: string
}

interface RelanceHotel {
  id: string
  hotel_name: string
  periode_fin: string
  expired: boolean
}

interface RevenueKPIs {
  caCurrentMonth: number
  caPrevMonth: number
  evolution: number | null
  caTotal: number
  mrr: number
  activeHotels: number
  relanceHotels: RelanceHotel[]
  monthlyChart: { month: string; montant: number }[]
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const MOYENS: { value: string; label: string }[] = [
  { value: 'Wave',         label: 'Wave' },
  { value: 'Orange Money', label: 'Orange Money' },
  { value: 'Virement',     label: 'Virement' },
  { value: 'Especes',      label: 'Espèces' },
  { value: 'Autre',        label: 'Autre' },
]

function fmtFCFA(n: number): string {
  return new Intl.NumberFormat('fr-FR').format(n) + ' FCFA'
}

function fmtDate(iso: string): string {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

const EMPTY_FORM = {
  hotel_id: '',
  montant: '',
  date_paiement: today(),
  periode_debut: today(),
  periode_fin: '',
  moyen: 'Wave' as string,
  reference: '',
  note: '',
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AdminPaiements() {
  const navigate = useNavigate()
  const [showLogout, setShowLogout] = useState(false)
  const doSignOut = async () => { await supabase.auth.signOut(); window.location.replace('/login') }

  // Access guard
  const [denied, setDenied] = useState(false)

  // Data
  const [paiements, setPaiements]   = useState<Paiement[]>([])
  const [hotels, setHotels]         = useState<HotelOption[]>([])
  const [kpis, setKpis]             = useState<RevenueKPIs | null>(null)
  const [loading, setLoading]       = useState(true)
  const [kpisLoading, setKpisLoading] = useState(true)

  // Form
  const [form, setForm]             = useState(EMPTY_FORM)
  const [editingId, setEditingId]   = useState<string | null>(null)
  const [saving, setSaving]         = useState(false)
  const [formError, setFormError]   = useState<string | null>(null)
  const [showForm, setShowForm]     = useState(false)

  // ── Fetches ────────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!isAdminUser(user)) { setDenied(true); return }

    setLoading(true)
    setKpisLoading(true)
    try {
      const [paiRes, hotelRes, kpiRes] = await Promise.all([
        callAdminApi('listPaiements'),
        callAdminApi('listHotels'),
        callAdminApi('getRevenueKPIs'),
      ])
      setPaiements(paiRes.paiements ?? [])
      setHotels(hotelRes.hotels ?? [])
      setKpis(kpiRes)
    } catch (err) {
      console.error('[AdminPaiements] fetchAll error:', err)
    } finally {
      setLoading(false)
      setKpisLoading(false)
    }
  }, [])

  useEffect(() => { void fetchAll() }, [fetchAll])

  // ── Form helpers ──────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setShowForm(true)
  }

  const openEdit = (p: Paiement) => {
    setEditingId(p.id)
    setForm({
      hotel_id:     p.hotel_id,
      montant:      String(p.montant),
      date_paiement: p.date_paiement,
      periode_debut: p.periode_debut,
      periode_fin:   p.periode_fin,
      moyen:         p.moyen,
      reference:     p.reference ?? '',
      note:          p.note ?? '',
    })
    setFormError(null)
    setShowForm(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!form.hotel_id) { setFormError("Sélectionnez un hôtel."); return }
    if (!form.montant || isNaN(Number(form.montant)) || Number(form.montant) <= 0) {
      setFormError("Montant invalide."); return
    }
    if (!form.periode_fin) { setFormError("La date de fin de période est obligatoire."); return }
    if (form.periode_fin < form.periode_debut) {
      setFormError("La date de fin doit être après la date de début."); return
    }

    setSaving(true)
    try {
      if (editingId) {
        await callAdminApi('updatePaiement', { id: editingId, ...form, montant: Number(form.montant) })
      } else {
        await callAdminApi('addPaiement', { ...form, montant: Number(form.montant) })
      }
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      await fetchAll()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors de l\'enregistrement.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p: Paiement) => {
    const hotelName = p.hotels?.hotel_name ?? p.hotel_id
    if (!confirm(`Supprimer le paiement de ${fmtFCFA(p.montant)} pour ${hotelName} du ${fmtDate(p.date_paiement)} ?`)) return
    try {
      await callAdminApi('deletePaiement', { id: p.id })
      await fetchAll()
    } catch (err) {
      alert('Erreur : ' + String(err))
    }
  }

  // ── Render guards ─────────────────────────────────────────────────────────
  if (denied) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-danger font-bold text-xl">Accès refusé ❌</p>
        </div>
      </div>
    )
  }

  const NAV_ITEMS = [
    { label: 'Tableau de bord', path: '/admin' },
    { label: 'Utilisateurs',    path: '/admin/users' },
    { label: 'Analytics',       path: '/admin/analytics' },
    { label: 'Paiements',       path: '/admin/paiements' },
    { label: 'Paramètres',      path: '/admin/parametres' },
  ]

  return (
    <div className="min-h-screen bg-canvas">
      {showLogout && (
        <LogoutConfirmModal onConfirm={() => void doSignOut()} onCancel={() => setShowLogout(false)} />
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-primary">
        <div className="flex items-center gap-3">
          <div className="bg-white/90 rounded-xl p-1.5">
            <img src="/percepta-logo.png" className="grayscale h-8 w-auto object-contain" alt="Percepta" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">Admin — Check-in Express</h1>
            <p className="text-white/70 text-xs mt-0.5">Suivi des paiements</p>
          </div>
        </div>
        <button
          onClick={() => setShowLogout(true)}
          className="bg-white/20 hover:bg-white/30 text-white border border-white/30 px-4 py-2 rounded-lg text-sm"
        >
          Déconnexion
        </button>
      </header>

      {/* Sub-nav */}
      <nav className="bg-white border-b border-line px-4 overflow-x-auto">
        <div className="flex gap-1 max-w-7xl mx-auto">
          {NAV_ITEMS.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                item.path === '/admin/paiements'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted hover:text-ink hover:border-line'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* ── KPI Cards ─────────────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-ink">Chiffre d'affaires</h2>
            <button onClick={fetchAll} className="text-sm text-primary hover:text-primary-dark font-medium">↻ Actualiser</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* CA mois en cours */}
            <div className="bg-white rounded-xl border border-line p-4 col-span-1">
              {kpisLoading ? <Skeleton /> : (
                <>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">CA mois en cours</p>
                  <p className="text-xl font-bold text-primary leading-tight">{fmtFCFA(kpis?.caCurrentMonth ?? 0)}</p>
                </>
              )}
            </div>

            {/* CA mois précédent */}
            <div className="bg-white rounded-xl border border-line p-4 col-span-1">
              {kpisLoading ? <Skeleton /> : (
                <>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">Mois précédent</p>
                  <p className="text-xl font-bold text-ink leading-tight">{fmtFCFA(kpis?.caPrevMonth ?? 0)}</p>
                  {kpis?.evolution !== null && kpis?.evolution !== undefined && (
                    <p className={`text-xs font-semibold mt-1 ${kpis.evolution >= 0 ? 'text-success' : 'text-danger'}`}>
                      {kpis.evolution >= 0 ? '▲' : '▼'} {Math.abs(kpis.evolution)} %
                    </p>
                  )}
                </>
              )}
            </div>

            {/* CA total */}
            <div className="bg-white rounded-xl border border-success/30 p-4 col-span-1">
              {kpisLoading ? <Skeleton /> : (
                <>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">CA total cumulé</p>
                  <p className="text-xl font-bold text-success leading-tight">{fmtFCFA(kpis?.caTotal ?? 0)}</p>
                </>
              )}
            </div>

            {/* MRR */}
            <div className="bg-white rounded-xl border border-success/30 p-4 col-span-1">
              {kpisLoading ? <Skeleton /> : (
                <>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">MRR estimé</p>
                  <p className="text-xl font-bold text-success leading-tight">{fmtFCFA(kpis?.mrr ?? 0)}</p>
                  <p className="text-xs text-muted mt-1">40 000 × abonnés actifs</p>
                </>
              )}
            </div>

            {/* Hôtels actifs */}
            <div className="bg-white rounded-xl border border-line p-4 col-span-1">
              {kpisLoading ? <Skeleton /> : (
                <>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">Hôtels actifs</p>
                  <p className="text-xl font-bold text-primary leading-tight">{kpis?.activeHotels ?? 0}</p>
                  <p className="text-xs text-muted mt-1">période payée en cours</p>
                </>
              )}
            </div>

            {/* À relancer */}
            <div className={`bg-white rounded-xl border p-4 col-span-1 ${(kpis?.relanceHotels?.length ?? 0) > 0 ? 'border-danger/30' : 'border-line'}`}>
              {kpisLoading ? <Skeleton /> : (
                <>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">À relancer</p>
                  <p className={`text-xl font-bold leading-tight ${(kpis?.relanceHotels?.length ?? 0) > 0 ? 'text-danger' : 'text-muted'}`}>
                    {kpis?.relanceHotels?.length ?? 0}
                  </p>
                  <p className="text-xs text-muted mt-1">expirés / sous 7 j</p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ── Chart + Relance ───────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Graphique CA mensuel */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-line p-5">
            <h3 className="font-semibold text-ink mb-4">CA mensuel — 12 derniers mois</h3>
            {kpisLoading ? (
              <div className="h-52 flex items-center justify-center text-line">Chargement…</div>
            ) : (kpis?.monthlyChart?.length ?? 0) === 0 ? (
              <div className="h-52 flex items-center justify-center text-line text-sm">Aucun paiement enregistré</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={kpis!.monthlyChart} margin={{ top: 4, right: 8, left: -8, bottom: 4 }}>
                  {chartDefs()}
                  <CartesianGrid {...chartTheme.grid} />
                  <XAxis dataKey="month" {...chartTheme.axis} />
                  <YAxis
                    {...chartTheme.axis}
                    tickFormatter={(v) => v === 0 ? '0' : `${v / 1000}k`}
                  />
                  <Tooltip
                    formatter={(v) => [fmtFCFA(Number(v)), 'CA']}
                    {...chartTheme.tooltip}
                    cursor={chartTheme.cursorBar}
                  />
                  <Bar dataKey="montant" fill={chartFill.bar} {...chartTheme.bar} name="CA" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Liste de relance */}
          <div className="bg-white rounded-xl border border-line p-5">
            <h3 className="font-semibold text-ink mb-3">
              Liste de relance
              {(kpis?.relanceHotels?.length ?? 0) > 0 && (
                <span className="ml-2 bg-danger/10 text-danger text-xs px-2 py-0.5 rounded-full">
                  {kpis!.relanceHotels.length}
                </span>
              )}
            </h3>
            {kpisLoading ? (
              <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="h-10 bg-canvas rounded-lg animate-pulse" />)}</div>
            ) : (kpis?.relanceHotels?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted text-center py-6">Aucun hôtel à relancer</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {kpis!.relanceHotels.map(h => (
                  <div key={h.id} className={`flex items-start justify-between gap-2 p-2.5 rounded-lg border ${
                    h.expired ? 'bg-danger/10 border-danger/30' : 'bg-primary-soft border-primary/30'
                  }`}>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{h.hotel_name}</p>
                      <p className="text-xs text-muted">Fin période : {fmtDate(h.periode_fin)}</p>
                    </div>
                    <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
                      h.expired ? 'bg-danger/10 text-danger' : 'bg-primary-soft text-primary'
                    }`}>
                      {h.expired ? 'Expiré' : '< 7 j'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Paiements — formulaire + tableau ─────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-ink">
              Paiements enregistrés ({loading ? '…' : paiements.length})
            </h2>
            <button
              onClick={showForm && !editingId ? () => setShowForm(false) : openAdd}
              className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark"
            >
              {showForm && !editingId ? 'Annuler' : '+ Nouveau paiement'}
            </button>
          </div>

          {/* Formulaire */}
          {showForm && (
            <div className="bg-white rounded-xl border border-line p-5 mb-4">
              <h3 className="font-semibold text-ink mb-4">
                {editingId ? 'Modifier le paiement' : 'Enregistrer un paiement'}
              </h3>
              <form onSubmit={(e) => void handleSubmit(e)}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

                  {/* Hôtel */}
                  <div className="lg:col-span-1">
                    <label className="block text-xs font-medium text-muted mb-1">Hôtel *</label>
                    <select
                      value={form.hotel_id}
                      onChange={e => setForm(f => ({ ...f, hotel_id: e.target.value }))}
                      required
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">— Choisir un hôtel —</option>
                      {hotels.map(h => (
                        <option key={h.id} value={h.id}>{h.hotel_name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Montant */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">Montant (FCFA) *</label>
                    <input
                      type="number"
                      min={1}
                      value={form.montant}
                      onChange={e => setForm(f => ({ ...f, montant: e.target.value }))}
                      required
                      placeholder="40000"
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Date de paiement */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">Date du paiement *</label>
                    <input
                      type="date"
                      value={form.date_paiement}
                      onChange={e => setForm(f => ({ ...f, date_paiement: e.target.value }))}
                      required
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Période début */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">Début de période *</label>
                    <input
                      type="date"
                      value={form.periode_debut}
                      onChange={e => setForm(f => ({ ...f, periode_debut: e.target.value }))}
                      required
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Période fin */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">Fin de période *</label>
                    <input
                      type="date"
                      value={form.periode_fin}
                      onChange={e => setForm(f => ({ ...f, periode_fin: e.target.value }))}
                      required
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Moyen */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">Moyen de paiement *</label>
                    <select
                      value={form.moyen}
                      onChange={e => setForm(f => ({ ...f, moyen: e.target.value }))}
                      required
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      {MOYENS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>

                  {/* Référence */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">Référence transaction</label>
                    <input
                      type="text"
                      value={form.reference}
                      onChange={e => setForm(f => ({ ...f, reference: e.target.value }))}
                      placeholder="Ex : WV-2026-001"
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Note */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-muted mb-1">Note</label>
                    <input
                      type="text"
                      value={form.note}
                      onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                      placeholder="Remarque optionnelle…"
                      className="w-full border border-line rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-danger text-sm mt-3">{formError}</p>
                )}

                <div className="flex gap-3 mt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-dark disabled:opacity-50"
                  >
                    {saving ? 'Enregistrement…' : editingId ? 'Mettre à jour' : 'Enregistrer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditingId(null); setForm(EMPTY_FORM) }}
                    className="px-5 py-2 bg-canvas text-ink text-sm font-medium rounded-lg hover:bg-line"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tableau */}
          <div className="bg-white rounded-xl border border-line overflow-hidden">
            {loading ? (
              <div className="text-center py-10">
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : paiements.length === 0 ? (
              <p className="text-center py-10 text-muted text-sm">
                Aucun paiement enregistré — cliquez sur "+ Nouveau paiement" pour commencer.
              </p>
            ) : (
              <>
                {/* Desktop */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-line">
                    <thead className="bg-canvas">
                      <tr>
                        {['Hôtel', 'Montant', 'Date paiement', 'Période', 'Moyen', 'Référence', 'Note', 'Actions'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {paiements.map(p => (
                        <tr key={p.id} className="hover:bg-canvas">
                          <td className="px-4 py-3 text-sm font-medium text-ink max-w-[140px] truncate">
                            {p.hotels?.hotel_name ?? '—'}
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-primary whitespace-nowrap">
                            {fmtFCFA(p.montant)}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted whitespace-nowrap">
                            {fmtDate(p.date_paiement)}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted whitespace-nowrap">
                            {fmtDate(p.periode_debut)} → {fmtDate(p.periode_fin)}
                          </td>
                          <td className="px-4 py-3">
                            <MoyenBadge moyen={p.moyen} />
                          </td>
                          <td className="px-4 py-3 text-xs text-muted font-mono">{p.reference || '—'}</td>
                          <td className="px-4 py-3 text-sm text-muted max-w-[160px] truncate">{p.note || '—'}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex gap-2">
                              <button
                                onClick={() => openEdit(p)}
                                className="px-2 py-1 bg-primary-soft text-primary text-xs rounded hover:bg-primary-soft"
                              >
                                Modifier
                              </button>
                              <button
                                onClick={() => void handleDelete(p)}
                                className="px-2 py-1 bg-danger/10 text-danger text-xs rounded hover:bg-danger/10"
                              >
                                Suppr.
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile */}
                <div className="md:hidden divide-y divide-line">
                  {paiements.map(p => (
                    <div key={p.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-ink">{p.hotels?.hotel_name ?? '—'}</p>
                          <p className="text-sm font-bold text-primary">{fmtFCFA(p.montant)}</p>
                          <p className="text-xs text-muted">Payé le {fmtDate(p.date_paiement)}</p>
                          <p className="text-xs text-muted">Période : {fmtDate(p.periode_debut)} → {fmtDate(p.periode_fin)}</p>
                        </div>
                        <MoyenBadge moyen={p.moyen} />
                      </div>
                      {(p.reference || p.note) && (
                        <p className="text-xs text-muted">{[p.reference, p.note].filter(Boolean).join(' · ')}</p>
                      )}
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(p)} className="px-3 py-1.5 bg-primary-soft text-primary text-xs rounded">Modifier</button>
                        <button onClick={() => void handleDelete(p)} className="px-3 py-1.5 bg-danger/10 text-danger text-xs rounded">Supprimer</button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="animate-pulse space-y-1.5">
      <div className="h-2.5 bg-canvas rounded w-2/3" />
      <div className="h-6 bg-line rounded w-3/4" />
    </div>
  )
}

const MOYEN_COLORS: Record<string, string> = {
  'Wave':         'bg-primary-soft text-primary',
  'Orange Money': 'bg-primary-soft text-primary',
  'Virement':     'bg-primary-soft text-primary',
  'Especes':      'bg-success/10 text-success',
  'Autre':        'bg-canvas text-muted',
}

const MOYEN_LABELS: Record<string, string> = {
  'Especes': 'Espèces',
}

function MoyenBadge({ moyen }: { moyen: string }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${MOYEN_COLORS[moyen] ?? 'bg-canvas text-muted'}`}>
      {MOYEN_LABELS[moyen] ?? moyen}
    </span>
  )
}

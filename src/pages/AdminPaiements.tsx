import { useState, useEffect, useCallback, type FormEvent } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { chartDefs, chartFill, chartTheme } from '../design/chartTheme'
import { isAdminUser } from '../utils/isAdmin'
import AdminHeader from '../components/AdminHeader'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, AnimatedNumber, Badge, Button, Card, EmptyState, Input, Modal, Select, Skeleton as SkeletonBlock, Table, TBody, TD, TH, THead, TR, Tooltip as UiTooltip } from '../components/ui'
import { cx, surfaceCard, toneSoft, type Tone } from '../components/ui/styles'
import { BellRing, CalendarClock, Coins, CreditCard, Hotel, Pencil, Plus, RefreshCw, Save, ShieldAlert, Trash2, TrendingDown, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'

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
      <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
        <Card className="max-w-sm text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft">
            <ShieldAlert size={24} className="text-danger" aria-hidden />
          </div>
          <p className="text-h3 text-ink">Accès refusé</p>
        </Card>
      </div>
    )
  }

  const closeForm = () => { setShowForm(false); setEditingId(null); setForm(EMPTY_FORM) }
  const relanceCount = kpis?.relanceHotels?.length ?? 0

  return (
    <div className="min-h-screen bg-canvas">
      <AdminHeader />

      <PageContainer>
        <PageHeader
          icon={CreditCard}
          eyebrow="Administration"
          title="Suivi des paiements"
          subtitle="Chiffre d'affaires, relances et historique des règlements"
          actions={
            <>
              <Button variant="secondary" icon={RefreshCw} onClick={fetchAll} loading={kpisLoading}>Actualiser</Button>
              <Button icon={Plus} onClick={openAdd}>Nouveau paiement</Button>
            </>
          }
        />

        {/* ── Indicateurs ── */}
        <section aria-label="Chiffre d'affaires" className="stagger mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <KpiTile loading={kpisLoading} label="CA mois en cours" value={fmtFCFA(kpis?.caCurrentMonth ?? 0)} icon={Wallet} />
          <KpiTile
            loading={kpisLoading}
            label="Mois précédent"
            value={fmtFCFA(kpis?.caPrevMonth ?? 0)}
            icon={CalendarClock}
            tone="info"
            hint={kpis?.evolution !== null && kpis?.evolution !== undefined ? (
              <span className={`inline-flex items-center gap-1 font-semibold ${kpis.evolution >= 0 ? 'text-success' : 'text-danger'}`}>
                {kpis.evolution >= 0 ? <TrendingUp size={12} aria-hidden /> : <TrendingDown size={12} aria-hidden />} {Math.abs(kpis.evolution)} %
              </span>
            ) : undefined}
          />
          <KpiTile loading={kpisLoading} label="CA total cumulé" value={fmtFCFA(kpis?.caTotal ?? 0)} icon={Coins} tone="success" />
          <KpiTile loading={kpisLoading} label="MRR estimé" value={fmtFCFA(kpis?.mrr ?? 0)} icon={TrendingUp} tone="success" hint="40 000 × abonnés actifs" />
          <KpiTile loading={kpisLoading} label="Hôtels actifs" value={kpis?.activeHotels ?? 0} icon={Hotel} hint="période payée en cours" />
          <KpiTile loading={kpisLoading} label="À relancer" value={relanceCount} icon={BellRing} tone={relanceCount > 0 ? 'danger' : 'neutral'} hint="expirés / sous 7 j" />
        </section>

        {/* ── Graphique + relances ── */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2" title="CA mensuel — 12 derniers mois" icon={TrendingUp}>
            {kpisLoading ? (
              <SkeletonBlock className="h-[220px] w-full" rounded="rounded-control" />
            ) : (kpis?.monthlyChart?.length ?? 0) === 0 ? (
              <EmptyState compact illustration="chart" title="Aucun paiement enregistré" description="Le graphique se remplira avec les premiers règlements." />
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
          </Card>

          <Card
            title="Liste de relance"
            icon={BellRing}
            padding="none"
            action={relanceCount > 0 ? <Badge tone="danger" size="sm">{relanceCount}</Badge> : undefined}
          >
            {kpisLoading ? (
              <div className="space-y-2 p-5">{[1, 2, 3].map(i => <SkeletonBlock key={i} className="h-10 w-full" rounded="rounded-control" />)}</div>
            ) : relanceCount === 0 ? (
              <p className="px-5 py-8 text-center text-body-sm text-muted">Aucun hôtel à relancer</p>
            ) : (
              <ul className="max-h-72 divide-y divide-line overflow-y-auto">
                {kpis!.relanceHotels.map(h => (
                  <li key={h.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-semibold text-ink">{h.hotel_name}</p>
                      <p className="text-caption text-muted">Fin période : {fmtDate(h.periode_fin)}</p>
                    </div>
                    <Badge tone={h.expired ? 'danger' : 'warning'} size="sm" dot>{h.expired ? 'Expiré' : '< 7 j'}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* ── Paiements enregistrés ── */}
        <section aria-labelledby="paiements-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="paiements-title" className="text-h3 text-ink">
              Paiements enregistrés <span className="text-muted">({loading ? '…' : paiements.length})</span>
            </h2>
          </div>

          {loading ? (
            <Card padding="none"><div className="space-y-3 p-5">{[0, 1, 2, 3].map(i => <SkeletonBlock key={i} className="h-10 w-full" rounded="rounded-control" />)}</div></Card>
          ) : paiements.length === 0 ? (
            <Card padding="none">
              <EmptyState
                compact
                illustration="document"
                title="Aucun paiement enregistré"
                description="Enregistrez le premier règlement d'un hôtel pour suivre le chiffre d'affaires."
                action={{ label: 'Nouveau paiement', icon: Plus, onClick: openAdd }}
              />
            </Card>
          ) : (
            <>
              <div className="hidden lg:block">
                <Table caption="Paiements enregistrés">
                  <THead>
                    <tr>
                      <TH>Hôtel</TH>
                      <TH align="right">Montant</TH>
                      <TH>Date paiement</TH>
                      <TH>Période</TH>
                      <TH>Moyen</TH>
                      <TH>Référence</TH>
                      <TH>Note</TH>
                      <TH align="right"><span className="sr-only">Actions</span></TH>
                    </tr>
                  </THead>
                  <TBody>
                    {paiements.map(p => (
                      <TR key={p.id}>
                        <TD className="max-w-[12rem] truncate font-semibold">{p.hotels?.hotel_name ?? '—'}</TD>
                        <TD align="right" className="whitespace-nowrap font-semibold tabular-nums text-ink">{fmtFCFA(p.montant)}</TD>
                        <TD className="whitespace-nowrap text-muted">{fmtDate(p.date_paiement)}</TD>
                        <TD className="whitespace-nowrap text-muted">{fmtDate(p.periode_debut)} → {fmtDate(p.periode_fin)}</TD>
                        <TD><MoyenBadge moyen={p.moyen} /></TD>
                        <TD className="font-mono text-caption text-muted">{p.reference || '—'}</TD>
                        <TD className="max-w-[10rem] truncate text-muted">{p.note || '—'}</TD>
                        <TD align="right" className="whitespace-nowrap">
                          <div className="inline-flex gap-1">
                            <UiTooltip content="Modifier">
                              <Button variant="ghost" size="sm" className="!px-2" aria-label="Modifier" onClick={() => openEdit(p)}><Pencil size={15} /></Button>
                            </UiTooltip>
                            <UiTooltip content="Supprimer">
                              <Button variant="ghost" size="sm" className="!px-2 text-danger hover:bg-danger-soft" aria-label="Supprimer" onClick={() => void handleDelete(p)}><Trash2 size={15} /></Button>
                            </UiTooltip>
                          </div>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>

              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
                {paiements.map(p => (
                  <li key={p.id} className="rounded-card border border-line bg-surface p-4 shadow-xs">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{p.hotels?.hotel_name ?? '—'}</p>
                        <p className="font-display text-h4 text-ink">{fmtFCFA(p.montant)}</p>
                      </div>
                      <MoyenBadge moyen={p.moyen} />
                    </div>
                    <p className="text-caption text-muted">Payé le {fmtDate(p.date_paiement)} · Période {fmtDate(p.periode_debut)} → {fmtDate(p.periode_fin)}</p>
                    {(p.reference || p.note) && (
                      <p className="mt-1 text-caption text-muted">{[p.reference, p.note].filter(Boolean).join(' · ')}</p>
                    )}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
                      <Button size="sm" variant="secondary" icon={Pencil} onClick={() => openEdit(p)}>Modifier</Button>
                      <Button size="sm" variant="ghost" icon={Trash2} className="text-danger hover:bg-danger-soft" onClick={() => void handleDelete(p)}>Supprimer</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </PageContainer>

      {/* ── Formulaire paiement (ajout / modification) ── */}
      <Modal
        open={showForm}
        onClose={closeForm}
        dismissible={!saving}
        size="lg"
        title={editingId ? 'Modifier le paiement' : 'Enregistrer un paiement'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Hôtel"
              required
              value={form.hotel_id}
              onChange={e => setForm(f => ({ ...f, hotel_id: e.target.value }))}
              placeholder="— Choisir un hôtel —"
              options={hotels.map(h => ({ value: h.id, label: h.hotel_name }))}
              containerClassName="sm:col-span-2"
            />
            <Input label="Montant (FCFA)" type="number" min={1} required placeholder="40000" value={form.montant} onChange={e => setForm(f => ({ ...f, montant: e.target.value }))} />
            <Input label="Date du paiement" type="date" required value={form.date_paiement} onChange={e => setForm(f => ({ ...f, date_paiement: e.target.value }))} />
            <Input label="Début de période" type="date" required value={form.periode_debut} onChange={e => setForm(f => ({ ...f, periode_debut: e.target.value }))} />
            <Input label="Fin de période" type="date" required value={form.periode_fin} onChange={e => setForm(f => ({ ...f, periode_fin: e.target.value }))} />
            <Select
              label="Moyen de paiement"
              required
              value={form.moyen}
              onChange={e => setForm(f => ({ ...f, moyen: e.target.value }))}
              options={MOYENS.map(m => ({ value: m.value, label: m.label }))}
            />
            <Input label="Référence transaction" placeholder="Ex : WV-2026-001" value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} />
            <Input label="Note" placeholder="Remarque optionnelle…" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} containerClassName="sm:col-span-2" />
          </div>

          {formError && <Alert tone="danger">{formError}</Alert>}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={closeForm} disabled={saving}>Annuler</Button>
            <Button type="submit" icon={Save} loading={saving} disabled={saving}>
              {saving ? 'Enregistrement…' : editingId ? 'Mettre à jour' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function KpiTile({ label, value, icon: Icon, tone = 'primary', hint, loading }: {
  label: string; value: string | number; icon: LucideIcon; tone?: Tone; hint?: React.ReactNode; loading?: boolean
}) {
  return (
    <div className={cx(surfaceCard, 'p-4')}>
      {loading ? (
        <div className="space-y-2.5" aria-busy>
          <SkeletonBlock className="h-8 w-8" rounded="rounded-control" />
          <SkeletonBlock className="h-6 w-3/4" />
          <SkeletonBlock className="h-3 w-1/2" />
        </div>
      ) : (
        <>
          <div className={cx('mb-3 flex h-8 w-8 items-center justify-center rounded-control', toneSoft[tone])}>
            <Icon size={16} aria-hidden />
          </div>
          <p className="truncate font-display text-h3 tabular-nums text-ink">{typeof value === 'number' ? <AnimatedNumber value={value} /> : value}</p>
          <p className="text-caption text-muted">{label}</p>
          {hint && <p className="mt-1 text-caption text-subtle">{hint}</p>}
        </>
      )}
    </div>
  )
}

const MOYEN_TONES: Record<string, Tone> = {
  'Wave':         'info',
  'Orange Money': 'warning',
  'Virement':     'primary',
  'Especes':      'success',
  'Autre':        'neutral',
}

const MOYEN_LABELS: Record<string, string> = {
  'Especes': 'Espèces',
}

function MoyenBadge({ moyen }: { moyen: string }) {
  return (
    <Badge tone={MOYEN_TONES[moyen] ?? 'neutral'} size="sm" className="whitespace-nowrap">
      {MOYEN_LABELS[moyen] ?? moyen}
    </Badge>
  )
}

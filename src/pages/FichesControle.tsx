import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Printer, Eye, EyeOff, FileText, ClipboardList, Clock, Camera, Search, BedDouble } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Badge, Button, Card, EmptyState, Input, Skeleton, useToast } from '../components/ui'
import { supabase } from '../lib/supabase'
import { palette } from '../design/tokens'
import { useHotel } from '../contexts/HotelContext'
import { generateFicheA6, generateFichesGroupees, type FicheParams } from '../utils/generateFicheControle'

type ClientRow = {
  id: string
  nom: string | null
  prenoms: string | null
  date_naissance: string | null
  nationalite: string | null
  document_type: string | null
  numero_document: string | null
  date_delivrance: string | null
  chambre: string | null
  domicile: string | null
  venant_de: string | null
  allant_a: string | null
  objet_voyage: string | null
  profession: string | null
  created_at: string
  checkout_status?: string | null
  lieu_naissance: string | null
  signature: string | null
}

function toFicheParams(c: ClientRow, hotelName: string, hotelPhone?: string, logoUrl?: string): FicheParams {
  const dateArrivee = new Date(c.created_at).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
  return {
    hotelName,
    hotelPhone,
    nom: c.nom ?? '',
    prenoms: c.prenoms ?? '',
    dateNaissance: c.date_naissance ?? '',
    lieuNaissance: c.lieu_naissance ?? '',
    nationalite: c.nationalite ?? '',
    typePiece: c.document_type ?? '',
    numeroPiece: c.numero_document ?? '',
    dateDelivrance: c.date_delivrance ?? '',
    paysEmission: '',
    adresse: c.domicile ?? '',
    profession: c.profession ?? '',
    venantDe: c.venant_de ?? '',
    allantA: c.allant_a ?? '',
    objetVoyage: c.objet_voyage ?? '',
    numeroChambre: c.chambre ?? '',
    dateArrivee,
    dateDepart: '',
    logoUrl,
    signatureDataUrl: c.signature ?? undefined,
  }
}

async function fetchLogoDataUrl(logoUrl: string): Promise<string | undefined> {
  try {
    const resp = await fetch(logoUrl)
    const blob = await resp.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return undefined
  }
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="mb-0.5 text-overline uppercase text-subtle">{label}</dt>
      <dd className="truncate text-body-sm font-medium text-ink">{value || '—'}</dd>
    </div>
  )
}

export default function FichesControle() {
  const navigate = useNavigate()
  // hotel_id résolu par ProtectedRouteWrapper (propriétaire OU employé)
  const { hotelId } = useHotel()
  const [clients, setClients] = useState<ClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [printing, setPrinting] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [hotelName, setHotelName] = useState('')
  const [hotelPhone, setHotelPhone] = useState<string | undefined>(undefined)
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined)
  const [minutesUntilAutoPrint, setMinutesUntilAutoPrint] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const toast = useToast()

  const loadClients = useCallback(async () => {
    if (!hotelId) { setLoading(false); return }

    const { data: hotelData } = await supabase
      .from('hotels')
      .select('id, hotel_name, phone, logo_url')
      .eq('id', hotelId)
      .maybeSingle()

    if (!hotelData?.id) { setLoading(false); return }

    setHotelName(hotelData.hotel_name ?? '')
    setHotelPhone(hotelData.phone ?? undefined)

    if (hotelData.logo_url) {
      const dataUrl = await fetchLogoDataUrl(hotelData.logo_url)
      setLogoDataUrl(dataUrl)
    }

    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)

    const { data } = await supabase
      .from('clients')
      .select('id, nom, prenoms, date_naissance, lieu_naissance, nationalite, document_type, numero_document, date_delivrance, chambre, domicile, venant_de, allant_a, objet_voyage, profession, created_at, checkout_status, signature')
      .eq('hotel_id', hotelData.id)
      .gte('created_at', startOfToday.toISOString())
      .order('created_at', { ascending: false })

    setClients(data ?? [])
    setLoading(false)
  }, [hotelId])

  useEffect(() => {
    void loadClients()
  }, [loadClients])

  const displayedClients = useMemo(
    () => showAll ? clients : clients.filter(c => (c.checkout_status ?? 'present') !== 'departed'),
    [showAll, clients]
  )

  const handlePrintAll = useCallback(async () => {
    if (printing || displayedClients.length === 0) return
    setPrinting(true)

    const pdfWin = window.open('', '_blank')
    if (pdfWin) {
      pdfWin.document.write(
        '<html><body style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:Arial;color:' + palette.primary + '">' +
        '<p>⏳ Génération du PDF en cours…</p></body></html>'
      )
    }

    try {
      const fiches = displayedClients.map(c => toFicheParams(c, hotelName, hotelPhone, logoDataUrl))
      const blob = generateFichesGroupees(fiches)
      const url = URL.createObjectURL(blob)
      if (pdfWin) {
        pdfWin.location.href = url
      }
      setTimeout(() => URL.revokeObjectURL(url), 15_000)
    } catch (err) {
      console.error('Erreur impression groupée:', err)
      pdfWin?.close()
      toast.error('Erreur lors de la génération du PDF.')
    } finally {
      setPrinting(false)
    }
  }, [printing, displayedClients, hotelName, hotelPhone, logoDataUrl, toast])

  const handleViewSingle = useCallback((client: ClientRow) => {
    try {
      const params = toFicheParams(client, hotelName, hotelPhone, logoDataUrl)
      const blob = generateFicheA6(params)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
      setTimeout(() => URL.revokeObjectURL(url), 15_000)
    } catch (err) {
      console.error('Erreur affichage fiche:', err)
      toast.error('Erreur lors de la génération du PDF.')
    }
  }, [hotelName, hotelPhone, logoDataUrl, toast])

  const handlePrintAllRef = useRef(handlePrintAll)
  useEffect(() => { handlePrintAllRef.current = handlePrintAll }, [handlePrintAll])

  useEffect(() => {
    const check = () => {
      const now = new Date()
      const parts = new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Africa/Dakar',
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour12: false,
      }).formatToParts(now)
      const get = (t: string) => parseInt(parts.find(p => p.type === t)?.value ?? '0')
      const hour = get('hour')
      const minute = get('minute')
      const day = parts.find(p => p.type === 'day')?.value ?? '01'
      const month = parts.find(p => p.type === 'month')?.value ?? '01'
      const year = parts.find(p => p.type === 'year')?.value ?? '2000'
      const dateKey = `${year}-${month}-${day}`

      const totalMin = hour * 60 + minute
      if (totalMin >= 19 * 60 + 30 && totalMin < 20 * 60) {
        setMinutesUntilAutoPrint(20 * 60 - totalMin)
      } else if (hour === 20 && minute === 0) {
        setMinutesUntilAutoPrint(0)
        if (localStorage.getItem('checkin_autoPrint_date') !== dateKey) {
          localStorage.setItem('checkin_autoPrint_date', dateKey)
          void handlePrintAllRef.current()
        }
      } else {
        setMinutesUntilAutoPrint(null)
      }
    }

    check()
    const id = setInterval(check, 60_000)
    return () => clearInterval(id)
  }, [])

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  // Recherche locale (affichage seulement : l'impression groupée garde la sélection présents/tous)
  const visibleClients = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return displayedClients
    return displayedClients.filter(c =>
      [c.nom, c.prenoms, c.chambre, c.numero_document, c.nationalite].some(v => (v ?? '').toLowerCase().includes(q))
    )
  }, [query, displayedClients])
  const presentCount = clients.filter(c => (c.checkout_status ?? 'present') !== 'departed').length

  return (
    <PageContainer>
      <PageHeader
        icon={ClipboardList}
        title="Fiches de contrôle"
        subtitle={<span className="capitalize">Fiches du jour · {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>}
        actions={
          <Button
            icon={Printer}
            loading={printing}
            onClick={() => void handlePrintAll()}
            disabled={printing || displayedClients.length === 0}
          >
            {printing ? 'Génération en cours…' : `Imprimer les fiches du jour${displayedClients.length ? ` (${displayedClients.length})` : ''}`}
          </Button>
        }
      />

      {minutesUntilAutoPrint !== null && minutesUntilAutoPrint > 0 && (
        <Alert tone="info" icon={Clock} className="mb-4" title="Impression automatique programmée">
          Les fiches seront imprimées dans {minutesUntilAutoPrint} minute{minutesUntilAutoPrint > 1 ? 's' : ''} (20 h 00).
        </Alert>
      )}

      {/* ── Barre d'outils : recherche + filtre présents/tous ── */}
      {!loading && clients.length > 0 && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <Input
              aria-label="Rechercher une fiche"
              placeholder="Nom, chambre, n° de pièce…"
              leftIcon={Search}
              size="sm"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div role="tablist" aria-label="Filtrer les clients" className="inline-flex rounded-control border border-line bg-surface p-1 text-body-sm font-semibold">
            {[
              { v: false, label: 'Présents', n: presentCount, Icon: Eye },
              { v: true, label: 'Tous', n: clients.length, Icon: EyeOff },
            ].map(({ v, label, n, Icon }) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={showAll === v}
                onClick={() => setShowAll(v)}
                className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 transition duration-base ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  showAll === v ? 'bg-primary text-white shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={14} aria-hidden /> {label}
                <span className={`rounded-full px-1.5 text-caption ${showAll === v ? 'bg-white/20' : 'bg-surface-muted'}`}>{n}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {[0, 1, 2].map(i => (
            <Card key={i}>
              <Skeleton className="mb-2 h-5 w-2/3" />
              <Skeleton className="mb-5 h-3 w-1/3" />
              <div className="grid grid-cols-3 gap-4">
                {[0, 1, 2, 3, 4, 5].map(j => <Skeleton key={j} className="h-8 w-full" />)}
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && displayedClients.length === 0 && (
        <Card padding="none">
          {clients.length > 0 ? (
            <EmptyState
              illustration="document"
              title="Tous les clients sont partis"
              description="Affichez tous les clients du jour pour consulter ou réimprimer leurs fiches."
              action={{ label: 'Voir tous les clients', icon: Eye, onClick: () => setShowAll(true) }}
            />
          ) : (
            <EmptyState
              illustration="document"
              title="Aucune fiche pour aujourd'hui"
              description="Chaque check-in du jour génère une fiche de police, prête à imprimer ici."
              action={{ label: 'Scanner un document', icon: Camera, onClick: () => navigate('/scan') }}
            />
          )}
        </Card>
      )}

      {!loading && displayedClients.length > 0 && visibleClients.length === 0 && (
        <Card padding="none">
          <EmptyState compact illustration="list" title="Aucune fiche ne correspond" description={`Aucun résultat pour « ${query} ».`} action={{ label: 'Effacer la recherche', onClick: () => setQuery('') }} />
        </Card>
      )}

      {!loading && visibleClients.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {visibleClients.map((c) => {
            const departed = (c.checkout_status ?? 'present') === 'departed'
            return (
              <article key={c.id} className="group flex flex-col rounded-card border border-line bg-surface shadow-sm transition duration-base ease-smooth hover:border-primary/25 hover:shadow-md">
                <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-h4 text-ink">{c.nom} {c.prenoms}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-caption text-muted">
                      <Clock size={12} aria-hidden /> Enregistré à {formatTime(c.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                    {c.chambre && <Badge tone="primary" icon={BedDouble} size="sm">Ch. {c.chambre}</Badge>}
                    <Badge tone={departed ? 'neutral' : 'success'} dot size="sm">{departed ? 'Parti' : 'Présent'}</Badge>
                  </div>
                </header>

                <dl className="grid flex-1 grid-cols-2 content-start gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-3">
                  <Field label="Nationalité" value={c.nationalite} />
                  <Field label="Type pièce" value={c.document_type} />
                  <Field label="N° document" value={c.numero_document} />
                  <Field label="Venant de" value={c.venant_de} />
                  <Field label="Allant à" value={c.allant_a} />
                  <Field label="Profession" value={c.profession} />
                </dl>

                <div className="px-5 pb-4">
                  <Button variant="soft" size="sm" fullWidth icon={FileText} onClick={() => handleViewSingle(c)}>
                    Voir la fiche PDF
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </PageContainer>
  )
}

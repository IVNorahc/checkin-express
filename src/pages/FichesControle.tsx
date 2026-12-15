import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Printer, Eye, EyeOff, FileText, ClipboardList, Clock, Camera } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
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
    <div>
      <span className="block text-[10px] text-muted uppercase tracking-wide leading-none mb-0.5">{label}</span>
      <span className="text-primary font-medium text-sm truncate block">{value || '—'}</span>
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
      alert('Erreur lors de la génération du PDF.')
    } finally {
      setPrinting(false)
    }
  }, [printing, displayedClients, hotelName, hotelPhone, logoDataUrl])

  const handleViewSingle = useCallback((client: ClientRow) => {
    try {
      const params = toFicheParams(client, hotelName, hotelPhone, logoDataUrl)
      const blob = generateFicheA6(params)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
      setTimeout(() => URL.revokeObjectURL(url), 15_000)
    } catch (err) {
      console.error('Erreur affichage fiche:', err)
      alert('Erreur lors de la génération du PDF.')
    }
  }, [hotelName, logoDataUrl])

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

  return (
    <PageContainer>
        <PageHeader
          icon={ClipboardList}
          title="Fiches de contrôle"
          subtitle={<span className="capitalize">Fiches du jour · {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>}
          actions={
            <>
          <button
            onClick={() => void handlePrintAll()}
            disabled={printing || displayedClients.length === 0}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-xl shadow hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {printing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Génération en cours…
              </>
            ) : (
              <><Printer size={16} /> Imprimer toutes les fiches du jour</>
            )}
          </button>
          <button
            onClick={() => setShowAll(v => !v)}
            className="flex items-center gap-2 px-4 py-3 border border-line bg-white text-muted font-semibold rounded-2xl hover:bg-canvas transition-colors text-sm"
          >
            {showAll
              ? <><Eye size={15} /> Voir uniquement les présents</>
              : <><EyeOff size={15} /> Voir tous les clients</>}
          </button>
            </>
          }
        />

        {minutesUntilAutoPrint !== null && minutesUntilAutoPrint > 0 && (
          <div className="mb-4 rounded-xl bg-primary-soft border border-primary/30 px-4 py-3 text-primary font-medium text-sm">
            <span className="inline-flex items-center gap-1.5"><Clock size={14} /> Impression automatique dans {minutesUntilAutoPrint} minute{minutesUntilAutoPrint > 1 ? 's' : ''}</span>
          </div>
        )}

        {loading && (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        )}

        {!loading && displayedClients.length === 0 && (
          <div className="rounded-2xl border border-line bg-white">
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
          </div>
        )}

        {!loading && displayedClients.length > 0 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {displayedClients.map((c) => (
              <div key={c.id} className="flex flex-col rounded-2xl border border-line bg-white px-5 py-4 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-ink text-base leading-tight">
                      {c.nom} {c.prenoms}
                    </h3>
                    <p className="text-xs text-muted mt-0.5">
                      Enregistré à {formatTime(c.created_at)}
                    </p>
                  </div>
                </div>

                <div className="grid flex-1 content-start grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2.5">
                  <Field label="Nationalité" value={c.nationalite} />
                  <Field label="Chambre" value={c.chambre} />
                  <Field label="Type pièce" value={c.document_type} />
                  <Field label="N° document" value={c.numero_document} />
                  <Field label="Venant de" value={c.venant_de} />
                  <Field label="Allant à" value={c.allant_a} />
                </div>

                <button
                  onClick={() => handleViewSingle(c)}
                  className="mt-4 w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-primary border border-primary/40 rounded-xl hover:bg-primary-soft transition-colors"
                >
                  <FileText size={14} /> Voir la fiche PDF
                </button>
              </div>
            ))}
          </div>
        )}
    </PageContainer>
  )
}


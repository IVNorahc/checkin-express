import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent,
  type TouchEvent,
} from 'react'
import { motion } from 'framer-motion'
import { jsPDF } from 'jspdf'
import { supabase } from '../lib/supabase'
import { getDB, initDB } from '../lib/db'
import type { OCRData } from '../types/ocr'
import { useHotel } from '../contexts/HotelContext'
import { ClipboardCheck, UserRound, PenLine, IdCard, Route, Check, RotateCcw, Eraser, BedDouble, Gauge } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Badge, Button, Card, Input, Select, useToast } from '../components/ui'
import { motionTokens } from '../design/tokens'

// Formulaire vierge : utilisé quand aucune donnée OCR n'est disponible (saisie manuelle).
const initialData = {
  documentType: '',
  issuingCountry: '',
  surname: '',
  givenNames: '',
  dateOfBirth: '',
  lieuNaissance: '',
  documentNumber: '',
  nationality: '',
  sex: '',
  expiryDate: '',
  dateDelivrance: '',
  address: '',
  profession: '',
  venantDe: '',
  allantA: '',
}

type EditableKey = keyof typeof initialData

type FormData = Record<EditableKey, string>

const fieldLabels: Record<string, string> = {
  documentType: 'Type de document',
  issuingCountry: "Pays d'émission",
  surname: 'Nom',
  givenNames: 'Prénom(s)',
  dateOfBirth: 'Date de naissance',
  lieuNaissance: 'Lieu de naissance',
  documentNumber: 'Numéro du document',
  nationality: 'Nationalité',
  sex: 'Sexe',
  expiryDate: "Date d'expiration",
  dateDelivrance: 'Date de délivrance',
  address: 'Adresse',
  profession: 'Profession',
  venantDe: 'Venant de',
  allantA: 'Allant à',
}

type ConfirmProps = {
  data: OCRData | null
  onRestart: () => void
  onConfirm: () => void
}

const buildFormDataFromOCR = (ocr: OCRData): FormData => {
  return {
    documentType: ocr.documentType ?? '',
    issuingCountry: ocr.paysEmission ?? ocr.nationalite ?? '', // paysEmission -> issuingCountry
    surname: ocr.nom ?? '', // nom -> surname
    givenNames: ocr.prenoms ?? '', // prenoms -> givenNames
    dateOfBirth: ocr.dateNaissance ?? '',
    lieuNaissance: ocr.lieuNaissance ?? '',
    documentNumber: ocr.numeroDocument ?? '', // numeroDocument -> documentNumber
    nationality: ocr.nationalite ?? '', // nationalite -> nationality
    sex: ocr.sexe ?? '',
    expiryDate: ocr.dateExpiration ?? '', // dateExpiration -> expiryDate
    dateDelivrance: ocr.dateDelivrance ?? '', // dateDelivrance -> dateDelivrance
    address: ocr.adresse ?? '', // adresse -> address
    profession: ocr.profession ?? '', // profession -> profession
    venantDe: '', // Champ manuel
    allantA: '', // Champ manuel
  }
}

export default function Confirm({ data, onRestart, onConfirm }: ConfirmProps) {
  // hotel_id résolu par ProtectedRouteWrapper (propriétaire OU employé)
  const { hotelId } = useHotel()
  const effectiveFormData = data ? buildFormDataFromOCR(data) : initialData
  const [formData, setFormData] = useState<FormData>(effectiveFormData)
  const [roomNumber, setRoomNumber] = useState('')
  const [objetVoyage, setObjetVoyage] = useState('')
  const [objetVoyageAutre, setObjetVoyageAutre] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [signatureEmpty, setSignatureEmpty] = useState(true)
  const [syncError, setSyncError] = useState<string | null>(null)
  const toast = useToast()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDrawingRef = useRef(false)

  // Garantit que la DB est initialisée même après un rechargement de page (window.location.href).
  // La DB est un singleton module : elle est null si la page a été rechargée sans passer par Dashboard.
  useEffect(() => {
    const ensureDB = async () => {
      try {
        getDB()
      } catch {
        const { data: sessionData } = await supabase.auth.getSession()
        if (sessionData.session) {
          initDB(sessionData.session.user.id)
        }
      }
    }
    void ensureDB()
  }, [])

  // Pas d'indice de confiance en saisie manuelle (aucune donnée OCR)
  const confidencePercent = useMemo(
    () => (data && typeof data.confidence === 'number' ? Math.round(data.confidence * 100) : null),
    [data]
  )

  const handleFieldChange = (key: EditableKey) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [key]: e.target.value }))
  }

  
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [])

  const getPointFromClient = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = (clientX - rect.left) * (canvas.width / rect.width)
    const y = (clientY - rect.top) * (canvas.height / rect.height)
    return { x, y }
  }

  const startDrawing = (x: number, y: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    isDrawingRef.current = true
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (x: number, y: number) => {
    if (!isDrawingRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineTo(x, y)
    ctx.stroke()
    setSignatureEmpty(false)
  }

  const stopDrawing = () => {
    isDrawingRef.current = false
  }

  const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
    const point = getPointFromClient(e.clientX, e.clientY)
    if (!point) return
    startDrawing(point.x, point.y)
  }

  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const point = getPointFromClient(e.clientX, e.clientY)
    if (!point) return
    draw(point.x, point.y)
  }

  const handleTouchStart = (e: TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const touch = e.touches[0]
    if (!touch) return
    const point = getPointFromClient(touch.clientX, touch.clientY)
    if (!point) return
    startDrawing(point.x, point.y)
  }

  const handleTouchMove = (e: TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const touch = e.touches[0]
    if (!touch) return
    const point = getPointFromClient(touch.clientX, touch.clientY)
    if (!point) return
    draw(point.x, point.y)
  }

  const handleClearSignature = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    setSignatureEmpty(true)
  }

  const handleReset = () => {
    setFormData(effectiveFormData)
    setRoomNumber('')
    setObjetVoyage('')
    setObjetVoyageAutre('')
    setSubmitted(false)
    setSuccessMessage('')
    handleClearSignature()
    onRestart()
  }

  const generateRegistrationNumber = (date: Date) => {
    const pad = (value: number) => String(value).padStart(2, '0')
    const yyyy = date.getFullYear()
    const mm = pad(date.getMonth() + 1)
    const dd = pad(date.getDate())
    const hh = pad(date.getHours())
    const min = pad(date.getMinutes())
    const ss = pad(date.getSeconds())
    const rand = Math.floor(1000 + Math.random() * 9000)
    return `${yyyy}${mm}${dd}-${hh}${min}${ss}-${rand}`
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    if (!roomNumber.trim()) return
    if (signatureEmpty) return

    setIsGenerating(true)
    setSuccessMessage('')

    const now = new Date()
    const registrationNumber = generateRegistrationNumber(now)
    const canvas = canvasRef.current
    const signatureDataUrl = canvas?.toDataURL('image/png')

    if (!signatureDataUrl) {
      setIsGenerating(false)
      setSuccessMessage('')
      return
    }

    if (!navigator.onLine) {
      toast.error('Connexion requise', 'Le check-in ne peut pas être enregistré hors ligne.')
      setIsGenerating(false)
      return
    }

    setSyncError(null)

    // 1) Enregistrement Supabase — si cette étape échoue, on s'arrête :
    //    pas de PDF ni de redirection, l'erreur reste affichée à l'écran.
    const failSave = (message: string) => {
      setSyncError(message)
      setIsGenerating(false)
    }

    if (!hotelId) {
      failSave('Établissement introuvable — reconnectez-vous puis réessayez.')
      return
    }

    try {
      const { error: insertError } = await supabase.from('clients').insert({
        hotel_id: hotelId,
        nom: formData.surname,
        prenoms: formData.givenNames,
        date_naissance: formData.dateOfBirth,
        lieu_naissance: formData.lieuNaissance,
        nationalite: formData.nationality,
        document_type: formData.documentType,
        numero_document: formData.documentNumber,
        date_delivrance: formData.dateDelivrance,
        date_expiration: formData.expiryDate,
        chambre: roomNumber,
        profession: formData.profession,
        domicile: formData.address,
        venant_de: formData.venantDe,
        allant_a: formData.allantA,
        objet_voyage: objetVoyage === 'Autre' ? objetVoyageAutre : objetVoyage,
        signature: signatureDataUrl,
      })

      if (insertError) {
        console.error('[Confirm] Supabase insert error:', insertError)
        failSave(`Le check-in n'a pas été enregistré (code ${insertError.code}) : ${insertError.message}`)
        return
      }
    } catch (err) {
      console.error('[Confirm] Supabase sync exception:', err)
      failSave('Erreur réseau — le check-in n\'a pas été enregistré.')
      return
    }

    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    
    // Constants for card layout
    const cardWidth = 100
    const cardHeight = 140
    const cardSpacing = 5
    const pageWidth = 210
    const pageHeight = 297
    const borderWidth = 0.3
    
    // Helper function to draw dotted lines
    const drawDottedLine = (x: number, y: number, width: number) => {
      const dashLength = 2
      const gapLength = 1
      let currentX = x
      
      while (currentX < x + width) {
        pdf.line(currentX, y, Math.min(currentX + dashLength, x + width), y)
        currentX += dashLength + gapLength
      }
    }
    
    // Helper function to draw one card
    const drawCard = (startX: number, startY: number) => {
      // Draw card border
      pdf.setLineWidth(borderWidth)
      pdf.rect(startX, startY, cardWidth, cardHeight)
      
      let y = startY + 3
      const x = startX + 3
      const maxWidth = cardWidth - 6
      
      // EN-TÊTE
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(9)
      pdf.text('HÔTEL EXEMPLE', x, y)
      pdf.text('☎ 33 000 000 000', x + 45, y)
      pdf.text('FICHE DE CONTRÔLE', x + 70, y)
      y += 4
      
      // Separator line under header
      pdf.line(x, y, x + maxWidth, y)
      y += 3
      
      // SECTION 1 — IDENTITÉ
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      
      // NOM
      pdf.text('NOM :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.surname?.toUpperCase() || '', x + 15, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Name in capital letters', x, y + 2.5)
      y += 5
      
      // Nom de jeune fille
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Nom de jeune fille :', x, y)
      drawDottedLine(x + 25, y, maxWidth - 25)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Maiden name', x, y + 2.5)
      y += 5
      
      // Prénoms
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Prénoms :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.givenNames || '', x + 15, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Christian name', x, y + 2.5)
      y += 5
      
      // Né(e) le
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Né(e) le :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.dateOfBirth || '', x + 15, y)
      pdf.text(' lieu', x + 30, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Date and place of birth', x, y + 2.5)
      y += 5
      
      // Département
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Département :', x, y)
      drawDottedLine(x + 20, y, maxWidth - 20)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('ou pays pour l\'étranger', x, y + 2.5)
      y += 5
      
      // Country
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Country :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.issuingCountry || '', x + 15, y)
      y += 6
      
      // SECTION 2 — PIÈCES D'IDENTITÉ
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(7)
      pdf.text('PIÈCES D\'IDENTITÉ', x, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Identity documents produced', x, y + 2.5)
      y += 5
      
      // Nature
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Nature :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.documentType || '', x + 15, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Type of identity documents', x, y + 2.5)
      y += 5
      
      // N°
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('N° :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.documentNumber || '', x + 8, y)
      pdf.text('délivré le :', x + 35, y)
      drawDottedLine(x + 50, y, maxWidth - 50)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('issued on', x + 35, y + 2.5)
      y += 5
      
      // Second N°
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('N° :', x, y)
      drawDottedLine(x + 8, y, maxWidth - 8)
      y += 4
      pdf.text('at :', x, y)
      drawDottedLine(x + 10, y, maxWidth - 10)
      y += 5
      
      // Date d'entrée
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Date d\'entrée au Sénégal :', x, y)
      drawDottedLine(x + 35, y, maxWidth - 35)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Date of entry into Senegal', x, y + 2.5)
      y += 5
      
      // Nationalité
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Nationalité :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.nationality || '', x + 20, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Nationality', x, y + 2.5)
      y += 6
      
      // SECTION 3 — VOYAGE
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(7)
      pdf.text('SECTION 3 — VOYAGE (verso)', x, y)
      y += 4
      
      // Profession
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Profession ou qualité :', x, y)
      drawDottedLine(x + 35, y, maxWidth - 35)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Occupation', x, y + 2.5)
      y += 5
      
      // Domicile
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Domicile habituel :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.address || '', x + 25, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Home address', x, y + 2.5)
      y += 5
      
      // Date d'arrivée
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Date d\'arrivée dans l\'Établissement :', x, y)
      pdf.setFont('helvetica', 'bold')
      const arrivalDate = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
      pdf.text(arrivalDate, x + 45, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Date of arriving in to Hotel', x, y + 2.5)
      y += 5
      
      // Venant de
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Venant de :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.venantDe || '', x + 20, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Coming from', x, y + 2.5)
      y += 5
      
      // Allant à
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Allant à :', x, y)
      pdf.setFont('helvetica', 'bold')
      pdf.text(formData.allantA || '', x + 20, y)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Going to', x, y + 2.5)
      y += 5
      
      // Country
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Country :', x, y)
      drawDottedLine(x + 15, y, maxWidth - 15)
      y += 5
      
      // Objet du voyage
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Objet du voyage :', x, y)
      drawDottedLine(x + 30, y, maxWidth - 30)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Business, Health, Touring', x, y + 2.5)
      y += 5
      
      // Nombre d'enfants
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Nombre d\'enfants < 15 ans :', x, y)
      drawDottedLine(x + 35, y, maxWidth - 35)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Number of children under 15', x, y + 2.5)
      y += 5
      
      // Immatriculation
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('N° immatriculation véhicule :', x, y)
      drawDottedLine(x + 35, y, maxWidth - 35)
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(5)
      pdf.text('Car number plate', x, y + 2.5)
      y += 6
      
      // SECTION 4 — SIGNATURE
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text('Le : ___________  Signature', x, y)
      y += 3
      
      // Add signature image
      if (signatureDataUrl) {
        pdf.addImage(signatureDataUrl, 'PNG', x + 30, y - 2, 30, 12)
      }
      y += 8
      
      // Registration number
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text(`N° d'inscription sur le registre : ${registrationNumber}`, x, y)
      y += 4
      
      // Room number
      pdf.text(`Chambre N° : ${roomNumber}`, x, y)
      y += 4
      
      // Phone
      pdf.text('☎ :', x, y)
      drawDottedLine(x + 8, y, maxWidth - 8)
    }
    
    // Draw 4 cards (2x2 grid)
    const startX = (pageWidth - (2 * cardWidth + cardSpacing)) / 2
    const startY = (pageHeight - (2 * cardHeight + cardSpacing)) / 2
    
    // Top-left card
    drawCard(startX, startY)
    
    // Top-right card
    drawCard(startX + cardWidth + cardSpacing, startY)
    
    // Bottom-left card
    drawCard(startX, startY + cardHeight + cardSpacing)
    
    // Bottom-right card
    drawCard(startX + cardWidth + cardSpacing, startY + cardHeight + cardSpacing)
    
    // Draw separator lines
    pdf.setLineWidth(borderWidth)
    // Vertical separator
    pdf.line(pageWidth / 2, startY - 2, pageWidth / 2, startY + 2 * cardHeight + cardSpacing + 2)
    // Horizontal separator
    pdf.line(startX - 2, pageHeight / 2, startX + 2 * cardWidth + cardSpacing + 2, pageHeight / 2)

    // 3) Générer et télécharger le PDF
    // Generate filename with customer name and date
    const customerName = formData.surname?.toUpperCase() || 'CLIENT'
    const today = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')
    pdf.save(`fiche-controle-${customerName}-${today}.pdf`)

    setSuccessMessage('✅ 4 fiches générées !')
    setIsGenerating(false)
    // 4) Revenir au dashboard après affichage du message
    setTimeout(() => onConfirm(), 600)
  }

  const FIELD_GROUPS: { title: string; Icon: typeof IdCard; keys: EditableKey[] }[] = [
    { title: 'Document', Icon: IdCard, keys: ['documentType', 'documentNumber', 'issuingCountry', 'dateDelivrance', 'expiryDate'] },
    { title: 'Identité', Icon: UserRound, keys: ['surname', 'givenNames', 'sex', 'dateOfBirth', 'lieuNaissance', 'nationality', 'profession', 'address'] },
    { title: 'Trajet', Icon: Route, keys: ['venantDe', 'allantA'] },
  ]
  const emptyCount = (Object.keys(fieldLabels) as EditableKey[]).filter((k) => !formData[k]?.trim()).length
  const SEX_OPTIONS = [
    { value: 'M', label: 'M — Masculin' },
    { value: 'F', label: 'F — Féminin' },
  ]
  const OBJET_OPTIONS = ['Tourisme', 'Affaires', 'Transit', 'Famille', 'Autre'].map((v) => ({ value: v, label: v }))

  return (
    <PageContainer>
      <PageHeader
        icon={ClipboardCheck}
        title="Confirmation des données"
        subtitle="Vérifiez les informations extraites, puis faites signer le client."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {confidencePercent !== null && confidencePercent > 0 && (
              <Badge tone={confidencePercent >= 80 ? 'success' : 'warning'} icon={Gauge}>
                Confiance OCR : {confidencePercent}%
              </Badge>
            )}
            <Badge tone={emptyCount === 0 ? 'success' : 'neutral'} dot>
              {emptyCount === 0 ? 'Tous les champs remplis' : `${emptyCount} champ${emptyCount > 1 ? 's' : ''} vide${emptyCount > 1 ? 's' : ''}`}
            </Badge>
          </div>
        }
      />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* ── Colonne gauche : données d'identité ── */}
          <Card className="lg:col-span-3" title="Données du client" description="Champs pré-remplis par l'OCR — corrigez si besoin." icon={UserRound}>
            <div className="space-y-6">
              {FIELD_GROUPS.map(({ title, Icon, keys }, gi) => (
                <motion.fieldset
                  key={title}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: motionTokens.slow, ease: motionTokens.ease, delay: gi * 0.06 }}
                >
                  <legend className="mb-3 flex items-center gap-2 text-overline uppercase text-subtle">
                    <Icon size={14} className="text-primary" aria-hidden /> {title}
                  </legend>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                    {keys.map((key) => {
                      const empty = !formData[key]?.trim()
                      const wide = key === 'address'
                      return key === 'sex' ? (
                        <Select
                          key={key}
                          label={fieldLabels[key]}
                          value={formData[key]}
                          onChange={handleFieldChange(key)}
                          placeholder="— Sélectionner —"
                          options={SEX_OPTIONS}
                        />
                      ) : (
                        <Input
                          key={key}
                          label={fieldLabels[key]}
                          value={formData[key]}
                          onChange={handleFieldChange(key)}
                          containerClassName={wide ? 'sm:col-span-2' : undefined}
                          className={empty ? 'border-dashed bg-surface-muted/60' : undefined}
                          placeholder={empty ? 'Non détecté — à compléter' : undefined}
                        />
                      )
                    })}
                  </div>
                </motion.fieldset>
              ))}
            </div>
          </Card>

          {/* ── Colonne droite : séjour, signature, validation ── */}
          <div className="space-y-6 lg:col-span-2 lg:self-start lg:sticky lg:top-6">
            <Card title="Séjour" icon={BedDouble}>
              <div className="space-y-4">
                <Input
                  id="roomNumber"
                  label="Numéro de chambre"
                  required
                  size="lg"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="Ex : 204"
                  leftIcon={BedDouble}
                  error={submitted && !roomNumber.trim() ? 'Le numéro de chambre est obligatoire.' : undefined}
                />
                <Select
                  id="objetVoyage"
                  label="Objet du voyage"
                  value={objetVoyage}
                  onChange={(e) => { setObjetVoyage(e.target.value); setObjetVoyageAutre('') }}
                  placeholder="— Sélectionner —"
                  options={OBJET_OPTIONS}
                />
                {objetVoyage === 'Autre' && (
                  <Input
                    aria-label="Précisez l'objet du voyage"
                    value={objetVoyageAutre}
                    onChange={(e) => setObjetVoyageAutre(e.target.value)}
                    placeholder="Précisez l'objet du voyage…"
                  />
                )}
              </div>
            </Card>

            <Card
              title="Signature du client"
              icon={PenLine}
              action={
                <Button type="button" variant="ghost" size="sm" icon={Eraser} onClick={handleClearSignature}>
                  Effacer
                </Button>
              }
            >
              <div className={`relative rounded-control border-2 border-dashed transition-colors duration-base ${
                submitted && signatureEmpty ? 'border-danger/60' : signatureEmpty ? 'border-line-strong' : 'border-primary/40'
              }`}>
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={300}
                  aria-label="Zone de signature du client"
                  className="block h-[120px] w-full touch-none rounded-control bg-surface sm:h-[150px]"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={stopDrawing}
                />
                {signatureEmpty && (
                  <span aria-hidden className="pointer-events-none absolute inset-x-6 bottom-6 flex items-end gap-2 border-b border-line-strong pb-1 text-caption text-subtle">
                    ✕ Signez ici
                  </span>
                )}
              </div>
              {submitted && signatureEmpty && (
                <p className="mt-2 text-caption font-medium text-danger" role="alert">La signature du client est obligatoire.</p>
              )}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <Button type="submit" size="lg" icon={Check} loading={isGenerating} disabled={isGenerating} className="sm:flex-1 lg:flex-none xl:flex-1">
                  {isGenerating ? 'Génération…' : 'Confirmer le check-in'}
                </Button>
                <Button type="button" size="lg" variant="secondary" icon={RotateCcw} disabled={isGenerating} onClick={handleReset}>
                  Recommencer
                </Button>
              </div>

              {successMessage && (
                <Alert tone="success" className="mt-4">{successMessage.replace(/^✅\s*/, '')}</Alert>
              )}
              {syncError && (
                <Alert tone="warning" className="mt-4">{syncError}</Alert>
              )}
            </Card>
          </div>
        </form>
      </motion.div>
    </PageContainer>
  )
}

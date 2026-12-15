import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Pencil, Lock, ScanLine, Sun, Maximize, RotateCcw, ShieldCheck, Lightbulb, CheckCircle2, FlipHorizontal2, SkipForward, Check, ArrowLeft, Mail, Sparkles } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import { Alert, Button, Card, Spinner } from '../components/ui'
import { buttonClasses } from '../components/ui/styles'
import { motionTokens } from '../design/tokens'
import { supabase } from '../lib/supabase'
import type { OCRData } from '../types/ocr'
import AutoScanCamera from '../components/AutoScanCamera'

type ScanProps = {
  onBack: () => void
  onCapture: (data: OCRData | null) => void
}

const BLOCK_MESSAGES: Record<string, { title: string; text: string }> = {
  expired:   { title: 'Votre essai gratuit est terminé', text: 'Abonnez-vous pour continuer à scanner les pièces d\'identité. Vos données sont conservées.' },
  quota:     { title: 'Quota de scans atteint', text: 'Vous avez utilisé tous les scans inclus dans votre formule pour cette période.' },
  suspended: { title: 'Compte suspendu', text: 'Contactez le support pour réactiver votre accès.' },
  no_hotel:  { title: 'Aucun établissement', text: 'Ce compte n\'est rattaché à aucun établissement.' },
}

export default function Scan({ onBack, onCapture }: ScanProps) {
  const navigate = useNavigate()
  const [blockedReason, setBlockedReason] = useState<string | null>(null)

  // Accès au scan OCR : essai actif, abonnement valide et quota non atteint
  useEffect(() => {
    let cancelled = false
    supabase.rpc('check_scan_access', { p_consume: false })
      .then(({ data }) => {
        const res = data as { allowed: boolean; reason: string | null } | null
        if (!cancelled && res && !res.allowed && res.reason) setBlockedReason(res.reason)
      })
    return () => { cancelled = true }
  }, [])
  const [capturedImage,      setCapturedImage]      = useState<string | null>(null)
  const [capturedImageBase64,setCapturedImageBase64] = useState<string | null>(null)
  const [analysisError,      setAnalysisError]      = useState<string | null>(null)
  const [canRetry,           setCanRetry]           = useState(false)
  const [isServiceError,     setIsServiceError]     = useState(false)
  const [isAnalyzing,        setIsAnalyzing]        = useState(false)
  const [rectoResult,        setRectoResult]        = useState<OCRData | null>(null)
  const [isVersoMode,        setIsVersoMode]        = useState(false)
  const [showVersoPrompt,    setShowVersoPrompt]    = useState(false)
  const isMountedRef = useRef(true)

  const analyseImage = async (imageBase64: string) => {
    const { data, error: fnError } = await supabase.functions.invoke('ocr', {
      body: { imageBase64 }
    })

    if (fnError) {
      // 403 = essai terminé / quota atteint / compte suspendu
      const ctx = (fnError as { context?: Response }).context
      if (ctx?.status === 403) {
        const body = await ctx.json().catch(() => null) as { code?: string } | null
        setBlockedReason(body?.code ?? 'expired')
        setIsAnalyzing(false)
        return
      }
      setAnalysisError('Service OCR temporairement indisponible. Veuillez utiliser la saisie manuelle.')
      setIsServiceError(true)
      setCanRetry(false)
      setIsAnalyzing(false)
      return
    }

    if (data.error) {
      const svcErr = (data.error as string).includes('temporairement indisponible')
      setAnalysisError(data.error)
      setIsServiceError(svcErr)
      setCanRetry(!svcErr)
      setIsAnalyzing(false)
      return
    }

    const ocrData: OCRData = {
      documentType:    data.type_piece    || 'CNI',
      needsVerso:      isVersoMode ? false : true,
      nom:             data.nom           || null,
      prenoms:         data.prenom        || null,
      dateNaissance:   data.date_naissance|| null,
      lieuNaissance:   data.lieu_naissance|| null,
      nationalite:     data.nationalite   || null,
      paysEmission:    data.pays_emission || null,
      sexe:            data.sexe          || null,
      numeroDocument:  data.numero_piece  || null,
      dateDelivrance:  data.date_delivrance || null,
      dateExpiration:  data.date_expiration || null,
      confidence:      0.8,
      adresse:         data.adresse       || null,
      profession:      data.profession    || null,
    }

    if (!isMountedRef.current) return
    handleScanResult(ocrData)
    setIsAnalyzing(false)
  }

  const handleScanResult = (result: OCRData) => {
    if (isVersoMode) {
      const merged: OCRData = {
        ...rectoResult!,
        ...(result.numeroDocument ? { numeroDocument: result.numeroDocument } : {}),
      }
      onCapture(merged)
    } else {
      if (result.documentType === 'CNI' || result.needsVerso === true) {
        setRectoResult(result)
        setShowVersoPrompt(true)
        setIsAnalyzing(false)
      } else {
        onCapture(result)
      }
    }
  }

  // Called by AutoScanCamera with the captured dataURL
  const handleAutoCapture = async (dataURL: string) => {
    const base64 = dataURL.split(',')[1]
    setCapturedImage(dataURL)
    setCapturedImageBase64(base64)
    setIsAnalyzing(true)
    await analyseImage(base64)
  }

  const handleManualInput = () => {
    onCapture({
      documentType: '', needsVerso: false,
      nom: '', prenoms: '', dateNaissance: '', lieuNaissance: '',
      nationalite: '', paysEmission: null, sexe: null,
      numeroDocument: '', dateDelivrance: '', dateExpiration: '',
      confidence: 0, adresse: '', profession: '',
    })
  }

  const handleSkipVerso = () => {
    if (rectoResult) onCapture(rectoResult)
  }

  const handleStartVerso = () => {
    setShowVersoPrompt(false)
    setIsVersoMode(true)
    setCapturedImage(null)
    setCapturedImageBase64(null)
    setAnalysisError(null)
  }

  const handleBackToRecto = () => {
    if (showVersoPrompt) {
      setShowVersoPrompt(false)
      setRectoResult(null)
    } else {
      setIsVersoMode(false)
      setRectoResult(null)
    }
    setCapturedImage(null)
    setCapturedImageBase64(null)
    setAnalysisError(null)
    setCanRetry(false)
    setIsServiceError(false)
  }

  const handleRetry = () => {
    setCapturedImage(null)
    setCapturedImageBase64(null)
    setAnalysisError(null)
    setIsAnalyzing(false)
    setCanRetry(false)
    setIsServiceError(false)
    // AutoScanCamera remounts automatically because capturedImage is now null
  }

  const handleRetryAnalysis = async () => {
    if (!capturedImageBase64 || isAnalyzing) return
    setIsAnalyzing(true)
    setAnalysisError(null)
    setCanRetry(false)
    setIsServiceError(false)
    try {
      await analyseImage(capturedImageBase64)
    } catch {
      if (isMountedRef.current) {
        setAnalysisError('Erreur analyse — utilisez la saisie manuelle')
        setCanRetry(true)
      }
    } finally {
      if (isMountedRef.current) setIsAnalyzing(false)
    }
  }

  if (blockedReason) {
    const msg = BLOCK_MESSAGES[blockedReason] ?? BLOCK_MESSAGES.expired
    const canSubscribe = blockedReason === 'expired' || blockedReason === 'quota'
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <Card className="w-full max-w-md text-center" variant="elevated">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
            <Lock size={28} className="text-primary" aria-hidden />
          </div>
          <h1 className="mb-2 text-h2 text-ink">{msg.title}</h1>
          <p className="mb-6 text-body-sm leading-relaxed text-muted">{msg.text}</p>
          <div className="space-y-2.5">
            {canSubscribe ? (
              <Button fullWidth size="lg" icon={Sparkles} onClick={() => navigate('/subscribe')}>
                Passer à l'abonnement
              </Button>
            ) : (
              <a href="mailto:perceptasn@gmail.com" className={buttonClasses({ size: 'lg', fullWidth: true })}>
                <Mail size={18} aria-hidden /> Contacter le support
              </a>
            )}
            <Button variant="secondary" fullWidth icon={ArrowLeft} onClick={onBack}>
              Retour au tableau de bord
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  // Étapes affichées, dérivées de l'état réel du scan
  const currentStep = showVersoPrompt || isVersoMode ? 1 : capturedImage && !analysisError && !isAnalyzing ? 2 : 0
  const steps = ['Recto', 'Verso (CNI)', 'Vérification']

  return (
    <PageContainer>
      <PageHeader
        icon={ScanLine}
        title={showVersoPrompt ? 'CNI détectée' : isVersoMode ? 'Scanner le verso' : 'Scanner un document'}
        subtitle={showVersoPrompt
          ? 'Retournez la carte pour scanner le verso'
          : isVersoMode
            ? 'Présentez le verso de la carte devant la caméra'
            : 'Posez la pièce devant la caméra — capture automatique'}
      />

      {/* ── Indicateur d'étapes ── */}
      <ol className="mb-5 flex items-center gap-2 text-caption font-semibold" aria-label="Étapes du scan">
        {steps.map((label, i) => {
          const done = i < currentStep
          const active = i === currentStep
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={active ? 'step' : undefined}>
              <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full transition-colors duration-base ${
                done ? 'bg-success text-white' : active ? 'bg-brand-gradient text-white shadow-primary' : 'bg-surface-muted text-subtle ring-1 ring-line'
              }`}>
                {done ? <Check size={14} aria-hidden /> : i + 1}
              </span>
              <span className={`whitespace-nowrap ${active ? 'text-ink' : 'text-muted'} ${active ? '' : 'hidden sm:inline'}`}>{label}</span>
              {i < steps.length - 1 && <span aria-hidden className={`h-px flex-1 ${done ? 'bg-success' : 'bg-line'}`} />}
            </li>
          )
        })}
      </ol>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
        className="flex flex-col items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-sm sm:p-6 md:gap-6 lg:col-span-2"
      >

        {/* ── Verso prompt ──────────────────────────────────────────────── */}
        {showVersoPrompt ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: motionTokens.slow, ease: motionTokens.ease }}
            className="flex min-h-[50vh] w-full max-w-md flex-col items-center justify-center text-center"
          >
            <div className="relative mb-6">
              <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-success/20 motion-reduce:animate-none" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-success-soft">
                <CheckCircle2 size={40} className="text-success" aria-hidden />
              </div>
            </div>
            <h2 className="mb-2 text-h2 text-ink">Recto lu avec succès</h2>
            <p className="mb-8 text-body text-muted">Retournez la carte pour scanner le verso et compléter le numéro (NIN).</p>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              <Button size="lg" icon={FlipHorizontal2} onClick={handleStartVerso}>
                Scanner le verso
              </Button>
              <Button size="lg" variant="secondary" icon={SkipForward} onClick={handleSkipVerso}>
                Passer le verso
              </Button>
            </div>
          </motion.div>

        /* ── Captured image + analysis ───────────────────────────────────── */
        ) : capturedImage ? (
          <div className="w-full max-w-xl">
            <div className="relative overflow-hidden rounded-control border border-line">
              <img
                src={capturedImage}
                alt="Capture du document"
                className={`w-full transition duration-slow ${isAnalyzing ? 'scale-[1.01] opacity-80' : ''}`}
              />
              {isAnalyzing && (
                <>
                  <span aria-hidden className="absolute inset-x-0 top-0 h-1/3 animate-scanline bg-gradient-to-b from-transparent via-primary/25 to-transparent motion-reduce:hidden" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-ink/70 py-2.5 text-body-sm font-medium text-white backdrop-blur-sm">
                    <Spinner size={16} className="text-white" /> Analyse en cours…
                  </div>
                </>
              )}
            </div>

            {!isAnalyzing && (
              <p className="mt-4 text-center text-body font-medium text-ink" role="status">
                {analysisError ? 'Analyse terminée' : 'Prêt pour confirmation'}
              </p>
            )}

            {isServiceError ? (
              <Alert
                tone="danger"
                className="mt-4"
                title="Analyse impossible"
                action={<Button size="sm" icon={Pencil} onClick={handleManualInput}>Saisie manuelle</Button>}
              >
                {analysisError}
              </Alert>
            ) : (
              <>
                {analysisError && (
                  <Alert tone="warning" className="mt-4">{analysisError}</Alert>
                )}
                {canRetry && (
                  <div className="mt-4 flex justify-center">
                    <Button variant="soft" icon={RotateCcw} onClick={handleRetryAnalysis} disabled={isAnalyzing}>
                      Réessayer l'analyse
                    </Button>
                  </div>
                )}
              </>
            )}

            <div className="mt-6 flex justify-center">
              <Button variant="secondary" icon={ScanLine} onClick={handleRetry} disabled={isAnalyzing}>
                Reprendre une photo
              </Button>
            </div>
          </div>

        /* ── Camera view (auto-scan) ──────────────────────────────────────── */
        ) : (
          <AutoScanCamera
            onCapture={handleAutoCapture}
            onManualInput={handleManualInput}
            onBack={isVersoMode ? handleBackToRecto : onBack}
          />
        )}
      </motion.div>

      {/* ── Conseils (desktop) ── */}
      <aside className="hidden space-y-6 lg:block">
        <Card title="Pour un scan réussi" icon={Lightbulb}>
          <ul className="space-y-4">
            {[
              { Icon: Sun, title: 'Bon éclairage', desc: 'Évitez les reflets et les ombres sur la pièce.' },
              { Icon: Maximize, title: 'Cadrage complet', desc: 'Les quatre coins du document doivent être visibles.' },
              { Icon: RotateCcw, title: 'Recto puis verso', desc: 'Pour une CNI, le verso complète le numéro (NIN).' },
              { Icon: ShieldCheck, title: 'Vérification', desc: "Vous relisez et corrigez les données avant l'enregistrement." },
            ].map(({ Icon, title, desc }) => (
              <li key={title} className="flex gap-3">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-control bg-primary-soft">
                  <Icon size={16} className="text-primary" aria-hidden />
                </div>
                <div>
                  <p className="text-body-sm font-semibold text-ink">{title}</p>
                  <p className="text-body-sm text-muted">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Pas de caméra ?" icon={Pencil} variant="muted">
          <p className="mb-4 text-body-sm text-muted">Saisissez les informations du client à la main.</p>
          <Button variant="secondary" fullWidth icon={Pencil} onClick={handleManualInput}>
            Saisie manuelle
          </Button>
        </Card>
      </aside>
      </div>
    </PageContainer>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Pencil, Lock, ScanLine, Sun, Maximize, RotateCcw, ShieldCheck, Lightbulb } from 'lucide-react'
import PageHeader, { PageContainer } from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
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
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
            <Lock size={28} className="text-amber-600" />
          </div>
          <h1 className="mb-3 text-2xl font-bold text-brand">{msg.title}</h1>
          <p className="text-slate-600 mb-6 leading-relaxed text-sm">{msg.text}</p>
          {canSubscribe ? (
            <button onClick={() => navigate('/subscribe')}
              className="w-full bg-brand text-white py-3 px-6 rounded-xl font-semibold hover:bg-brand/90 transition-colors mb-3">
              Passer à l'abonnement
            </button>
          ) : (
            <a href="mailto:perceptasn@gmail.com"
              className="block w-full bg-brand text-white py-3 px-6 rounded-xl font-semibold hover:bg-brand/90 transition-colors mb-3">
              Contacter le support
            </a>
          )}
          <button onClick={onBack}
            className="w-full border border-slate-200 text-slate-600 py-3 px-6 rounded-xl font-medium hover:bg-slate-50 transition-colors text-sm">
            Retour au tableau de bord
          </button>
        </div>
      </div>
    )
  }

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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 md:gap-6 lg:col-span-2"
      >

        {/* ── Verso prompt ──────────────────────────────────────────────── */}
        {showVersoPrompt ? (
          <div className="w-full max-w-xl flex flex-col items-center justify-center min-h-[60vh]">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mb-8">
              <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="mb-4 text-center text-base font-semibold text-slate-900">
              CNI détectée
            </h2>
            <p className="text-lg text-slate-700 mb-8 text-center">
              Retournez la carte pour scanner le verso
            </p>
            <div className="w-full space-y-4">
              <motion.button
                type="button"
                onClick={handleStartVerso}
                whileHover={{ scale: 1.03, transition: { duration: 0.12 } }}
                whileTap={{ scale: 0.97 }}
                className="w-full md:w-auto px-8 h-14 rounded-xl bg-brand text-white hover:bg-brand/90 transition-colors font-medium text-lg flex items-center justify-center gap-2"
              >
                Scanner le verso
              </motion.button>
              <motion.button
                type="button"
                onClick={handleSkipVerso}
                whileHover={{ scale: 1.02, transition: { duration: 0.12 } }}
                whileTap={{ scale: 0.97 }}
                className="w-full md:w-auto px-8 h-12 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
              >
                Passer le verso
              </motion.button>
            </div>
          </div>

        /* ── Captured image + analysis ───────────────────────────────────── */
        ) : capturedImage ? (
          <div className="w-full max-w-xl">
            <img
              src={capturedImage}
              alt="Capture du document"
              className="w-full rounded-xl border border-slate-200"
            />

            <div className="mt-6 flex items-center justify-center gap-3 text-slate-900">
              {isAnalyzing ? (
                <>
                  <span className="inline-block h-5 w-5 rounded-full border-2 border-brand border-t-transparent animate-spin" />
                  <p className="text-lg font-medium">Analyse en cours...</p>
                </>
              ) : (
                <p className="text-lg font-medium">
                  {analysisError ? 'Analyse terminée' : 'Prêt pour confirmation'}
                </p>
              )}
            </div>

            {isServiceError ? (
              <div className="mt-4 rounded-xl bg-red-50 border border-red-300 p-4 text-center">
                <p className="text-red-700 font-medium mb-4">{analysisError}</p>
                <button
                  type="button"
                  onClick={handleManualInput}
                  className="w-full h-12 rounded-xl bg-brand text-white font-bold hover:bg-brand/90 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Pencil size={16} /> Saisie manuelle
                </button>
              </div>
            ) : (
              <>
                {analysisError && (
                  <p className="mt-3 text-sm text-red-500 text-center">{analysisError}</p>
                )}
                {canRetry && (
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={handleRetryAnalysis}
                      disabled={isAnalyzing}
                      className="w-full md:w-auto px-8 h-12 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Réessayer l'analyse
                    </button>
                  </div>
                )}
              </>
            )}

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={handleRetry}
                disabled={isAnalyzing}
                className="w-full md:w-auto px-8 h-12 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Reprendre
              </button>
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
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-bg">
                  <Icon size={16} className="text-brand" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{title}</p>
                  <p className="text-sm text-slate-500">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Pas de caméra ?" icon={Pencil}>
          <p className="mb-4 text-sm text-slate-500">Saisissez les informations du client à la main.</p>
          <button
            type="button"
            onClick={handleManualInput}
            className="w-full rounded-xl border border-brand/25 bg-white px-4 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand-bg"
          >
            Saisie manuelle
          </button>
        </Card>
      </aside>
      </div>
    </PageContainer>
  )
}

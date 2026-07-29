import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { OCRData } from '../types/ocr'
import AutoScanCamera from '../components/AutoScanCamera'
import { theme } from '../theme'

type ScanProps = {
  onBack: () => void
  onCapture: (data: OCRData | null) => void
}

export default function Scan({ onBack, onCapture }: ScanProps) {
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

  const btnPrimary: React.CSSProperties = {
    width: '100%', height: 56, borderRadius: 999,
    background: theme.gradients.button, color: theme.colors.cream,
    border: 'none', fontWeight: 700, fontSize: '16px', cursor: 'pointer',
    boxShadow: theme.shadow.md,
  }

  const btnSecondary: React.CSSProperties = {
    width: '100%', height: 48, borderRadius: 999,
    background: 'transparent', color: theme.colors.primary,
    border: `1.5px solid ${theme.colors.primary}`, fontWeight: 600,
    fontSize: '15px', cursor: 'pointer',
  }

  return (
    <div style={{ minHeight: '100vh', background: theme.colors.creamLight }}>
      <header style={{
        background: theme.gradients.hero, minHeight: 64,
        padding: '12px 20px', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <h1 style={{ color: theme.colors.cream, fontSize: '18px', fontWeight: 800, margin: 0, textAlign: 'center' }}>
          {showVersoPrompt ? 'CNI détectée' : isVersoMode ? 'Scanner le verso' : 'Scanner un document'}
        </h1>
        {!showVersoPrompt && !isVersoMode && (
          <p style={{ color: 'rgba(248,231,201,.65)', fontSize: '13px', margin: '4px 0 0', textAlign: 'center' }}>
            Posez la pièce devant la caméra — capture automatique
          </p>
        )}
      </header>

      <main style={{ padding: '16px 16px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>

        {/* ── Verso prompt ──────────────────────────────────────────────── */}
        {showVersoPrompt ? (
          <div style={{ width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: `rgba(16,133,95,.12)`, border: `2px solid ${theme.colors.success}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 32,
            }}>
              <svg style={{ width: 40, height: 40, color: theme.colors.success }} fill="none" stroke={theme.colors.success} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, color: theme.colors.textDark, marginBottom: 12, textAlign: 'center' }}>
              CNI détectée
            </h2>
            <p style={{ fontSize: '16px', color: theme.colors.textMuted, marginBottom: 32, textAlign: 'center', lineHeight: 1.5 }}>
              Retournez la carte pour scanner le verso
            </p>
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button type="button" onClick={handleStartVerso} style={btnPrimary}>
                📷 Scanner le verso
              </button>
              <button type="button" onClick={handleSkipVerso} style={btnSecondary}>
                Passer le verso
              </button>
            </div>
          </div>

        /* ── Captured image + analysis ───────────────────────────────── */
        ) : capturedImage ? (
          <div style={{ width: '100%', maxWidth: 480 }}>
            <img
              src={capturedImage}
              alt="Capture du document"
              style={{ width: '100%', borderRadius: 12, border: `1px solid ${theme.colors.border}` }}
            />

            <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {isAnalyzing ? (
                <>
                  <span style={{
                    display: 'inline-block', width: 20, height: 20, borderRadius: '50%',
                    border: `2.5px solid rgba(6,78,59,.2)`,
                    borderTop: `2.5px solid ${theme.colors.primary}`,
                    animation: 'spin 1s linear infinite',
                  }} />
                  <p style={{ fontSize: '16px', fontWeight: 600, color: theme.colors.textDark, margin: 0 }}>Analyse en cours...</p>
                </>
              ) : (
                <p style={{ fontSize: '16px', fontWeight: 600, color: theme.colors.textDark, margin: 0 }}>
                  {analysisError ? 'Analyse terminée' : 'Prêt pour confirmation'}
                </p>
              )}
            </div>

            {isServiceError ? (
              <div style={{ marginTop: 16, borderRadius: 12, background: 'rgba(239,68,68,.06)', border: '1px solid rgba(239,68,68,.25)', padding: 16, textAlign: 'center' }}>
                <p style={{ color: '#DC2626', fontWeight: 600, marginBottom: 16, fontSize: '14px', margin: '0 0 16px' }}>{analysisError}</p>
                <button type="button" onClick={handleManualInput} style={{ ...btnPrimary, height: 48, fontSize: '15px' }}>
                  ✏️ Saisie manuelle
                </button>
              </div>
            ) : (
              <>
                {analysisError && (
                  <p style={{ marginTop: 12, fontSize: '13px', color: '#DC2626', textAlign: 'center' }}>{analysisError}</p>
                )}
                {canRetry && (
                  <div style={{ marginTop: 16 }}>
                    <button
                      type="button"
                      onClick={handleRetryAnalysis}
                      disabled={isAnalyzing}
                      style={{ ...btnSecondary, opacity: isAnalyzing ? 0.5 : 1, cursor: isAnalyzing ? 'not-allowed' : 'pointer' }}
                    >
                      Réessayer l'analyse
                    </button>
                  </div>
                )}
              </>
            )}

            <div style={{ marginTop: 16 }}>
              <button
                type="button"
                onClick={handleRetry}
                disabled={isAnalyzing}
                style={{ ...btnSecondary, opacity: isAnalyzing ? 0.5 : 1, cursor: isAnalyzing ? 'not-allowed' : 'pointer' }}
              >
                Reprendre
              </button>
            </div>
          </div>

        /* ── Camera view (AutoScanCamera gère son propre fond noir) ─── */
        ) : (
          <AutoScanCamera
            onCapture={handleAutoCapture}
            onManualInput={handleManualInput}
            onBack={isVersoMode ? handleBackToRecto : onBack}
          />
        )}
      </main>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

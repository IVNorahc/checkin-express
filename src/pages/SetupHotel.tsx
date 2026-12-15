import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import BackButton from '../components/BackButton'
import { Building2, Check, MapPin, Phone } from 'lucide-react'
import AuthShell, { AuthCard } from '../components/AuthShell'
import { Alert, Button, Input, Select } from '../components/ui'

export default function SetupHotel() {
  const navigate = useNavigate()
  const [hotelName, setHotelName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [country, setCountry] = useState('Sénégal')
  const [isLoading, setIsLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    // Vérifier si l'utilisateur est bien connecté et son email est confirmé
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user || !user.email_confirmed_at) {
        navigate('/')
        return
      }

      // Vérifier si l'hôtel existe déjà
      const { data: hotel } = await supabase
        .from('hotels')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (hotel) {
        navigate('/dashboard')
      }
    }

    checkAuth()
  }, [navigate])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFeedback(null)

    if (!hotelName.trim()) {
      setFeedback({ type: 'error', text: 'Le nom de l\'hôtel est obligatoire.' })
      return
    }

    if (!phone.trim()) {
      setFeedback({ type: 'error', text: 'Le numéro de téléphone est obligatoire.' })
      return
    }

    setIsLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        throw new Error('Utilisateur non connecté')
      }

      // Créer l'hôtel : essai gratuit de 7 jours, 50 scans.
      // Ces valeurs sont imposées côté serveur (trigger hotels_guard_billing).
      const trialEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

      const { error } = await supabase
        .from('hotels')
        .insert({
          user_id: user.id,
          hotel_name: hotelName.trim(),
          phone: phone.trim(),
          address: address.trim() || null,
          city: city.trim() || null,
          country: country,
          trial_start: new Date().toISOString(),
          trial_end: trialEnd.toISOString(),
          subscription_status: 'trial',
          ocr_scans_limit: 50,
          created_at: new Date().toISOString()
        })
        .select()

      if (error) {
        throw error
      }

      // Email de bienvenue — fire-and-forget, n'est pas bloquant
      supabase.functions.invoke('send-welcome-email', {
        body: { hotel_name: hotelName.trim(), email: user.email },
      }).catch((err) => console.error('[SetupHotel] Welcome email error:', err))

      setFeedback({ type: 'success', text: '✅ Hôtel enregistré avec succès ! Redirection vers le tableau de bord...' })

      // Rediriger vers le dashboard après 2 secondes
      setTimeout(() => {
        navigate('/dashboard')
      }, 2000)

    } catch (error: any) {
      setFeedback({ type: 'error', text: error.message || 'Une erreur est survenue lors de l\'enregistrement.' })
    } finally {
      setIsLoading(false)
    }
  }

  const COUNTRIES = ['Sénégal', 'France', 'Belgique', 'Suisse', 'Maroc', 'Tunisie', "Côte d'Ivoire", 'Mali', 'Autre']

  return (
    <AuthShell title="Configurons votre établissement." subtitle="Ces informations figureront sur vos fiches de police.">
      <AuthCard
        topSlot={<BackButton />}
        title="Configurez votre hôtel"
        subtitle="Essai gratuit 7 jours · 50 scans · Sans carte bancaire"
        footer={
          <ul className="grid grid-cols-1 gap-1.5 text-left text-caption text-muted sm:grid-cols-2">
            {['Accès complet aux fonctionnalités', 'Sans carte bancaire', 'Annulation à tout moment', 'Support technique 7j/7'].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check size={12} className="text-success" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nom de l’hôtel"
            placeholder="Nom de votre hôtel"
            leftIcon={Building2}
            value={hotelName}
            onChange={(e) => setHotelName(e.target.value)}
            required
          />
          <Input
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            placeholder="+221 33 123 45 67"
            leftIcon={Phone}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <Input
            label="Adresse"
            placeholder="123 Rue de la République"
            leftIcon={MapPin}
            autoComplete="street-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Ville" placeholder="Dakar" value={city} onChange={(e) => setCity(e.target.value)} />
            <Select label="Pays" value={country} onChange={(e) => setCountry(e.target.value)} options={COUNTRIES.map((c) => ({ value: c, label: c }))} />
          </div>

          <Button type="submit" size="lg" fullWidth loading={isLoading} className="!mt-6">
            {isLoading ? 'Enregistrement…' : 'Enregistrer mon hôtel'}
          </Button>

          {feedback && (
            <Alert tone={feedback.type === 'success' ? 'success' : 'danger'}>
              <span className="whitespace-pre-line">{feedback.text.replace(/^✅\s*/, '')}</span>
            </Alert>
          )}
        </form>
      </AuthCard>
    </AuthShell>
  )
}

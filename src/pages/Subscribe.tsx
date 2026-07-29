import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { motion } from 'framer-motion'

const LEMON_URL = 'https://checkin-express.lemonsqueezy.com/checkout/buy/00847c55-3cff-475c-8c02-0c31c2b3cb02?checkout[custom][plan]=unique'

export default function Subscribe() {
  const navigate = useNavigate()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [waiting, setWaiting] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return
      setUserEmail(data.session.user.email ?? null)

      // Redirect if active trial
      const { data: hotel } = await supabase
        .from('hotels')
        .select('subscription_status, trial_end')
        .eq('user_id', data.session.user.id)
        .single()

      if (
        hotel?.subscription_status === 'trial' &&
        hotel.trial_end &&
        new Date(hotel.trial_end) > new Date()
      ) {
        navigate('/dashboard', { replace: true })
      }
    }).catch(() => {})
  }, [navigate])

  const handleSubscribe = () => {
    const url = userEmail
      ? `${LEMON_URL}&checkout[email]=${encodeURIComponent(userEmail)}`
      : LEMON_URL
    window.open(url, '_blank')
    setWaiting(true)
  }

  const handleRefresh = async () => {
    const { data } = await supabase.auth.getSession()
    if (!data.session) { navigate('/login'); return }
    const { data: hotel } = await supabase
      .from('hotels')
      .select('subscription_status')
      .eq('user_id', data.session.user.id)
      .single()
    if (['starter', 'business', 'active', 'unique'].includes(hotel?.subscription_status ?? '')) {
      navigate('/dashboard')
    } else {
      alert('Paiement non encore détecté. Réessayez dans quelques secondes.')
    }
  }

  const features = [
    'Scans illimités',
    'Fiches de police automatiques',
    'Signature électronique',
    'Historique clients illimité',
    'Mode hors ligne',
    'Conformité RGPD',
    'Support prioritaire',
  ]

  return (
    <div style={{
      minHeight: '100vh',
      backgroundImage: "url('/hotel-bg.png')",
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }}>
      <div style={{
        minHeight: '100vh',
        background: 'rgba(232,244,253,0.88)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{ width: '100%', maxWidth: 480 }}
        >
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <img src="/percepta-logo.png" alt="Percepta" style={{ height: 48, width: 'auto', objectFit: 'contain', marginBottom: 8 }} />
          </div>

          {/* Card */}
          <div style={{
            background: '#fff',
            border: '2px solid #1e3a8a',
            borderRadius: 24,
            padding: '36px 32px',
            boxShadow: '0 20px 48px rgba(30,58,138,0.16)',
          }}>
            {/* Badge */}
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <span style={{
                display: 'inline-block',
                background: 'rgba(30,58,138,0.08)',
                color: '#1e3a8a',
                borderRadius: 20,
                padding: '5px 16px',
                fontSize: 13,
                fontWeight: 700,
              }}>
                Votre essai est terminé
              </span>
            </div>

            {/* Title */}
            <h1 style={{ textAlign: 'center', fontSize: 26, fontWeight: 900, color: '#1e293b', margin: '0 0 20px' }}>
              Check-in Express
            </h1>

            {/* Price */}
            <div style={{ textAlign: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 52, fontWeight: 900, color: '#1e3a8a', lineHeight: 1 }}>40 000 FCFA</span>
            </div>
            <div style={{ textAlign: 'center', color: '#94A3B8', fontSize: 14, marginBottom: 8 }}>
              /mois
            </div>
            <div style={{ textAlign: 'center', color: '#94A3B8', fontSize: 12, marginBottom: 28 }}>
              (~61 €)
            </div>

            {/* Features */}
            <ul style={{ listStyle: 'none', margin: '0 0 28px', padding: 0 }}>
              {features.map(f => (
                <li key={f} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 0', borderBottom: '1px solid #e2e8f0',
                  fontSize: 15, color: '#1e293b',
                }}>
                  <span style={{ color: '#16a34a', fontWeight: 700, flexShrink: 0 }}>✓</span>
                  {f}
                </li>
              ))}
            </ul>

            {/* CTA Button */}
            <motion.button
              onClick={handleSubscribe}
              whileHover={{ scale: 1.03, boxShadow: '0 8px 28px rgba(30,58,138,0.35)', transition: { duration: 0.12 } }}
              whileTap={{ scale: 0.97 }}
              style={{
                display: 'block', width: '100%',
                background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)',
                color: 'white', border: 'none', borderRadius: 14,
                padding: '16px', fontSize: 17, fontWeight: 800,
                cursor: 'pointer', marginBottom: 12,
                boxShadow: '0 6px 20px rgba(30,58,138,0.3)',
              }}
            >
              Souscrire maintenant
            </motion.button>

            {/* Security */}
            <p style={{ textAlign: 'center', fontSize: 13, color: '#94A3B8', margin: 0 }}>
              🔒 Paiement sécurisé via Lemon Squeezy · Annulation à tout moment
            </p>

            {/* Refresh after payment */}
            {waiting && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                style={{ marginTop: 20, padding: '14px', background: 'rgba(232,244,253,0.8)', borderRadius: 12, textAlign: 'center', border: '1px solid #bfdbfe' }}
              >
                <p style={{ color: '#1e3a8a', fontWeight: 600, margin: '0 0 10px', fontSize: 14 }}>
                  Une fois votre paiement effectué :
                </p>
                <motion.button
                  onClick={handleRefresh}
                  whileHover={{ scale: 1.03, transition: { duration: 0.12 } }}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)',
                    color: 'white', border: 'none', borderRadius: 10,
                    padding: '10px 24px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  Actualiser mon accès
                </motion.button>
              </motion.div>
            )}
          </div>

          {/* Contact */}
          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <a href="mailto:perceptasn@gmail.com" style={{ color: '#64748b', fontSize: 13, textDecoration: 'none' }}>
              Des questions ? perceptasn@gmail.com
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { motion } from 'framer-motion'

const CONTACT_SUBJECT = encodeURIComponent('Activation de mon abonnement Check-in Express')
const CONTACT_HREF = `mailto:perceptasn@gmail.com?subject=${CONTACT_SUBJECT}`

export default function Subscribe() {
  const navigate = useNavigate()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [hotelName, setHotelName] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return
      setUserEmail(data.session.user.email ?? null)

      const { data: hotel } = await supabase
        .from('hotels')
        .select('subscription_status, trial_end, hotel_name')
        .eq('user_id', data.session.user.id)
        .single()

      if (hotel?.hotel_name) setHotelName(hotel.hotel_name)

      // Rediriger si l'essai est encore actif
      if (
        hotel?.subscription_status === 'trial' &&
        hotel.trial_end &&
        new Date(hotel.trial_end) > new Date()
      ) {
        navigate('/dashboard', { replace: true })
      }

      // Rediriger si l'abonnement est actif
      if (['starter', 'business', 'active', 'unique'].includes(hotel?.subscription_status ?? '')) {
        navigate('/dashboard', { replace: true })
      }
    }).catch(() => {})
  }, [navigate])

  const features = [
    'Scans illimités',
    'Fiches de police automatiques',
    'Signature électronique',
    'Historique clients illimité',
    'Mode hors ligne',
    'Conformité RGPD',
    'Support prioritaire',
  ]

  const contactBody = encodeURIComponent(
    `Bonjour,\n\nJe souhaite activer mon abonnement Check-in Express.\n\nÉtablissement : ${hotelName ?? '—'}\nEmail : ${userEmail ?? '—'}\n\nMerci de me contacter pour finaliser l'activation.\n\nCordialement`
  )
  const contactHrefFull = `mailto:perceptasn@gmail.com?subject=${CONTACT_SUBJECT}&body=${contactBody}`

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
                Votre période d'essai est terminée
              </span>
            </div>

            <h1 style={{ textAlign: 'center', fontSize: 26, fontWeight: 900, color: '#1e293b', margin: '0 0 8px' }}>
              Continuez avec Check-in Express
            </h1>
            <p style={{ textAlign: 'center', color: '#64748b', fontSize: 14, margin: '0 0 24px', lineHeight: '1.5' }}>
              Vos données sont conservées. Contactez-nous pour activer votre abonnement et reprendre immédiatement.
            </p>

            {/* Price */}
            <div style={{ textAlign: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 48, fontWeight: 900, color: '#1e3a8a', lineHeight: 1 }}>40 000 FCFA</span>
            </div>
            <div style={{ textAlign: 'center', color: '#94A3B8', fontSize: 14, marginBottom: 8 }}>/mois</div>
            <div style={{ textAlign: 'center', color: '#94A3B8', fontSize: 12, marginBottom: 28 }}>(~61 €)</div>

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

            {/* CTA */}
            <motion.a
              href={contactHrefFull}
              whileHover={{ scale: 1.03, transition: { duration: 0.12 } }}
              whileTap={{ scale: 0.97 }}
              style={{
                display: 'block', width: '100%',
                background: 'linear-gradient(135deg, #1e3a8a, #4a90d9)',
                color: 'white', border: 'none', borderRadius: 14,
                padding: '16px', fontSize: 17, fontWeight: 800,
                cursor: 'pointer', marginBottom: 12,
                boxShadow: '0 6px 20px rgba(30,58,138,0.3)',
                textAlign: 'center', textDecoration: 'none',
                boxSizing: 'border-box',
              }}
            >
              📧 Activer mon abonnement
            </motion.a>

            <p style={{ textAlign: 'center', fontSize: 13, color: '#94A3B8', margin: '0 0 16px' }}>
              Réponse sous 24h · Activation immédiate · Données conservées
            </p>

            {/* WhatsApp alternative */}
            <div style={{
              background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.2)',
              borderRadius: 12, padding: '14px 16px', textAlign: 'center',
            }}>
              <p style={{ margin: 0, fontSize: 13, color: '#166534' }}>
                Ou contactez-nous directement sur{' '}
                <a
                  href="https://wa.me/221711279503?text=Bonjour%2C%20je%20souhaite%20activer%20mon%20abonnement%20Check-in%20Express."
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#15803d', fontWeight: 700, textDecoration: 'underline' }}
                >
                  WhatsApp +221 71 127 95 03
                </a>
              </p>
            </div>
          </div>

          {/* Déconnexion */}
          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <button
              onClick={() => { supabase.auth.signOut().then(() => { window.location.href = '/login' }) }}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 13, cursor: 'pointer', textDecoration: 'underline' }}
            >
              Se déconnecter
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

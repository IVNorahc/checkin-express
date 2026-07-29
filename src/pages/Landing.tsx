import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { theme } from '../theme'

const CSS = `
  @keyframes meshA{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(5%,-8%) scale(1.12)}}
  @keyframes meshB{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-8%,6%) scale(1.15)}}
  @keyframes meshC{0%,100%{transform:translate(0,0)}33%{transform:translate(6%,5%)}66%{transform:translate(-4%,-6%)}}
  @keyframes phoneFloat{0%,100%{transform:translateY(0) rotate(-.5deg)}50%{transform:translateY(-12px) rotate(.5deg)}}
  @keyframes floatA{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(1deg)}}
  @keyframes floatB{0%,100%{transform:translateY(0) rotate(2deg)}50%{transform:translateY(-8px) rotate(-1deg)}}
  @keyframes floatC{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-14px) rotate(2deg)}}
  @keyframes scrollApp{0%{transform:translateY(0)}100%{transform:translateY(-1350px)}}
  @keyframes scanLine{0%,100%{top:15%}50%{top:72%}}
  @keyframes pulseBadge{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.85;transform:scale(1.02)}}
  @keyframes gradBorder{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
  .phone-scroll:hover{animation-play-state:paused!important}
  html{scroll-behavior:smooth}
`

function AnimCounter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView) return
    let n = 0
    const step = Math.max(1, Math.ceil(to / 80))
    const t = setInterval(() => {
      n = Math.min(n + step, to)
      setV(n)
      if (n >= to) clearInterval(t)
    }, 20)
    return () => clearInterval(t)
  }, [inView, to])
  return <span ref={ref}>{v}{suffix}</span>
}

function PhoneMockup() {
  const { scrollYProgress } = useScroll()
  const yParallax = useTransform(scrollYProgress, [0, 0.4], [0, -40])

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', padding: '20px 80px 20px 20px' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, rgba(6,78,59,.22) 0%, rgba(201,162,39,.12) 50%, transparent 70%)', filter: 'blur(55px)', pointerEvents: 'none' }} />

      <motion.div style={{ y: yParallax, position: 'relative', zIndex: 1 }}
        initial={{ x: 100, opacity: 0, rotateY: -15 }}
        animate={{ x: 0, opacity: 1, rotateY: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut', delay: 0.15 }}>

        <div style={{ animation: 'phoneFloat 3.5s ease-in-out infinite' }}>
          <div style={{
            width: 275, height: 575,
            background: 'linear-gradient(145deg, #0A2E23, #1A3A2A)',
            borderRadius: 44, padding: 11,
            boxShadow: '0 50px 100px rgba(6,78,59,.28), 0 20px 40px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.08), inset 0 1px 0 rgba(255,255,255,.12)',
          }}>
            <div style={{ position: 'absolute', left: -3, top: 115, width: 3, height: 28, background: '#1A3A2A', borderRadius: '2px 0 0 2px' }} />
            <div style={{ position: 'absolute', left: -3, top: 155, width: 3, height: 48, background: '#1A3A2A', borderRadius: '2px 0 0 2px' }} />
            <div style={{ position: 'absolute', left: -3, top: 215, width: 3, height: 48, background: '#1A3A2A', borderRadius: '2px 0 0 2px' }} />
            <div style={{ position: 'absolute', right: -3, top: 165, width: 3, height: 58, background: '#1A3A2A', borderRadius: '0 2px 2px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'center', padding: '5px 0 2px' }}>
              <div style={{ width: 98, height: 25, background: '#000', borderRadius: 18 }} />
            </div>
            <div style={{ height: 503, background: theme.colors.creamLight, borderRadius: 32, overflow: 'hidden' }}>
              <div className="phone-scroll" style={{ animation: 'scrollApp 12s ease-in-out infinite alternate', willChange: 'transform' }}>

                {/* Screen 1: Dashboard */}
                <div style={{ height: 503, background: theme.colors.cream, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ background: theme.gradients.hero, padding: '9px 11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ color: theme.colors.cream, fontSize: 8, fontWeight: 800 }}>🏨 Hôtel Dakar</div>
                      <div style={{ color: 'rgba(248,231,201,.6)', fontSize: 5.5 }}>Bonsoir !</div>
                    </div>
                    <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(248,231,201,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9 }}>👤</div>
                  </div>
                  <div style={{ display: 'flex', gap: 5, padding: '7px 7px 0' }}>
                    {[['📅', '12', 'Auj.'], ['🛎', '5', 'Présents'], ['📊', '47', 'Mois']].map(([ic, v, l]) => (
                      <div key={l} style={{ flex: 1, background: '#fff', borderRadius: 7, padding: '5px 3px', textAlign: 'center', boxShadow: '0 1px 4px rgba(6,78,59,.08)' }}>
                        <div style={{ fontSize: 9 }}>{ic}</div>
                        <div style={{ fontSize: 10, fontWeight: 800, color: theme.colors.primary }}>{v}</div>
                        <div style={{ fontSize: 5, color: theme.colors.textMuted }}>{l}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: '7px 7px 0' }}>
                    <div style={{ background: theme.gradients.cta, borderRadius: 8, padding: '6px 0', textAlign: 'center', color: theme.colors.primary, fontSize: 6.5, fontWeight: 700 }}>📸 SCANNER UN DOCUMENT</div>
                  </div>
                  <div style={{ padding: '6px 7px 0', flex: 1 }}>
                    <div style={{ fontSize: 6.5, fontWeight: 700, color: theme.colors.textDark, marginBottom: 5 }}>Derniers clients</div>
                    {['DIALLO Ibrahim', 'SECK Fatou', 'NDIAYE Moussa'].map(n => (
                      <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 7px', background: '#fff', borderRadius: 7, marginBottom: 4, boxShadow: '0 1px 2px rgba(0,0,0,.05)' }}>
                        <div style={{ width: 16, height: 16, borderRadius: '50%', background: theme.gradients.button, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 7 }}>{n[0]}</div>
                        <div>
                          <div style={{ fontSize: 6, fontWeight: 600, color: theme.colors.textDark }}>{n}</div>
                          <div style={{ fontSize: 5, color: theme.colors.textMuted }}>Aujourd'hui</div>
                        </div>
                        <div style={{ marginLeft: 'auto', fontSize: 5, color: theme.colors.success, fontWeight: 600 }}>✓</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Screen 2: Scan */}
                <div style={{ height: 503, background: '#0F172A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <div style={{ color: 'rgba(255,255,255,.5)', fontSize: 7 }}>Placez le document dans le cadre</div>
                  <div style={{ position: 'relative', width: 185, height: 120, border: `2px solid ${theme.colors.gold}`, borderRadius: 10, overflow: 'hidden' }}>
                    {['tl', 'tr', 'bl', 'br'].map(p => (
                      <div key={p} style={{
                        position: 'absolute',
                        top: p.startsWith('t') ? 0 : 'auto', bottom: p.startsWith('b') ? 0 : 'auto',
                        left: p.endsWith('l') ? 0 : 'auto', right: p.endsWith('r') ? 0 : 'auto',
                        width: 11, height: 11,
                        borderTop: p.startsWith('t') ? `2.5px solid ${theme.colors.gold}` : 'none',
                        borderBottom: p.startsWith('b') ? `2.5px solid ${theme.colors.gold}` : 'none',
                        borderLeft: p.endsWith('l') ? `2.5px solid ${theme.colors.gold}` : 'none',
                        borderRight: p.endsWith('r') ? `2.5px solid ${theme.colors.gold}` : 'none',
                      }} />
                    ))}
                    <div style={{ position: 'absolute', left: 0, right: 0, height: 1.5, background: `linear-gradient(90deg, transparent, ${theme.colors.gold}, transparent)`, boxShadow: `0 0 8px ${theme.colors.gold}`, animation: 'scanLine 1.2s ease-in-out infinite' }} />
                    <div style={{ position: 'absolute', inset: 8, background: 'rgba(6,78,59,.1)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ color: 'rgba(255,255,255,.25)', fontSize: 20 }}>📄</span>
                    </div>
                  </div>
                  <div style={{ color: theme.colors.gold, fontSize: 7 }}>Détection automatique...</div>
                  <div style={{ color: 'rgba(255,255,255,.35)', fontSize: 6 }}>IA · OCR · Temps réel</div>
                </div>

                {/* Screen 3: Confirm */}
                <div style={{ height: 503, background: '#fff', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ background: theme.gradients.hero, padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ color: theme.colors.cream, fontSize: 7 }}>←</span>
                    <span style={{ color: theme.colors.cream, fontSize: 7, fontWeight: 700 }}>Vérification</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '7px 0 5px' }}>
                    <div style={{ background: 'rgba(16,133,95,.1)', border: '1px solid #10855F', borderRadius: 16, padding: '3px 9px', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 8 }}>✅</span>
                      <span style={{ color: '#10855F', fontSize: 6, fontWeight: 700 }}>Document lu avec succès</span>
                    </div>
                  </div>
                  {[['Nom', 'DIALLO'], ['Prénom', 'Ibrahim'], ['N° doc', 'SN123456'], ['Naissance', '12/05/1985'], ['Nationalité', 'SEN'], ['Expiration', '2030-06']].map(([l, val]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3.5px 10px', borderBottom: `1px solid ${theme.colors.creamLight}` }}>
                      <span style={{ color: theme.colors.textMuted, fontSize: 6.5 }}>{l}</span>
                      <span style={{ color: theme.colors.textDark, fontSize: 6.5, fontWeight: 600 }}>{val}</span>
                    </div>
                  ))}
                  <div style={{ padding: '8px 10px', marginTop: 'auto' }}>
                    <div style={{ background: theme.gradients.button, borderRadius: 7, padding: '6px 0', textAlign: 'center', color: theme.colors.cream, fontSize: 6.5, fontWeight: 700 }}>✓ Confirmer & Générer PDF</div>
                  </div>
                </div>

                {/* Screen 4: PDF */}
                <div style={{ height: 503, background: theme.colors.creamLight, display: 'flex', flexDirection: 'column', padding: 11 }}>
                  <div style={{ flex: 1, background: '#fff', borderRadius: 8, boxShadow: '0 2px 12px rgba(0,0,0,.08)', overflow: 'hidden' }}>
                    <div style={{ background: '#0A2E23', padding: '7px 9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: theme.colors.cream, fontSize: 6, fontWeight: 700 }}>FICHE DE POLICE #2847</span>
                      <span style={{ color: theme.colors.success, fontSize: 6 }}>✓ Conforme</span>
                    </div>
                    <div style={{ padding: 9 }}>
                      <div style={{ textAlign: 'center', marginBottom: 7 }}>
                        <div style={{ fontSize: 7, fontWeight: 700, color: theme.colors.textDark }}>FICHE D'HÉBERGEMENT</div>
                        <div style={{ fontSize: 5.5, color: theme.colors.textMuted }}>Hôtel Dakar · Sénégal</div>
                      </div>
                      {[...Array(9)].map((_, i) => (
                        <div key={i} style={{ height: 3.5, background: i % 3 === 0 ? theme.colors.creamDark : theme.colors.cream, borderRadius: 2, marginBottom: 4.5, width: i % 2 === 0 ? '100%' : '65%' }} />
                      ))}
                      <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center' }}>
                        <div style={{ background: theme.gradients.button, borderRadius: 6, padding: '5px 10px', color: theme.colors.cream, fontSize: 5.5, fontWeight: 700 }}>🖨️ Imprimer / Télécharger</div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating badges */}
      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }}
        style={{ position: 'absolute', top: 40, right: 0, background: '#fff', borderRadius: 12, padding: '8px 12px', boxShadow: theme.shadow.md, display: 'flex', alignItems: 'center', gap: 6, animation: 'floatA 2.5s ease-in-out infinite', zIndex: 5, whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 14 }}>✅</span>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, color: theme.colors.textDark }}>Check-in réussi !</div>
          <div style={{ fontSize: 8, color: theme.colors.success }}>DIALLO Ibrahim</div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.7 }}
        style={{ position: 'absolute', bottom: 130, left: 0, background: theme.gradients.button, borderRadius: 10, padding: '8px 14px', boxShadow: '0 8px 24px rgba(6,78,59,.35)', animation: 'floatB 3s ease-in-out infinite', zIndex: 5, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: theme.colors.cream }}>⚡ 30 secondes</div>
        <div style={{ fontSize: 7, color: 'rgba(248,231,201,.7)' }}>par check-in</div>
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.9 }}
        style={{ position: 'absolute', bottom: 210, right: -5, background: 'rgba(16,133,95,.1)', border: '1px solid rgba(16,133,95,.3)', borderRadius: 20, padding: '6px 12px', animation: 'floatC 3.5s ease-in-out infinite', zIndex: 5, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: theme.colors.success }}>🔒 RGPD Conforme</div>
      </motion.div>
    </div>
  )
}

function HowCard({ icon, title, desc, delay, index }: { icon: string; title: string; desc: string; delay: number; index: number }) {
  return (
    <motion.div
      whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 40 }} viewport={{ once: true }}
      transition={{ duration: 0.25, delay }}
      whileHover={{ y: -8, transition: { duration: 0.12 } }}
      style={{ background: '#fff', borderRadius: 20, padding: '32px 28px', textAlign: 'center', border: `1px solid ${theme.colors.border}`, boxShadow: theme.shadow.sm, cursor: 'default' }}>
      <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
        <div style={{ width: 68, height: 68, borderRadius: '50%', background: theme.gradients.button, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, boxShadow: '0 8px 24px rgba(6,78,59,.25)' }}>{icon}</div>
        <div style={{ position: 'absolute', top: -8, right: -8, width: 22, height: 22, background: theme.gradients.cta, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.colors.primary, fontSize: 10, fontWeight: 800 }}>{index + 1}</div>
      </div>
      <h3 style={{ fontSize: 20, fontWeight: 800, color: theme.colors.textDark, marginBottom: 10 }}>{title}</h3>
      <p style={{ fontSize: 15, color: theme.colors.textMuted, lineHeight: 1.65, margin: 0 }}>{desc}</p>
    </motion.div>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        const isAdmin = data.session.user?.user_metadata?.is_admin === true
        navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
      } else {
        setChecking(false)
      }
    }).catch(() => setChecking(false))
  }, [navigate])

  if (checking) return null

  const toLogin = () => navigate('/login')

  return (
    <div style={{ minHeight: '100vh', background: theme.colors.creamLight, fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', color: theme.colors.textDark }}>
      <style>{CSS}</style>

      {/* Navbar */}
      <motion.nav initial={{ y: -80 }} animate={{ y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}
        style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000, background: theme.gradients.hero, boxShadow: theme.shadow.md }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '3px 7px' }}>
              <img src="/percepta-logo.png" alt="Percepta" style={{ height: 30, width: 'auto', objectFit: 'contain', filter: 'brightness(10)' }} />
            </div>
            <span style={{ fontWeight: 800, fontSize: 17, color: theme.colors.cream }}>Check-in Express</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <motion.button whileHover={{ scale: 1.04, transition: { duration: 0.12 } }} whileTap={{ scale: 0.96 }} onClick={toLogin}
              style={{ background: 'none', border: '1.5px solid rgba(248,231,201,.4)', color: theme.colors.cream, borderRadius: 10, padding: '8px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              Se connecter
            </motion.button>
            <motion.button whileHover={{ scale: 1.04, boxShadow: theme.shadow.gold, transition: { duration: 0.12 } }} whileTap={{ scale: 0.96 }} onClick={toLogin}
              style={{ background: theme.gradients.cta, border: 'none', color: theme.colors.primary, borderRadius: 10, padding: '9px 22px', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 15px rgba(201,162,39,.3)' }}>
              Essai gratuit
            </motion.button>
          </div>
        </div>
      </motion.nav>

      {/* Hero */}
      <section style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', paddingTop: 68 }}>
        <div style={{ position: 'absolute', inset: 0, background: theme.gradients.cream, zIndex: 0 }} />
        <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '60%', height: '60%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,78,59,.18), transparent 70%)', animation: 'meshA 7s ease-in-out infinite', zIndex: 0 }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-5%', width: '55%', height: '65%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(201,162,39,.18), transparent 70%)', animation: 'meshB 7s ease-in-out infinite', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: '30%', right: '20%', width: '40%', height: '40%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,78,59,.10), transparent 70%)', animation: 'meshC 7s ease-in-out infinite', zIndex: 0 }} />

        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '60px 24px', position: 'relative', zIndex: 1, width: '100%' }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

            <div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(6,78,59,.08)', border: '1px solid rgba(6,78,59,.2)', borderRadius: 24, padding: '6px 14px 6px 8px', marginBottom: 24, animation: 'pulseBadge 2s ease-in-out infinite' }}>
                <span style={{ background: theme.gradients.button, borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>⚡</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: theme.colors.primary }}>Nouveau — OCR par Intelligence Artificielle</span>
              </motion.div>

              <h1 style={{ fontSize: 'clamp(36px, 5vw, 54px)', fontWeight: 900, lineHeight: 1.1, marginBottom: 20, color: theme.colors.textDark }}>
                {['Le', 'check-in', 'hôtelier', 'en'].map((word, i) => (
                  <motion.span key={word} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04, duration: 0.25 }}
                    style={{ display: 'inline-block', marginRight: '.28em' }}>
                    {word}
                  </motion.span>
                ))}
                <br />
                <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22, duration: 0.25 }}
                  style={{ display: 'inline-block', backgroundImage: theme.gradients.hero, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  30 secondes
                </motion.span>
                {' '}
                <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26, duration: 0.25 }} style={{ display: 'inline-block' }}>
                  chrono
                </motion.span>
              </h1>

              <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.25 }}
                style={{ fontSize: 18, color: theme.colors.textMuted, lineHeight: 1.7, marginBottom: 32, maxWidth: 480 }}>
                Scannez, validez, imprimez. Vos fiches de police générées automatiquement par intelligence artificielle.
              </motion.p>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26, duration: 0.25 }}
                style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 32 }}>
                <motion.button onClick={toLogin}
                  whileHover={{ scale: 1.05, boxShadow: theme.shadow.gold, transition: { duration: 0.12 } }} whileTap={{ scale: 0.96 }}
                  style={{ background: theme.gradients.cta, color: theme.colors.primary, border: 'none', borderRadius: 14, padding: '15px 30px', fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 6px 20px rgba(201,162,39,.3)' }}>
                  Démarrer gratuitement →
                </motion.button>
                <motion.button onClick={toLogin}
                  whileHover={{ scale: 1.04, transition: { duration: 0.12 } }} whileTap={{ scale: 0.96 }}
                  style={{ background: 'rgba(255,255,255,.9)', color: theme.colors.primary, border: '2px solid rgba(6,78,59,.3)', borderRadius: 14, padding: '15px 26px', fontSize: 16, fontWeight: 600, cursor: 'pointer', backdropFilter: 'blur(10px)' }}>
                  ▶ Voir la démo
                </motion.button>
              </motion.div>

              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35, duration: 0.25 }}
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['✓ 7 jours offerts', '✓ Sans carte bancaire', '✓ Annulation libre'].map(b => (
                  <div key={b} style={{ background: 'rgba(255,255,255,.8)', borderRadius: 20, padding: '6px 14px', fontSize: 13, fontWeight: 600, color: theme.colors.textMuted, border: '1px solid rgba(6,78,59,.12)', backdropFilter: 'blur(8px)' }}>{b}</div>
                ))}
              </motion.div>
            </div>

            <div className="flex justify-center lg:justify-end mt-12 lg:mt-0">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </section>

      {/* Before / After */}
      <section style={{ padding: '96px 24px', background: theme.colors.creamLight }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <motion.div
            whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 30 }}
            viewport={{ once: true }} transition={{ duration: 0.25 }}
            style={{ textAlign: 'center', marginBottom: 56 }}
          >
            <div style={{ display: 'inline-block', background: 'rgba(6,78,59,.08)', color: theme.colors.primary, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
              La différence
            </div>
            <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 900, color: theme.colors.textDark, margin: 0, lineHeight: 1.2 }}>
              Le même client.<br />Deux expériences.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* "Avec" — first on mobile, right on desktop */}
            <motion.div
              whileInView={{ opacity: 1, x: 0 }} initial={{ opacity: 0, x: 40 }}
              viewport={{ once: true }} transition={{ duration: 0.25, delay: 0.1 }}
              className="order-first md:order-last"
              style={{
                background: theme.gradients.hero,
                borderRadius: theme.radius.xl,
                padding: '36px 32px',
                boxShadow: theme.shadow.lg,
                border: `2px solid ${theme.colors.gold}`,
              }}
            >
              <div style={{ marginBottom: 24 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(201,162,39,.2)', borderRadius: 20, padding: '4px 14px', marginBottom: 14 }}>
                  <span style={{ fontSize: 12 }}>⭐</span>
                  <span style={{ color: theme.colors.gold, fontSize: 13, fontWeight: 700 }}>Recommandé</span>
                </div>
                <h3 style={{ fontSize: 22, fontWeight: 900, color: theme.colors.cream, margin: 0 }}>Avec Check-in Express</h3>
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  "La pièce d'identité est lue automatiquement par l'IA",
                  '30 secondes par arrivée',
                  'Fiche de police conforme générée en PDF, archivée et retrouvable',
                  'Zéro erreur : les données viennent du document officiel',
                  "Le client est accueilli, pas mis en attente",
                ].map(item => (
                  <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: theme.gradients.cta, color: theme.colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0, marginTop: 2 }}>✓</span>
                    <span style={{ color: theme.colors.cream, fontSize: 15, lineHeight: 1.6 }}>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* "Sans" — second on mobile, left on desktop */}
            <motion.div
              whileInView={{ opacity: 1, x: 0 }} initial={{ opacity: 0, x: -40 }}
              viewport={{ once: true }} transition={{ duration: 0.25, delay: 0.05 }}
              className="order-last md:order-first"
              style={{
                background: '#F5F4F0',
                borderRadius: theme.radius.xl,
                padding: '36px 32px',
                border: '1.5px solid #CCC9BE',
                boxShadow: '0 4px 16px rgba(0,0,0,0.05)',
              }}
            >
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 22, fontWeight: 900, color: '#5A574F', margin: 0 }}>Aujourd'hui</h3>
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  "Le réceptionniste recopie chaque pièce d'identité à la main",
                  "4 à 5 minutes par arrivée, plus long aux heures d'affluence",
                  "Fiches de police manuscrites, difficiles à retrouver en cas de contrôle",
                  "Erreurs de saisie sur les noms et numéros de pièce",
                  "Le client attend au comptoir",
                ].map(item => (
                  <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(180,83,9,.1)', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0, marginTop: 2 }}>✕</span>
                    <span style={{ color: '#7A756A', fontSize: 15, lineHeight: 1.6 }}>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding: '96px 24px', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 30 }} viewport={{ once: true }} transition={{ duration: 0.25 }}
            style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ display: 'inline-block', background: 'rgba(6,78,59,.08)', color: theme.colors.primary, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
              Comment ça marche
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 900, color: theme.colors.textDark, margin: 0 }}>3 étapes, 30 secondes</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '📸', title: 'Scannez', desc: 'Posez la pièce d\'identité devant la caméra. Notre IA analyse le document en temps réel.' },
              { icon: '✍️', title: 'Validez', desc: 'Vérifiez les données extraites automatiquement. Signature électronique intégrée.' },
              { icon: '🖨️', title: 'Imprimez', desc: 'Votre fiche de police conforme est générée en PDF et prête à être envoyée.' },
            ].map(({ icon, title, desc }, i) => (
              <HowCard key={title} icon={icon} title={title} desc={desc} delay={i * 0.07} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ padding: '80px 24px', background: theme.gradients.hero }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { to: 30, suffix: 's', label: 'Temps de check-in' },
              { to: 85, suffix: '%', label: 'Temps gagné' },
              { to: 100, suffix: '%', label: 'Conforme RGPD' },
              { to: 7, suffix: 'j', label: 'Essai gratuit' },
            ].map(({ to, suffix, label }) => (
              <motion.div key={label} whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 20 }} viewport={{ once: true }} transition={{ duration: 0.25 }}
                style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 52, fontWeight: 900, color: theme.colors.cream, lineHeight: 1 }}>
                  <AnimCounter to={to} suffix={suffix} />
                </div>
                <div style={{ fontSize: 14, color: 'rgba(248,231,201,.7)', marginTop: 8 }}>{label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section style={{ padding: '96px 24px', background: theme.gradients.hero, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 30% 50%, rgba(201,162,39,.2), transparent 60%)', pointerEvents: 'none' }} />
        <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 30 }} viewport={{ once: true }} transition={{ duration: 0.25 }}
          style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <h2 style={{ fontSize: 'clamp(30px, 5vw, 44px)', fontWeight: 900, color: theme.colors.cream, marginBottom: 16 }}>
            Prêt à moderniser votre réception ?
          </h2>
          <p style={{ fontSize: 18, color: 'rgba(248,231,201,.8)', marginBottom: 36, lineHeight: 1.6 }}>
            Rejoignez des hôteliers qui ont révolutionné leur check-in avec Check-in Express.
          </p>
          <motion.button onClick={toLogin}
            whileHover={{ scale: 1.05, boxShadow: theme.shadow.gold, transition: { duration: 0.12 } }} whileTap={{ scale: 0.96 }}
            style={{ background: theme.gradients.cta, color: theme.colors.primary, border: 'none', borderRadius: 14, padding: '18px 40px', fontSize: 17, fontWeight: 800, cursor: 'pointer', boxShadow: '0 8px 30px rgba(201,162,39,.35)', display: 'inline-block', marginBottom: 20 }}>
            Commencer l'essai gratuit
          </motion.button>
          <div style={{ color: 'rgba(248,231,201,.6)', fontSize: 13 }}>
            Sans carte bancaire · Annulation à tout moment
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer style={{ background: '#0A2E23', padding: '36px 24px', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 10 }}>
          <img src="/percepta-logo.png" alt="Percepta" style={{ height: 28, width: 'auto', objectFit: 'contain', filter: 'brightness(10)' }} />
          <span style={{ color: theme.colors.cream, fontWeight: 700, fontSize: 15 }}>Check-in Express</span>
        </div>
        <a href="mailto:contact@percepta.io" style={{ color: theme.colors.textMuted, textDecoration: 'none', fontSize: 13, display: 'block', marginBottom: 8 }}>
          contact@percepta.io
        </a>
        <div style={{ color: '#2D4A3E', fontSize: 12 }}>© 2026 Percepta — Check-in Express</div>
      </footer>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const GRAD     = 'linear-gradient(135deg, #4F46E5, #7C3AED)'
const GRAD_CTA = 'linear-gradient(135deg, #F97316, #FB923C)'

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

// ─── Animated counter ──────────────────────────────────────────────────────────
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

// ─── Phone mockup ──────────────────────────────────────────────────────────────
function PhoneMockup() {
  const { scrollYProgress } = useScroll()
  const yParallax = useTransform(scrollYProgress, [0, 0.4], [0, -40])

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', padding: '20px 80px 20px 20px' }}>
      {/* Halo */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, rgba(79,70,229,.28) 0%, rgba(6,182,212,.15) 50%, transparent 70%)', filter: 'blur(55px)', pointerEvents: 'none' }} />

      {/* Phone with parallax + slide-in */}
      <motion.div style={{ y: yParallax, position: 'relative', zIndex: 1 }}
        initial={{ x: 100, opacity: 0, rotateY: -15 }}
        animate={{ x: 0, opacity: 1, rotateY: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}>

        {/* Float wrapper */}
        <div style={{ animation: 'phoneFloat 6s ease-in-out infinite' }}>
          {/* Outer frame */}
          <div style={{
            width: 275, height: 575,
            background: 'linear-gradient(145deg, #1E293B, #0F172A)',
            borderRadius: 44, padding: 11,
            boxShadow: '0 50px 100px rgba(79,70,229,.28), 0 20px 40px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.08), inset 0 1px 0 rgba(255,255,255,.12)',
          }}>
            {/* Side buttons */}
            <div style={{ position: 'absolute', left: -3, top: 115, width: 3, height: 28, background: '#334155', borderRadius: '2px 0 0 2px' }} />
            <div style={{ position: 'absolute', left: -3, top: 155, width: 3, height: 48, background: '#334155', borderRadius: '2px 0 0 2px' }} />
            <div style={{ position: 'absolute', left: -3, top: 215, width: 3, height: 48, background: '#334155', borderRadius: '2px 0 0 2px' }} />
            <div style={{ position: 'absolute', right: -3, top: 165, width: 3, height: 58, background: '#334155', borderRadius: '0 2px 2px 0' }} />

            {/* Dynamic Island */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '5px 0 2px' }}>
              <div style={{ width: 98, height: 25, background: '#000', borderRadius: 18 }} />
            </div>

            {/* Screen */}
            <div style={{ height: 503, background: '#F8FAFC', borderRadius: 32, overflow: 'hidden' }}>
              <div className="phone-scroll" style={{ animation: 'scrollApp 14s ease-in-out infinite alternate', willChange: 'transform' }}>

                {/* ── Screen 1: Dashboard ── */}
                <div style={{ height: 503, background: '#EEF2FF', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ background: GRAD, padding: '9px 11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ color: '#fff', fontSize: 8, fontWeight: 800 }}>🏨 Hôtel Dakar</div>
                      <div style={{ color: 'rgba(255,255,255,.6)', fontSize: 5.5 }}>Bonsoir !</div>
                    </div>
                    <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9 }}>👤</div>
                  </div>
                  <div style={{ display: 'flex', gap: 5, padding: '7px 7px 0' }}>
                    {[['📅', '12', 'Auj.'], ['🛎', '5', 'Présents'], ['📊', '47', 'Mois']].map(([ic, v, l]) => (
                      <div key={l} style={{ flex: 1, background: '#fff', borderRadius: 7, padding: '5px 3px', textAlign: 'center', boxShadow: '0 1px 4px rgba(79,70,229,.08)' }}>
                        <div style={{ fontSize: 9 }}>{ic}</div>
                        <div style={{ fontSize: 10, fontWeight: 800, color: '#4F46E5' }}>{v}</div>
                        <div style={{ fontSize: 5, color: '#64748B' }}>{l}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: '7px 7px 0' }}>
                    <div style={{ background: GRAD_CTA, borderRadius: 8, padding: '6px 0', textAlign: 'center', color: '#fff', fontSize: 6.5, fontWeight: 700 }}>📸 SCANNER UN DOCUMENT</div>
                  </div>
                  <div style={{ padding: '6px 7px 0', flex: 1 }}>
                    <div style={{ fontSize: 6.5, fontWeight: 700, color: '#0F172A', marginBottom: 5 }}>Derniers clients</div>
                    {['DIALLO Ibrahim', 'SECK Fatou', 'NDIAYE Moussa'].map(n => (
                      <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 7px', background: '#fff', borderRadius: 7, marginBottom: 4, boxShadow: '0 1px 2px rgba(0,0,0,.05)' }}>
                        <div style={{ width: 16, height: 16, borderRadius: '50%', background: GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 7 }}>{n[0]}</div>
                        <div>
                          <div style={{ fontSize: 6, fontWeight: 600, color: '#0F172A' }}>{n}</div>
                          <div style={{ fontSize: 5, color: '#64748B' }}>Aujourd'hui</div>
                        </div>
                        <div style={{ marginLeft: 'auto', fontSize: 5, color: '#10B981', fontWeight: 600 }}>✓</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Screen 2: Scan ── */}
                <div style={{ height: 503, background: '#0F172A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <div style={{ color: 'rgba(255,255,255,.5)', fontSize: 7 }}>Placez le document dans le cadre</div>
                  <div style={{ position: 'relative', width: 185, height: 120, border: '2px solid #06B6D4', borderRadius: 10, overflow: 'hidden' }}>
                    {['tl', 'tr', 'bl', 'br'].map(p => (
                      <div key={p} style={{
                        position: 'absolute',
                        top: p.startsWith('t') ? 0 : 'auto', bottom: p.startsWith('b') ? 0 : 'auto',
                        left: p.endsWith('l') ? 0 : 'auto', right: p.endsWith('r') ? 0 : 'auto',
                        width: 11, height: 11,
                        borderTop: p.startsWith('t') ? '2.5px solid #06B6D4' : 'none',
                        borderBottom: p.startsWith('b') ? '2.5px solid #06B6D4' : 'none',
                        borderLeft: p.endsWith('l') ? '2.5px solid #06B6D4' : 'none',
                        borderRight: p.endsWith('r') ? '2.5px solid #06B6D4' : 'none',
                      }} />
                    ))}
                    <div style={{ position: 'absolute', left: 0, right: 0, height: 1.5, background: 'linear-gradient(90deg, transparent, #06B6D4, transparent)', boxShadow: '0 0 8px #06B6D4', animation: 'scanLine 2s ease-in-out infinite' }} />
                    <div style={{ position: 'absolute', inset: 8, background: 'rgba(79,70,229,.1)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ color: 'rgba(255,255,255,.25)', fontSize: 20 }}>📄</span>
                    </div>
                  </div>
                  <div style={{ color: '#06B6D4', fontSize: 7 }}>Détection automatique...</div>
                  <div style={{ color: 'rgba(255,255,255,.35)', fontSize: 6 }}>IA · OCR · Temps réel</div>
                </div>

                {/* ── Screen 3: Confirm ── */}
                <div style={{ height: 503, background: '#fff', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ background: GRAD, padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ color: '#fff', fontSize: 7 }}>←</span>
                    <span style={{ color: '#fff', fontSize: 7, fontWeight: 700 }}>Vérification</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '7px 0 5px' }}>
                    <div style={{ background: 'rgba(16,185,129,.1)', border: '1px solid #10B981', borderRadius: 16, padding: '3px 9px', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 8 }}>✅</span>
                      <span style={{ color: '#10B981', fontSize: 6, fontWeight: 700 }}>Document lu avec succès</span>
                    </div>
                  </div>
                  {[['Nom', 'DIALLO'], ['Prénom', 'Ibrahim'], ['N° doc', 'SN123456'], ['Naissance', '12/05/1985'], ['Nationalité', 'SEN'], ['Expiration', '2030-06']].map(([l, val]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3.5px 10px', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ color: '#64748B', fontSize: 6.5 }}>{l}</span>
                      <span style={{ color: '#0F172A', fontSize: 6.5, fontWeight: 600 }}>{val}</span>
                    </div>
                  ))}
                  <div style={{ padding: '8px 10px', marginTop: 'auto' }}>
                    <div style={{ background: GRAD, borderRadius: 7, padding: '6px 0', textAlign: 'center', color: '#fff', fontSize: 6.5, fontWeight: 700 }}>✓ Confirmer & Générer PDF</div>
                  </div>
                </div>

                {/* ── Screen 4: PDF ── */}
                <div style={{ height: 503, background: '#F8FAFC', display: 'flex', flexDirection: 'column', padding: 11 }}>
                  <div style={{ flex: 1, background: '#fff', borderRadius: 8, boxShadow: '0 2px 12px rgba(0,0,0,.08)', overflow: 'hidden' }}>
                    <div style={{ background: '#1E293B', padding: '7px 9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#fff', fontSize: 6, fontWeight: 700 }}>FICHE DE POLICE #2847</span>
                      <span style={{ color: '#10B981', fontSize: 6 }}>✓ Conforme</span>
                    </div>
                    <div style={{ padding: 9 }}>
                      <div style={{ textAlign: 'center', marginBottom: 7 }}>
                        <div style={{ fontSize: 7, fontWeight: 700, color: '#0F172A' }}>FICHE D'HÉBERGEMENT</div>
                        <div style={{ fontSize: 5.5, color: '#64748B' }}>Hôtel Dakar · Sénégal</div>
                      </div>
                      {[...Array(9)].map((_, i) => (
                        <div key={i} style={{ height: 3.5, background: i % 3 === 0 ? '#E2E8F0' : '#F1F5F9', borderRadius: 2, marginBottom: 4.5, width: i % 2 === 0 ? '100%' : '65%' }} />
                      ))}
                      <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center' }}>
                        <div style={{ background: GRAD, borderRadius: 6, padding: '5px 10px', color: '#fff', fontSize: 5.5, fontWeight: 700 }}>🖨️ Imprimer / Télécharger</div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Floating badges ── */}
      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1 }}
        style={{ position: 'absolute', top: 40, right: 0, background: '#fff', borderRadius: 12, padding: '8px 12px', boxShadow: '0 8px 30px rgba(0,0,0,.12)', display: 'flex', alignItems: 'center', gap: 6, animation: 'floatA 4s ease-in-out infinite', zIndex: 5, whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 14 }}>✅</span>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#0F172A' }}>Check-in réussi !</div>
          <div style={{ fontSize: 8, color: '#10B981' }}>DIALLO Ibrahim</div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.3 }}
        style={{ position: 'absolute', bottom: 130, left: 0, background: GRAD, borderRadius: 10, padding: '8px 14px', boxShadow: '0 8px 24px rgba(79,70,229,.35)', animation: 'floatB 5s ease-in-out infinite', zIndex: 5, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#fff' }}>⚡ 30 secondes</div>
        <div style={{ fontSize: 7, color: 'rgba(255,255,255,.7)' }}>par check-in</div>
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.6 }}
        style={{ position: 'absolute', bottom: 210, right: -5, background: 'rgba(16,185,129,.1)', border: '1px solid rgba(16,185,129,.3)', borderRadius: 20, padding: '6px 12px', animation: 'floatC 7s ease-in-out infinite', zIndex: 5, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#10B981' }}>🔒 RGPD Conforme</div>
      </motion.div>
    </div>
  )
}

// ─── How it works card ──────────────────────────────────────────────────────────
function HowCard({ icon, title, desc, delay, index }: { icon: string; title: string; desc: string; delay: number; index: number }) {
  return (
    <motion.div
      whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 40 }} viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -8 }}
      style={{ background: '#fff', borderRadius: 20, padding: '32px 28px', textAlign: 'center', border: '1px solid #E2E8F0', boxShadow: '0 2px 12px rgba(79,70,229,.05)', cursor: 'default' }}>
      <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
        <div style={{ width: 68, height: 68, borderRadius: '50%', background: GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, boxShadow: '0 8px 24px rgba(79,70,229,.25)' }}>{icon}</div>
        <div style={{ position: 'absolute', top: -8, right: -8, width: 22, height: 22, background: GRAD_CTA, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 10, fontWeight: 800 }}>{index + 1}</div>
      </div>
      <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0F172A', marginBottom: 10 }}>{title}</h3>
      <p style={{ fontSize: 15, color: '#64748B', lineHeight: 1.65, margin: 0 }}>{desc}</p>
    </motion.div>
  )
}

// ─── Main export ────────────────────────────────────────────────────────────────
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
    <div style={{ minHeight: '100vh', background: '#F8FAFC', fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif', color: '#0F172A' }}>
      <style>{CSS}</style>

      {/* ════ Navbar ════════════════════════════════════════════════════════════ */}
      <motion.nav initial={{ y: -80 }} animate={{ y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000, background: 'rgba(255,255,255,.88)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(79,70,229,.1)', boxShadow: '0 1px 20px rgba(0,0,0,.05)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/percepta-logo.png" alt="Percepta" style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
            <span style={{ fontWeight: 800, fontSize: 17, color: '#4F46E5' }}>Check-in Express</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={toLogin}
              style={{ background: 'none', border: '1.5px solid rgba(79,70,229,.3)', color: '#4F46E5', borderRadius: 10, padding: '8px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              Se connecter
            </motion.button>
            <motion.button whileHover={{ scale: 1.04, boxShadow: '0 8px 25px rgba(249,115,22,.45)' }} whileTap={{ scale: 0.96 }} onClick={toLogin}
              style={{ background: GRAD_CTA, border: 'none', color: '#fff', borderRadius: 10, padding: '9px 22px', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 15px rgba(249,115,22,.3)' }}>
              Essai gratuit
            </motion.button>
          </div>
        </div>
      </motion.nav>

      {/* ════ Hero ══════════════════════════════════════════════════════════════ */}
      <section style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', paddingTop: 68 }}>
        {/* Mesh background */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #EEF2FF, #E0F2FE)', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '60%', height: '60%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,70,229,.18), transparent 70%)', animation: 'meshA 15s ease-in-out infinite', zIndex: 0 }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-5%', width: '55%', height: '65%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,.15), transparent 70%)', animation: 'meshB 18s ease-in-out infinite', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: '30%', right: '20%', width: '40%', height: '40%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,.12), transparent 70%)', animation: 'meshC 12s ease-in-out infinite', zIndex: 0 }} />

        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '60px 24px', position: 'relative', zIndex: 1, width: '100%' }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

            {/* Left */}
            <div>
              {/* Animated badge */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(79,70,229,.1)', border: '1px solid rgba(79,70,229,.25)', borderRadius: 24, padding: '6px 14px 6px 8px', marginBottom: 24, animation: 'pulseBadge 3s ease-in-out infinite' }}>
                <span style={{ background: GRAD, borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>⚡</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#4F46E5' }}>Nouveau — OCR par Intelligence Artificielle</span>
              </motion.div>

              {/* H1 with word cascade */}
              <h1 style={{ fontSize: 'clamp(36px, 5vw, 54px)', fontWeight: 900, lineHeight: 1.1, marginBottom: 20, color: '#0F172A' }}>
                {['Le', 'check-in', 'hôtelier', 'en'].map((word, i) => (
                  <motion.span key={word} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.5 }}
                    style={{ display: 'inline-block', marginRight: '.28em' }}>
                    {word}
                  </motion.span>
                ))}
                <br />
                <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.46, duration: 0.5 }}
                  style={{ display: 'inline-block', backgroundImage: GRAD, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  30 secondes
                </motion.span>
                {' '}
                <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.54, duration: 0.5 }} style={{ display: 'inline-block' }}>
                  chrono
                </motion.span>
              </h1>

              {/* Subtitle */}
              <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.5 }}
                style={{ fontSize: 18, color: '#64748B', lineHeight: 1.7, marginBottom: 32, maxWidth: 480 }}>
                Scannez, validez, imprimez. Vos fiches de police générées automatiquement par intelligence artificielle.
              </motion.p>

              {/* CTA buttons */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.52, duration: 0.5 }}
                style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 32 }}>
                <motion.button onClick={toLogin}
                  whileHover={{ scale: 1.05, boxShadow: '0 15px 40px rgba(249,115,22,.45)' }} whileTap={{ scale: 0.96 }}
                  style={{ background: GRAD_CTA, color: '#fff', border: 'none', borderRadius: 14, padding: '15px 30px', fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 6px 20px rgba(249,115,22,.3)' }}>
                  Démarrer gratuitement →
                </motion.button>
                <motion.button onClick={toLogin}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  style={{ background: 'rgba(255,255,255,.9)', color: '#4F46E5', border: '2px solid rgba(79,70,229,.3)', borderRadius: 14, padding: '15px 26px', fontSize: 16, fontWeight: 600, cursor: 'pointer', backdropFilter: 'blur(10px)' }}>
                  ▶ Voir la démo
                </motion.button>
              </motion.div>

              {/* Trust badges */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.5 }}
                style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {['🔒 RGPD', '⚡ 30s/client', '🇸🇳 Made in Senegal'].map(b => (
                  <div key={b} style={{ background: 'rgba(255,255,255,.8)', borderRadius: 20, padding: '6px 14px', fontSize: 13, fontWeight: 600, color: '#64748B', border: '1px solid rgba(79,70,229,.12)', backdropFilter: 'blur(8px)' }}>{b}</div>
                ))}
              </motion.div>
            </div>

            {/* Right: phone */}
            <div className="flex justify-center lg:justify-end mt-12 lg:mt-0">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </section>

      {/* ════ How it works ══════════════════════════════════════════════════════ */}
      <section style={{ padding: '96px 24px', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 30 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ display: 'inline-block', background: 'rgba(79,70,229,.08)', color: '#4F46E5', borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
              Comment ça marche
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 900, color: '#0F172A', margin: 0 }}>3 étapes, 30 secondes</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '📸', title: 'Scannez', desc: 'Posez la pièce d\'identité devant la caméra. Notre IA analyse le document en temps réel.' },
              { icon: '✍️', title: 'Validez', desc: 'Vérifiez les données extraites automatiquement. Signature électronique intégrée.' },
              { icon: '🖨️', title: 'Imprimez', desc: 'Votre fiche de police conforme est générée en PDF et prête à être envoyée.' },
            ].map(({ icon, title, desc }, i) => (
              <HowCard key={title} icon={icon} title={title} desc={desc} delay={i * 0.15} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ════ Stats ═════════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 24px', background: GRAD }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { to: 30, suffix: 's', label: 'Temps de check-in' },
              { to: 85, suffix: '%', label: 'Temps gagné' },
              { to: 100, suffix: '%', label: 'Conforme RGPD' },
              { to: 7, suffix: 'j', label: 'Essai gratuit' },
            ].map(({ to, suffix, label }) => (
              <motion.div key={label} whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 20 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
                style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 52, fontWeight: 900, color: '#fff', lineHeight: 1 }}>
                  <AnimCounter to={to} suffix={suffix} />
                </div>
                <div style={{ fontSize: 14, color: 'rgba(255,255,255,.7)', marginTop: 8 }}>{label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════ Pricing ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '96px 24px', background: 'linear-gradient(135deg, #EEF2FF, #E0F2FE)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 30 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ display: 'inline-block', background: 'rgba(79,70,229,.08)', color: '#4F46E5', borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Tarifs transparents</div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 900, color: '#0F172A', margin: '0 0 12px' }}>Choisissez votre formule</h2>
            <p style={{ fontSize: 16, color: '#64748B', margin: 0 }}>Sans engagement — Annulation à tout moment</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            {/* Starter */}
            <motion.div whileInView={{ opacity: 1, x: 0 }} initial={{ opacity: 0, x: -40 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
              style={{ background: '#fff', borderRadius: 20, padding: '36px', border: '2px solid #E2E8F0', boxShadow: '0 4px 20px rgba(79,70,229,.07)' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#64748B', marginBottom: 8 }}>Starter</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
                <span style={{ fontSize: 44, fontWeight: 900, color: '#4F46E5' }}>49,99€</span>
                <span style={{ fontSize: 14, color: '#64748B' }}>/mois</span>
              </div>
              <p style={{ fontSize: 14, color: '#64748B', marginBottom: 24 }}>Idéal pour les petits hôtels</p>
              {['500 scans inclus/mois', 'Fiches de police PDF', 'Signature électronique', 'Historique clients', 'Support email'].map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span style={{ color: '#10B981', fontWeight: 700 }}>✓</span>
                  <span style={{ fontSize: 14, color: '#0F172A' }}>{f}</span>
                </div>
              ))}
              <motion.button onClick={toLogin} whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(79,70,229,.25)' }} whileTap={{ scale: 0.97 }}
                style={{ width: '100%', background: GRAD, color: '#fff', border: 'none', borderRadius: 12, padding: '14px', fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 20, boxShadow: '0 4px 15px rgba(79,70,229,.2)' }}>
                Choisir Starter
              </motion.button>
              <div style={{ textAlign: 'center', marginTop: 10, fontSize: 12, color: '#94A3B8' }}>0,25€/scan au-delà de 500</div>
            </motion.div>

            {/* Business — animated gradient border */}
            <motion.div whileInView={{ opacity: 1, x: 0 }} initial={{ opacity: 0, x: 40 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }}>
              <div style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED,#06B6D4,#4F46E5)', backgroundSize: '300% 300%', animation: 'gradBorder 4s ease infinite', borderRadius: 22, padding: 2 }}>
                <div style={{ background: 'linear-gradient(145deg, #0F172A, #1E293B)', borderRadius: 20, padding: '36px', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: '#FBBF24', color: '#0F172A', borderRadius: 20, padding: '5px 18px', fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' }}>
                    ⭐ Plus populaire
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.6)', marginTop: 8, marginBottom: 8 }}>Business</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
                    <span style={{ fontSize: 44, fontWeight: 900, color: '#fff' }}>89,99€</span>
                    <span style={{ fontSize: 14, color: 'rgba(255,255,255,.6)' }}>/mois</span>
                  </div>
                  <p style={{ fontSize: 14, color: 'rgba(255,255,255,.6)', marginBottom: 24 }}>Pour les hôtels actifs</p>
                  {['Scans illimités', 'Fiches de police PDF', 'Signature électronique', 'Historique clients', 'Support prioritaire 24/7', 'Dashboard analytiques'].map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                      <span style={{ color: '#FBBF24', fontWeight: 700 }}>✓</span>
                      <span style={{ fontSize: 14, color: 'rgba(255,255,255,.85)' }}>{f}</span>
                    </div>
                  ))}
                  <motion.button onClick={toLogin} whileHover={{ scale: 1.03, boxShadow: '0 8px 30px rgba(249,115,22,.5)' }} whileTap={{ scale: 0.97 }}
                    style={{ width: '100%', background: GRAD_CTA, color: '#fff', border: 'none', borderRadius: 12, padding: '14px', fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 20, boxShadow: '0 4px 15px rgba(249,115,22,.3)' }}>
                    Choisir Business
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ════ Final CTA ═════════════════════════════════════════════════════════ */}
      <section style={{ padding: '96px 24px', background: GRAD, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 30% 50%, rgba(6,182,212,.2), transparent 60%)', pointerEvents: 'none' }} />
        <motion.div whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 30 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
          style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <h2 style={{ fontSize: 'clamp(30px, 5vw, 44px)', fontWeight: 900, color: '#fff', marginBottom: 16 }}>
            Prêt à moderniser votre réception ?
          </h2>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,.8)', marginBottom: 36, lineHeight: 1.6 }}>
            Rejoignez des hôteliers qui ont révolutionné leur check-in avec Check-in Express.
          </p>
          <motion.button onClick={toLogin}
            whileHover={{ scale: 1.05, boxShadow: '0 20px 50px rgba(0,0,0,.3)' }} whileTap={{ scale: 0.96 }}
            style={{ background: '#fff', color: '#4F46E5', border: 'none', borderRadius: 14, padding: '18px 40px', fontSize: 17, fontWeight: 800, cursor: 'pointer', boxShadow: '0 8px 30px rgba(0,0,0,.15)', display: 'inline-block', marginBottom: 20 }}>
            Commencer l'essai gratuit
          </motion.button>
          <div style={{ color: 'rgba(255,255,255,.6)', fontSize: 13 }}>
            Sans carte bancaire · Annulation à tout moment
          </div>
        </motion.div>
      </section>

      {/* ════ Footer ════════════════════════════════════════════════════════════ */}
      <footer style={{ background: '#0F172A', padding: '36px 24px', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 10 }}>
          <img src="/percepta-logo.png" alt="Percepta" style={{ height: 28, width: 'auto', objectFit: 'contain', filter: 'brightness(10)' }} />
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Check-in Express</span>
        </div>
        <a href="mailto:contact@percepta.io" style={{ color: '#64748B', textDecoration: 'none', fontSize: 13, display: 'block', marginBottom: 8 }}>
          contact@percepta.io
        </a>
        <div style={{ color: '#334155', fontSize: 12 }}>© 2026 Percepta — Check-in Express</div>
      </footer>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import LogoutConfirmModal from '../components/LogoutConfirmModal'
import { motion } from 'framer-motion'
import { theme } from '../theme'

type Profile = {
  id: string
  hotel_name: string | null
  email: string | null
  country: string | null
  status: string
  trial_start: string
  trial_end: string
  total_scans: number
  created_at: string
}

type UserStats = {
  total: number
  trial: number
  active: number
  expired: number
}

export default function Admin() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [stats, setStats] = useState<UserStats>({ total: 0, trial: 0, active: 0, expired: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const checkAdminAccess = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || !user.user_metadata?.is_admin) {
        setError('Accès refusé ❌')
        return
      }
      loadProfiles()
    }
    checkAdminAccess()
  }, [])

  const loadProfiles = async () => {
    try {
      setLoading(true)
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setProfiles(profiles || [])
      calculateStats(profiles || [])
    } catch (err) {
      setError('Erreur lors du chargement des profils')
      console.error('Error loading profiles:', err)
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (profilesList: Profile[]) => {
    const now = new Date()
    const total = profilesList?.length || 0
    const enEssai = profilesList?.filter(p => p.status === 'trial' && new Date(p.trial_end) > now).length || 0
    const actifs = profilesList?.filter(p => p.status === 'active').length || 0
    const expires = profilesList?.filter(p =>
      p.status === 'expired' || (p.status === 'trial' && new Date(p.trial_end) < now)
    ).length || 0
    setStats({ total, trial: enEssai, active: actifs, expired: expires })
  }

  const getStatus = (profile: Profile) => {
    const trialEnd = new Date(profile.trial_end)
    const now = new Date()
    if (profile.status === 'suspended') return 'Suspendu'
    if (profile.status === 'active') return 'Actif'
    if (profile.status === 'expired') return 'Expiré'
    if (profile.status === 'trial') return trialEnd > now ? 'Essai' : 'Expiré'
    return 'Inconnu'
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Essai':    return `background: ${theme.colors.cream}; color: ${theme.colors.primary};`
      case 'Actif':    return 'background: rgba(16,133,95,0.14); color: #10855F;'
      case 'Expiré':   return 'background: rgba(180,83,9,0.12); color: #B45309;'
      case 'Suspendu': return 'background: #F1F5F4; color: #6B7C74;'
      default:         return 'background: #F1F5F4; color: #6B7C74;'
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Essai':    return 'bg-[#F8E7C9] text-[#064E3B]'
      case 'Actif':    return 'bg-[#d1fae5] text-[#10855F]'
      case 'Expiré':   return 'bg-[#fee2e2] text-[#991b1b]'
      case 'Suspendu': return 'bg-[#F1F5F4] text-[#6B7C74]'
      default:         return 'bg-[#F1F5F4] text-[#6B7C74]'
    }
  }

  const getExpiringTrials = () => {
    const now = new Date()
    const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
    return profiles.filter(profile => {
      if (profile.status !== 'trial') return false
      const trialDate = new Date(profile.trial_end)
      return trialDate >= now && trialDate <= twoDaysFromNow
    })
  }

  const [showLogout, setShowLogout] = useState(false)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  const handleExtendTrial = async (profileId: string) => {
    try {
      const profile = profiles.find(p => p.id === profileId)
      if (!profile) return
      const currentEnd = new Date(profile.trial_end)
      const newEnd = new Date(currentEnd.getTime() + 7 * 24 * 60 * 60 * 1000)
      const { error } = await supabase
        .from('profiles')
        .update({ trial_end: newEnd.toISOString() })
        .eq('id', profileId)
      if (error) throw error
      loadProfiles()
    } catch (err) {
      console.error('Error extending trial:', err)
    }
  }

  const handleSuspendUser = async (profileId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: 'suspended' })
        .eq('id', profileId)
      if (error) throw error
      loadProfiles()
    } catch (err) {
      console.error('Error suspending user:', err)
    }
  }

  const handleReactivateUser = async (profileId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: 'trial' })
        .eq('id', profileId)
      if (error) throw error
      loadProfiles()
    } catch (err) {
      console.error('Error reactivating user:', err)
    }
  }

  if (error === 'Accès refusé') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Accès refusé</h1>
          <p className="text-gray-600">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: theme.gradients.cream }}>
        <div className="text-center">
          <div className="inline-block h-8 w-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: theme.colors.primary, borderTopColor: 'transparent' }} />
          <p className="mt-4" style={{ color: theme.colors.textMuted }}>Chargement...</p>
        </div>
      </div>
    )
  }

  const expiringTrials = getExpiringTrials()

  return (
    <div style={{ minHeight: '100vh', background: theme.colors.creamLight }}>
      {showLogout && (
        <LogoutConfirmModal onConfirm={() => void handleLogout()} onCancel={() => setShowLogout(false)} />
      )}

      {/* Header */}
      <header style={{ background: theme.gradients.hero, boxShadow: theme.shadow.md }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '16px 24px' }} className="sm:px-6">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: '8px', padding: '4px 8px', display: 'flex', alignItems: 'center' }}>
                  <img src="/percepta-logo.png" alt="Check-in Express by Percepta" className="h-24 w-auto object-contain" />
                </div>
                <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: theme.colors.cream, margin: 0 }}>
                  Admin — Check-in Express
                </h1>
              </div>
              <p style={{ color: 'rgba(248,231,201,.7)', fontSize: '14px', margin: 0 }}>
                Gestion des utilisateurs et KPIs
              </p>
            </div>
            <button
              onClick={() => setShowLogout(true)}
              style={{ padding: '8px 16px', borderRadius: '8px', background: 'transparent', color: theme.colors.cream, border: '1px solid rgba(248,231,201,.4)', cursor: 'pointer' }}
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main style={{ padding: '24px' }}>
        {/* Alert Banner */}
        {expiringTrials.length > 0 && (
          <div style={{ marginBottom: '24px', background: 'rgba(254,226,226,0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: '12px', padding: '12px 16px' }}>
            <p style={{ color: '#991b1b', fontWeight: '500', margin: 0 }}>
              ⚠️ {expiringTrials.length} compte(s) expirent dans moins de 2 jours
            </p>
          </div>
        )}

        {/* KPI Cards */}
        <motion.div
          style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '32px' }}
          className="lg:grid-cols-4 lg:gap-24"
          variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          initial="hidden"
          animate="show"
        >
          {[
            { value: stats.total,   label: 'Total inscrits'   },
            { value: stats.trial,   label: 'En essai (live)'  },
            { value: stats.active,  label: 'Actifs (payants)' },
            { value: stats.expired, label: 'Expirés'          },
          ].map(({ value, label }) => (
            <motion.div
              key={label}
              style={{
                background: theme.colors.surface,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.radius.lg,
                boxShadow: theme.shadow.sm,
                padding: '24px',
                textAlign: 'center',
              }}
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.18, ease: 'easeOut' } } }}
            >
              <div style={{ color: theme.colors.primary, fontWeight: '800', fontSize: '36px', marginBottom: '8px' }}>{value}</div>
              <div style={{ color: theme.colors.textMuted, fontSize: '14px' }}>{label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Users Table */}
        <div style={{ background: theme.colors.surface, border: `1px solid ${theme.colors.border}`, borderRadius: theme.radius.lg, overflow: 'hidden' }}>
          <div className="px-4 sm:px-6 py-3 sm:py-4" style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
            <h2 className="text-base sm:text-lg font-bold" style={{ color: theme.colors.primary }}>Utilisateurs</h2>
          </div>

          {/* Mobile: Cards View */}
          <div className="sm:hidden" style={{ borderTop: `1px solid ${theme.colors.border}` }}>
            {profiles.map((profile) => {
              const status = getStatus(profile)
              return (
                <div key={profile.id} className="p-4 space-y-3" style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm truncate" style={{ color: theme.colors.textDark }}>
                        {profile.hotel_name || 'Non spécifié'}
                      </div>
                      <div className="text-xs truncate" style={{ color: theme.colors.textMuted }}>
                        {profile.email || '-'}
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full flex-shrink-0 ${getStatusClass(status)}`}>
                      {status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span style={{ color: theme.colors.textMuted }}>Pays:</span>
                      <span className="ml-1" style={{ color: theme.colors.textDark }}>{profile.country || '-'}</span>
                    </div>
                    <div>
                      <span style={{ color: theme.colors.textMuted }}>Inscription:</span>
                      <span className="ml-1" style={{ color: theme.colors.textDark }}>
                        {new Date(profile.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: theme.colors.textMuted }}>Fin essai:</span>
                      <span className="ml-1" style={{ color: theme.colors.textDark }}>
                        {profile.trial_end ? new Date(profile.trial_end).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: theme.colors.textMuted }}>Scans:</span>
                      <span className="ml-1" style={{ color: theme.colors.textDark }}>{profile.total_scans || 0}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button className="hover:underline text-xs" style={{ color: theme.colors.primary }}>👁</button>
                    {status === 'Essai' && (
                      <button onClick={() => handleExtendTrial(profile.id)} className="hover:underline text-xs" style={{ color: theme.colors.primary }}>
                        ⏱ +7j
                      </button>
                    )}
                    {(status === 'Actif' || status === 'Essai') && (
                      <button onClick={() => handleSuspendUser(profile.id)} className="hover:underline text-xs" style={{ color: theme.colors.primary }}>
                        🚫
                      </button>
                    )}
                    {(status === 'Suspendu' || status === 'Expiré') && (
                      <button onClick={() => handleReactivateUser(profile.id)} className="hover:underline text-xs" style={{ color: theme.colors.primary }}>
                        ✅
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full">
              <thead style={{ background: theme.colors.cream }}>
                <tr>
                  {['Hôtel', 'Email', 'Pays', 'Inscription', 'Fin essai', 'Statut', 'Scans', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: theme.colors.textMuted, borderBottom: `1px solid ${theme.colors.border}` }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <motion.tbody
                className="bg-white"
                variants={{ show: { transition: { staggerChildren: 0.03 } } }}
                initial="hidden"
                animate="show"
              >
                {profiles.map((profile) => {
                  const status = getStatus(profile)
                  return (
                    <motion.tr
                      key={profile.id}
                      style={{ borderBottom: `1px solid ${theme.colors.border}` }}
                      className="hover:bg-[#FDF6EA]"
                      variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.18 } } }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: theme.colors.textDark }}>{profile.hotel_name || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: theme.colors.textDark }}>{profile.email || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: theme.colors.textDark }}>{profile.country || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: theme.colors.textDark }}>
                        {new Date(profile.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: theme.colors.textDark }}>
                        {profile.trial_end ? new Date(profile.trial_end).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusClass(status)}`}>{status}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: theme.colors.textDark }}>{profile.total_scans || 0}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button className="hover:underline text-xs" style={{ color: theme.colors.primary }}>👁 Voir</button>
                        {status === 'Essai' && (
                          <button onClick={() => handleExtendTrial(profile.id)} className="hover:underline text-xs" style={{ color: theme.colors.primary }}>
                            ⏱ +7j
                          </button>
                        )}
                        {(status === 'Actif' || status === 'Essai') && (
                          <button onClick={() => handleSuspendUser(profile.id)} className="hover:underline text-xs" style={{ color: theme.colors.primary }}>
                            🚫 Suspendre
                          </button>
                        )}
                        {(status === 'Suspendu' || status === 'Expiré') && (
                          <button onClick={() => handleReactivateUser(profile.id)} className="hover:underline text-xs" style={{ color: theme.colors.primary }}>
                            ✅ Réactiver
                          </button>
                        )}
                      </td>
                    </motion.tr>
                  )
                })}
              </motion.tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}

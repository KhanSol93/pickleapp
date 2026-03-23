'use client'
import { useState, useEffect } from 'react'
import { createClient } from '../../lib/supabase'
import { useRouter } from 'next/navigation'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getTheme, styles } from '../../lib/theme'

export default function Dashboard() {
  const router = useRouter()
  const [darkMode, setDarkMode] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeSession, setActiveSession] = useState(null)
  const [upcomingSessions, setUpcomingSessions] = useState([])
  const [playerPool, setPlayerPool] = useState(null)
  const [groupName, setGroupName] = useState('')

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setDarkMode(mq.matches)
    const handler = e => setDarkMode(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { router.push('/'); return }
        setUser(user)

        const { data: activeSessions } = await supabase
          .from('sessions')
          .select('id, title, num_courts, status, scheduled_at')
          .eq('organizer_id', user.id)
          .eq('status', 'active')
          .limit(1)
        if (activeSessions && activeSessions.length > 0) {
          setActiveSession(activeSessions[0])
        }

        const { data: upcoming } = await supabase
          .from('sessions')
          .select('id, title, num_courts, status, scheduled_at, is_dupr_rated')
          .eq('organizer_id', user.id)
          .in('status', ['draft', 'open'])
          .order('scheduled_at', { ascending: true })
          .limit(5)
        if (upcoming) setUpcomingSessions(upcoming)

        const { data: groups } = await supabase
          .from('groups')
          .select('id, name')
          .eq('organizer_id', user.id)
          .eq('status', 'active')
          .limit(1)

        if (groups && groups.length > 0) {
          const group = groups[0]
          setGroupName(group.name)
          const { data: gPlayers } = await supabase
            .from('group_players')
            .select('id, player_id, active_session_id')
            .eq('group_id', group.id)
            .eq('status', 'active')
          setPlayerPool(gPlayers || [])
        } else {
          setPlayerPool(null)
        }

      } catch (err) {
        console.error('LOAD ERROR:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  if (darkMode === null) return null
  if (loading) return <LoadingSpinner darkMode={darkMode} />

  const t = getTheme(darkMode)
  const d = darkMode

  const firstName = user?.email?.split('@')[0] || 'Organizer'

  function formatDate(dateStr) {
    if (!dateStr) return 'TBD'
    const dt = new Date(dateStr)
    const now = new Date()
    const diff = dt - now
    const dayMs = 1000 * 60 * 60 * 24
    if (diff < dayMs && diff > 0) return `Today, ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    if (diff < dayMs * 2 && diff > 0) return `Tomorrow, ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    return `${dt.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}, ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  }

  function getPlayerCount(session) {
    if (!session?.session_players) return 0
    if (Array.isArray(session.session_players)) return session.session_players.length
    return session.session_players?.count || 0
  }

  const hasActive = !!activeSession
  const hasUpcoming = upcomingSessions.length > 0
  const hasPool = playerPool !== null

  return (
    <main style={styles.page(t)}>
      <nav style={styles.nav(t)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={styles.logoBox(t)}>LV</div>
          <span style={{ fontWeight: 800, fontSize: 13, color: t.text, letterSpacing: '0.06em' }}>LVFPB</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: t.textMuted, fontSize: 11 }}>Hey, {firstName}</span>
          <div style={{ width: 30, height: 30, background: t.avatarBg, border: `1px solid ${t.avatarBorder}`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: t.avatarText }}>
            {firstName[0].toUpperCase()}
          </div>
          <button onClick={() => setDarkMode(!d)} style={styles.toggleBtn(t)}>
            {d ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>

      <div style={styles.body()}>

        {hasActive && (
          <section style={{ marginBottom: 28 }}>
            <div style={styles.sectionLabel(t)}>ACTIVE NOW</div>
            <div style={{ background: t.activeBg, border: `1px solid ${t.activeBorder}`, borderRadius: 14, padding: 18 }}>
              <div style={{ display: 'inline-block', background: t.accent, color: '#111', fontSize: 10, fontWeight: 800, padding: '3px 10px', borderRadius: 20, letterSpacing: '0.08em', marginBottom: 10 }}>● LIVE</div>
              <div style={{ color: t.text, fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{activeSession.title}</div>
              <div style={{ color: t.activeSubtitle, fontSize: 12, fontWeight: 500, marginBottom: 14 }}>
                {groupName && `${groupName} · `}{activeSession.num_courts} courts
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 14 }}>
                {[
                  { num: activeSession.num_courts || '—', lbl: 'courts' },
                  { num: '—', lbl: 'players' },
                  { num: '—', lbl: 'round' },
                ].map((s, i) => (
                  <div key={i} style={{ background: t.statBg, borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                    <div style={{ color: t.statNum, fontSize: 16, fontWeight: 800, lineHeight: 1 }}>{s.num}</div>
                    <div style={{ color: t.statLbl, fontSize: 10, marginTop: 2 }}>{s.lbl}</div>
                  </div>
                ))}
              </div>
              <button onClick={() => router.push(`/session/${activeSession.id}`)} style={styles.ctaBtn(t)}>
                Jump into session →
              </button>
            </div>
          </section>
        )}

        {hasUpcoming && (
          <section style={{ marginBottom: 28 }}>
            <div style={styles.sectionLabel(t)}>UPCOMING</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {upcomingSessions.map(session => (
                <div key={session.id} style={{ background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: 12, padding: '13px 15px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: t.text, fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{session.title}</div>
                    <div style={{ color: t.cardMeta, fontSize: 11, marginBottom: 6 }}>{formatDate(session.scheduled_at)}</div>
                    <span style={session.is_dupr_rated ? styles.duprBadge(t) : styles.plainBadge(t)}>
                      {session.is_dupr_rated ? 'DUPR Rated' : 'Not Rated'}
                    </span>
                  </div>
                  <button onClick={() => router.push(`/session/${session.id}/start`)} style={{ background: t.accent, border: 'none', borderRadius: 7, padding: '8px 16px', fontWeight: 800, fontSize: 11, color: '#111', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    Start →
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {hasPool && (
          <section style={{ marginBottom: 28 }}>
            <div style={styles.sectionLabel(t)}>
              {groupName ? `${groupName.toUpperCase()} — PLAYER POOL` : 'PLAYER POOL'}
            </div>
            <div style={{ background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: playerPool.length > 0 ? 10 : 0 }}>
                <span style={{ color: t.text, fontSize: 13, fontWeight: 700 }}>
                  {playerPool.length} {playerPool.length === 1 ? 'player' : 'players'}
                </span>
                <button onClick={() => router.push('/players')} style={{ background: 'none', border: 'none', color: t.accentText, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                  {playerPool.length === 0 ? '+ Add players →' : 'Manage →'}
                </button>
              </div>
              {playerPool.length === 0 && (
                <p style={{ color: t.textFaint, fontSize: 12, margin: '8px 0 0' }}>
                  No players yet — add players to get started.
                </p>
              )}
              {playerPool.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {playerPool.slice(0, 8).map((gp, i) => (
                    <div key={i} style={{ background: t.pillBg, borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: t.pillDotFaint, flexShrink: 0 }}/>
                      <span style={{ color: t.pillFaintText, fontSize: 11 }}>{gp.player_id?.slice(0, 6)}</span>
                    </div>
                  ))}
                  {playerPool.length > 8 && (
                    <div style={{ background: t.pillBg, borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center' }}>
                      <span style={{ color: t.textFaint, fontSize: 11 }}>+{playerPool.length - 8} more</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {!hasActive && !hasUpcoming && !hasPool && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>🏓</div>
            <div style={{ color: t.text, fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Welcome to LVFPB</div>
            <div style={{ color: t.textMuted, fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>
              Start by creating a group and adding your players.
            </div>
            <button onClick={() => router.push('/groups/new')} style={{ ...styles.ctaBtn(t), width: 'auto', padding: '12px 28px' }}>
              Create your first group →
            </button>
          </div>
        )}

        {(hasPool || hasUpcoming) && (
          <div style={{ border: `1px dashed ${t.createBorder}`, borderRadius: 12, padding: 16, textAlign: 'center' }}>
            <span style={{ color: t.createText, fontSize: 13 }}>Need a new session? </span>
            <button onClick={() => router.push('/sessions/new')} style={{ background: 'none', border: 'none', color: t.createLink, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
              + Create session
            </button>
          </div>
        )}

      </div>
      <style>{`* { box-sizing: border-box; }`}</style>
    </main>
  )
}
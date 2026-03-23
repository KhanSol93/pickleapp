'use client'
import { useState, useEffect, useRef } from 'react'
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
  const [draftSessions, setDraftSessions] = useState([])
  const [playerPool, setPlayerPool] = useState(null)
  const [groupName, setGroupName] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setDarkMode(mq.matches)
    const handler = e => setDarkMode(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // close menu when clicking outside
  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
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
        if (activeSessions && activeSessions.length > 0) setActiveSession(activeSessions[0])

        const { data: allSessions } = await supabase
          .from('sessions')
          .select('id, title, num_courts, status, scheduled_at, is_dupr_rated')
          .eq('organizer_id', user.id)
          .in('status', ['draft', 'open'])
          .order('created_at', { ascending: false })
        if (allSessions) {
          setDraftSessions(allSessions.filter(s => s.status === 'draft'))
          setUpcomingSessions(allSessions.filter(s => s.status === 'open'))
        }

        const { data: groups } = await supabase
          .from('groups').select('id, name')
          .eq('organizer_id', user.id).eq('status', 'active').limit(1)

        if (groups && groups.length > 0) {
          const g = groups[0]
          setGroupName(g.name)
          const { data: gPlayers } = await supabase
            .from('group_players')
            .select('id, player_id, players(id, display_name, email, phone, dupr_rating_doubles)')
            .eq('group_id', g.id)
            .eq('status', 'active')
          setPlayerPool(gPlayers || [])
        } else {
          setPlayerPool(null)
        }
      } catch (err) { console.error('LOAD ERROR:', err) }
      finally { setLoading(false) }
    }
    load()
  }, [router])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  if (darkMode === null) return null
  if (loading) return <LoadingSpinner darkMode={darkMode} />

  const t = getTheme(darkMode)
  const d = darkMode
  const firstName = user?.email?.split('@')[0] || 'Organizer'

  function formatDate(dateStr) {
    if (!dateStr) return null
    const dt = new Date(dateStr)
    const now = new Date()
    const diff = dt - now
    const dayMs = 1000 * 60 * 60 * 24
    if (diff < dayMs && diff > 0) return `Today, ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    if (diff < dayMs * 2 && diff > 0) return `Tomorrow, ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    return `${dt.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`
  }

  function getPlayerName(gp) {
    const p = gp.players
    if (!p) return '?'
    return p.display_name || p.email?.split('@')[0] || p.phone || '?'
  }

  const hasActive = !!activeSession
  const hasDrafts = draftSessions.length > 0
  const hasUpcoming = upcomingSessions.length > 0
  const hasPool = playerPool !== null
  const isEmpty = !hasActive && !hasDrafts && !hasUpcoming && !hasPool

  function SessionCard({ session, isDraft }) {
    const dateLabel = formatDate(session.scheduled_at)
    return (
      <div style={{ background: t.cardBg, border: `1px solid ${isDraft ? t.borderMedium : t.cardBorder}`, borderRadius: 12, padding: '13px 15px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, opacity: isDraft ? 0.85 : 1 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: t.text, fontSize: 13, fontWeight: 700, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{session.title}</div>
          <div style={{ color: t.cardMeta, fontSize: 11, marginBottom: 6 }}>
            {dateLabel || (isDraft ? 'No date set' : 'TBD')} · {session.num_courts} courts
          </div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {isDraft
              ? <span style={{ background: t.plainBadgeBg, color: t.plainBadgeText, fontSize: 10, padding: '2px 8px', borderRadius: 10, fontWeight: 600 }}>Draft</span>
              : <span style={session.is_dupr_rated ? styles.duprBadge(t) : styles.plainBadge(t)}>{session.is_dupr_rated ? 'DUPR Rated' : 'Not Rated'}</span>
            }
          </div>
        </div>
        <button
          onClick={() => router.push(isDraft ? `/sessions/edit?id=${session.id}` : `/sessions/${session.id}/start`)}
          style={{ background: t.ctaBg, border: 'none', borderRadius: 7, padding: '8px 16px', fontWeight: 800, fontSize: 11, color: t.ctaText, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}
        >
          {isDraft ? 'Edit →' : 'Start →'}
        </button>
      </div>
    )
  }

  // menu item style
  const menuItem = (danger = false) => ({
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '10px 16px', cursor: 'pointer',
    transition: 'background 0.1s',
  })

  const menuIcon = (accent = false, danger = false) => ({
    width: 28, height: 28, borderRadius: 7, flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13,
    background: danger ? t.cancelBg : accent ? t.accentBg : t.surfaceAlt,
    border: `1px solid ${danger ? t.cancelBorder : accent ? t.accentBorder : t.border}`,
    color: danger ? t.cancelText : accent ? t.accentText : t.textMuted,
  })

  return (
    <main style={styles.page(t)}>
      <nav style={styles.nav(t)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={styles.logoBox(t)}>LV</div>
          <span style={{ fontWeight: 800, fontSize: 13, color: t.text, letterSpacing: '0.06em' }}>LVFPB</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: t.textMuted, fontSize: 11 }}>Hey, {firstName}</span>

          {/* avatar — tap to open menu */}
          <div ref={menuRef} style={{ position: 'relative' }}>
            <div
              onClick={() => setMenuOpen(!menuOpen)}
              style={{
                width: 30, height: 30,
                background: t.avatarBg,
                border: `2px solid ${menuOpen ? t.accent : t.avatarBorder}`,
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, color: t.avatarText,
                cursor: 'pointer',
                transition: 'border-color 0.15s',
              }}
            >
              {firstName[0].toUpperCase()}
            </div>

            {/* dropdown menu */}
            {menuOpen && (
              <div style={{
                position: 'absolute', top: 38, right: 0,
                width: 240,
                background: t.surface,
                border: `1px solid ${t.border}`,
                borderRadius: 12,
                overflow: 'hidden',
                zIndex: 100,
                boxShadow: d ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.12)',
              }}>

                {/* user info */}
                <div style={{ padding: '14px 16px', borderBottom: `1px solid ${t.borderLight}` }}>
                  <div style={{ color: t.text, fontSize: 13, fontWeight: 700, marginBottom: 2 }}>{firstName}</div>
                  <div style={{ color: t.textFaint, fontSize: 11 }}>{user?.email}</div>
                </div>

                {/* menu items */}
                <div style={{ padding: '6px 0' }}>

                  <div
                    onClick={() => { setMenuOpen(false); router.push('/groups/new') }}
                    style={menuItem()}
                    onMouseEnter={e => e.currentTarget.style.background = t.surfaceAlt}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ ...menuIcon(true), fontWeight: 800, fontSize: 16 }}>+</div>
                    <div>
                      <div style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>Create new group</div>
                      <div style={{ color: t.textFaint, fontSize: 11 }}>Start a new player pool</div>
                    </div>
                  </div>

                  <div
                    onClick={() => { setMenuOpen(false); router.push('/groups/manage') }}
                    style={menuItem()}
                    onMouseEnter={e => e.currentTarget.style.background = t.surfaceAlt}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={menuIcon()}>⚙</div>
                    <div>
                      <div style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>Manage groups</div>
                      <div style={{ color: t.textFaint, fontSize: 11 }}>Edit, rename, archive</div>
                    </div>
                  </div>

                  <div
                    onClick={() => { setMenuOpen(false); router.push('/profile') }}
                    style={menuItem()}
                    onMouseEnter={e => e.currentTarget.style.background = t.surfaceAlt}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={menuIcon()}>👤</div>
                    <div>
                      <div style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>My profile</div>
                      <div style={{ color: t.textFaint, fontSize: 11 }}>Connect DUPR, edit details</div>
                    </div>
                  </div>

                  <div style={{ height: 1, background: t.borderLight, margin: '4px 0' }}/>

                  <div
                    onClick={() => { setMenuOpen(false); handleSignOut() }}
                    style={menuItem(true)}
                    onMouseEnter={e => e.currentTarget.style.background = t.surfaceAlt}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={menuIcon(false, true)}>→</div>
                    <div style={{ color: t.cancelText, fontSize: 13, fontWeight: 600 }}>Sign out</div>
                  </div>

                </div>
              </div>
            )}
          </div>

          <button onClick={() => setDarkMode(!d)} style={styles.toggleBtn(t)}>{d ? '☀️' : '🌙'}</button>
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
              <button onClick={() => router.push(`/session/${activeSession.id}`)} style={styles.ctaBtn(t)}>
                Jump into session →
              </button>
            </div>
          </section>
        )}

        {hasDrafts && (
          <section style={{ marginBottom: 28 }}>
            <div style={styles.sectionLabel(t)}>DRAFTS</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {draftSessions.map(s => <SessionCard key={s.id} session={s} isDraft={true} />)}
            </div>
          </section>
        )}

        {hasUpcoming && (
          <section style={{ marginBottom: 28 }}>
            <div style={styles.sectionLabel(t)}>UPCOMING</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {upcomingSessions.map(s => <SessionCard key={s.id} session={s} isDraft={false} />)}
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
                <p style={{ color: t.textFaint, fontSize: 12, margin: '8px 0 0' }}>No players yet — add players to get started.</p>
              )}
              {playerPool.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {playerPool.slice(0, 8).map((gp, i) => (
                    <div key={i} style={{ background: t.pillBg, borderRadius: 20, padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: t.pillDot, flexShrink: 0 }}/>
                      <span style={{ color: t.pillText, fontSize: 11 }}>
                        {getPlayerName(gp)}{gp.players?.dupr_rating_doubles ? ` ${gp.players.dupr_rating_doubles.toFixed(1)}` : ''}
                      </span>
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

        {isEmpty && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>🏓</div>
            <div style={{ color: t.text, fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Welcome to LVFPB</div>
            <div style={{ color: t.textMuted, fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>Start by creating a group and adding your players.</div>
            <button onClick={() => router.push('/groups/new')} style={{ ...styles.ctaBtn(t), width: 'auto', padding: '12px 28px' }}>
              Create your first group →
            </button>
          </div>
        )}

        {(hasPool || hasUpcoming || hasDrafts) && (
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
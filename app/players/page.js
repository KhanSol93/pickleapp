'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../lib/supabase'
import { getTheme, styles } from '../../lib/theme'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function PlayersPage() {
  const router = useRouter()
  const [darkMode, setDarkMode] = useState(null)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [group, setGroup] = useState(null)
  const [players, setPlayers] = useState([])
  const [tab, setTab] = useState('single')
  const [input, setInput] = useState('')
  const [bulkInput, setBulkInput] = useState('')
  const [adding, setAdding] = useState(false)
  const [bulkAdding, setBulkAdding] = useState(false)
  const [error, setError] = useState('')
  const [bulkError, setBulkError] = useState('')
  const [bulkSuccess, setBulkSuccess] = useState('')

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

        // load group
        const { data: groups } = await supabase
          .from('groups')
          .select('id, name')
          .eq('organizer_id', user.id)
          .eq('status', 'active')
          .limit(1)

        if (!groups || groups.length === 0) {
          router.push('/groups/new')
          return
        }

        const g = groups[0]
        setGroup(g)
        await loadPlayers(supabase, g.id)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  async function loadPlayers(supabaseClient, groupId) {
    const supabase = supabaseClient || createClient()
    const gid = groupId || group?.id
    if (!gid) return
    const { data } = await supabase
      .from('group_players')
      .select('id, player_id, status, invite_method, players(id, display_name, email, phone, dupr_id, dupr_rating_doubles, account_type)')
      .eq('group_id', gid)
      .eq('status', 'active')
      .order('added_at', { ascending: false })
    setPlayers(data || [])
  }

  function isEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
  }

  function isPhone(val) {
    return /^[\+]?[\d\s\-\(\)]{7,15}$/.test(val.trim())
  }

  async function handleAddSingle(e) {
    e.preventDefault()
    const val = input.trim()
    if (!val) return
    if (!isEmail(val) && !isPhone(val)) {
      setError('Please enter a valid email or phone number')
      return
    }
    setAdding(true)
    setError('')
    try {
      const supabase = createClient()

      // find or create player record
      let playerId = null
      if (isEmail(val)) {
        const { data: existing } = await supabase
          .from('players')
          .select('id')
          .eq('email', val)
          .limit(1)
        if (existing && existing.length > 0) {
          playerId = existing[0].id
        } else {
          const { data: newPlayer } = await supabase
            .from('players')
            .insert({ email: val, display_name: val.split('@')[0], account_type: 'guest' })
            .select('id')
            .single()
          playerId = newPlayer?.id
        }
      } else {
        const { data: existing } = await supabase
          .from('players')
          .select('id')
          .eq('phone', val)
          .limit(1)
        if (existing && existing.length > 0) {
          playerId = existing[0].id
        } else {
          const { data: newPlayer } = await supabase
            .from('players')
            .insert({ phone: val, display_name: val, account_type: 'guest' })
            .select('id')
            .single()
          playerId = newPlayer?.id
        }
      }

      if (!playerId) { setError('Could not create player'); setAdding(false); return }

      // add to group
      const { error: gpError } = await supabase
        .from('group_players')
        .insert({
          group_id: group.id,
          player_id: playerId,
          status: 'active',
          invite_method: isEmail(val) ? 'email' : 'sms',
        })
        .select()

      if (gpError && gpError.code !== '23505') {
        setError(gpError.message)
        setAdding(false)
        return
      }

      setInput('')
      await loadPlayers(null, group.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setAdding(false)
    }
  }

  async function handleBulkAdd(e) {
    e.preventDefault()
    const entries = bulkInput
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0)
    if (entries.length === 0) { setBulkError('Please enter at least one email'); return }
    const invalid = entries.filter(e => !isEmail(e) && !isPhone(e))
    if (invalid.length > 0) {
      setBulkError(`These don't look valid: ${invalid.join(', ')}`)
      return
    }
    setBulkAdding(true)
    setBulkError('')
    setBulkSuccess('')
    let added = 0
    const supabase = createClient()
    for (const val of entries) {
      try {
        let playerId = null
        if (isEmail(val)) {
          const { data: existing } = await supabase.from('players').select('id').eq('email', val).limit(1)
          if (existing && existing.length > 0) {
            playerId = existing[0].id
          } else {
            const { data: np } = await supabase.from('players').insert({ email: val, display_name: val.split('@')[0], account_type: 'guest' }).select('id').single()
            playerId = np?.id
          }
        } else {
          const { data: existing } = await supabase.from('players').select('id').eq('phone', val).limit(1)
          if (existing && existing.length > 0) {
            playerId = existing[0].id
          } else {
            const { data: np } = await supabase.from('players').insert({ phone: val, display_name: val, account_type: 'guest' }).select('id').single()
            playerId = np?.id
          }
        }
        if (playerId) {
          await supabase.from('group_players').insert({ group_id: group.id, player_id: playerId, status: 'active', invite_method: isEmail(val) ? 'email' : 'sms' })
          added++
        }
      } catch (err) { console.error(err) }
    }
    setBulkInput('')
    setBulkSuccess(`${added} player${added !== 1 ? 's' : ''} added successfully!`)
    await loadPlayers(null, group.id)
    setBulkAdding(false)
  }

  async function handleRemove(groupPlayerId) {
    const supabase = createClient()
    await supabase.from('group_players').update({ status: 'removed' }).eq('id', groupPlayerId)
    await loadPlayers(null, group.id)
  }

  function getPlayerStatus(gp) {
    const p = gp.players
    if (!p) return 'pending'
    if (p.account_type === 'full' || p.display_name !== p.email?.split('@')[0]) return 'joined'
    return 'invited'
  }

  function getInitial(gp) {
    const p = gp.players
    if (!p) return '?'
    return (p.display_name || p.email || p.phone || '?')[0].toUpperCase()
  }

  function getDisplayName(gp) {
    const p = gp.players
    if (!p) return 'Unknown'
    return p.display_name || p.email || p.phone || 'Unknown'
  }

  if (darkMode === null) return null
  if (loading) return <LoadingSpinner darkMode={darkMode} />

  const t = getTheme(darkMode)
  const d = darkMode

  return (
    <main style={styles.page(t)}>
      <nav style={styles.nav(t)}>
        <button onClick={() => router.back()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.backBtn, fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>
          ← Back
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={styles.logoBox(t)}>LV</div>
          <span style={{ fontWeight: 800, fontSize: 13, color: t.text, letterSpacing: '0.06em' }}>LVFPB</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.textFaint, fontSize: 18, lineHeight: 1, padding: '4px' }}>✕</button>
          <button onClick={() => setDarkMode(!d)} style={styles.toggleBtn(t)}>{d ? '☀️' : '🌙'}</button>
        </div>
      </nav>

      <div style={styles.body()}>
        <h1 style={{ color: t.text, fontSize: 20, fontWeight: 800, marginBottom: 4, letterSpacing: '-0.5px' }}>Add players</h1>
        <p style={{ color: t.textMuted, fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>
          {group?.name} · {players.length} {players.length === 1 ? 'player' : 'players'} so far
        </p>

        {/* tabs */}
        <div style={{ display: 'flex', background: t.surfaceAlt, border: `1px solid ${t.border}`, borderRadius: 10, padding: 3, marginBottom: 20 }}>
          {['single', 'bulk'].map(tabName => (
            <button
              key={tabName}
              onClick={() => setTab(tabName)}
              style={{
                flex: 1,
                background: tab === tabName ? t.ctaBg : 'none',
                border: 'none',
                borderRadius: 8,
                padding: '9px 0',
                fontSize: 12,
                fontWeight: 700,
                color: tab === tabName ? t.ctaText : t.textFaint,
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'background 0.15s',
              }}
            >
              {tabName === 'single' ? 'Single invite' : 'Bulk import'}
            </button>
          ))}
        </div>

        {/* single invite */}
        {tab === 'single' && (
          <div style={{ marginBottom: 20 }}>
            <label style={styles.fieldLabel(t)}>EMAIL OR PHONE</label>
            <form onSubmit={handleAddSingle} style={{ display: 'flex', gap: 8 }}>
              <input
                style={{ ...styles.input(t), flex: 1 }}
                placeholder="player@email.com or +1 702 555 0100"
                value={input}
                onChange={e => { setInput(e.target.value); setError('') }}
              />
              <button
                type="submit"
                disabled={adding}
                style={{ background: t.ctaBg, border: 'none', borderRadius: 9, padding: '12px 18px', fontWeight: 800, fontSize: 13, color: t.ctaText, cursor: adding ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit', opacity: adding ? 0.6 : 1 }}
              >
                {adding ? '...' : 'Add →'}
              </button>
            </form>
            {error && <div style={{ color: t.cancelText, fontSize: 12, marginTop: 6 }}>{error}</div>}
            <div style={{ color: t.fieldHint, fontSize: 11, marginTop: 6 }}>
              They'll receive a magic link to join — no account needed.
            </div>
          </div>
        )}

        {/* bulk import */}
        {tab === 'bulk' && (
          <div style={{ marginBottom: 20 }}>
            <label style={styles.fieldLabel(t)}>PASTE EMAILS OR PHONES</label>
            <form onSubmit={handleBulkAdd}>
              <textarea
                style={{ ...styles.textarea(t), height: 120, marginBottom: 8 }}
                placeholder={'alex@email.com, jordan@email.com\nsam@email.com, +1 702 555 0100'}
                value={bulkInput}
                onChange={e => { setBulkInput(e.target.value); setBulkError(''); setBulkSuccess('') }}
              />
              {bulkError && <div style={{ color: t.cancelText, fontSize: 12, marginBottom: 8 }}>{bulkError}</div>}
              {bulkSuccess && <div style={{ color: t.accentText, fontSize: 12, marginBottom: 8 }}>{bulkSuccess}</div>}
              <button
                type="submit"
                disabled={bulkAdding}
                style={{ ...styles.ctaBtn(t), opacity: bulkAdding ? 0.6 : 1 }}
              >
                {bulkAdding ? 'Adding...' : 'Add all →'}
              </button>
            </form>
            <div style={{ color: t.fieldHint, fontSize: 11, marginTop: 8 }}>
              Separate by comma or new line. Each person gets a magic link invite.
            </div>
          </div>
        )}

        {/* divider */}
        <div style={{ borderTop: `1px solid ${t.divider}`, marginBottom: 20 }} />

        {/* player list */}
        {players.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <div style={styles.sectionLabel(t)}>
              ADDED — {players.length} {players.length === 1 ? 'PLAYER' : 'PLAYERS'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {players.map(gp => {
                const status = getPlayerStatus(gp)
                const initial = getInitial(gp)
                const name = getDisplayName(gp)
                const dupr = gp.players?.dupr_rating_doubles
                const hasJoined = status === 'joined'

                return (
                  <div key={gp.id} style={{ background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: 10, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                        background: hasJoined ? t.avatarBg : t.surfaceAlt,
                        border: `1px solid ${hasJoined ? t.avatarBorder : t.border}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700,
                        color: hasJoined ? t.avatarText : t.textFaint,
                      }}>{initial}</div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ color: t.text, fontSize: 13, fontWeight: 700, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          {dupr && (
                            <span style={{ background: t.duprBadgeBg, border: `1px solid ${t.duprBadgeBorder}`, color: t.duprBadgeText, fontSize: 10, padding: '1px 7px', borderRadius: 10, fontWeight: 700 }}>
                              DUPR {dupr.toFixed(1)}
                            </span>
                          )}
                          {!dupr && (
                            <span style={{ background: t.plainBadgeBg, color: t.plainBadgeText, fontSize: 10, padding: '1px 7px', borderRadius: 10 }}>
                              No DUPR yet
                            </span>
                          )}
                          {status === 'joined' && (
                            <span style={{ background: t.accentBg, border: `1px solid ${t.accentBorder}`, color: t.accentText, fontSize: 10, padding: '1px 7px', borderRadius: 10, fontWeight: 600 }}>
                              ✓ Joined
                            </span>
                          )}
                          {status === 'invited' && (
                            <span style={{ background: t.accentBg, color: t.accentText, fontSize: 10, padding: '1px 7px', borderRadius: 10 }}>
                              Invite sent
                            </span>
                          )}
                          {status === 'pending' && (
                            <span style={{ background: d ? '#2a1a0a' : '#fff8f0', border: `1px solid ${d ? '#3a2a0a' : '#ffe0b0'}`, color: d ? '#aa7733' : '#cc8800', fontSize: 10, padding: '1px 7px', borderRadius: 10 }}>
                              Pending
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {status !== 'joined' && (
                        <button style={{ background: 'none', border: `1px solid ${t.border}`, borderRadius: 6, padding: '4px 8px', fontSize: 10, color: t.textMuted, cursor: 'pointer', fontFamily: 'inherit' }}>
                          Resend
                        </button>
                      )}
                      <button onClick={() => handleRemove(gp.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.textFaint, fontSize: 16, padding: '4px', lineHeight: 1 }}>
                        ✕
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {players.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 20px', color: t.textFaint, fontSize: 13 }}>
            No players yet — add your first one above.
          </div>
        )}

        {/* done button */}
        {players.length > 0 && (
          <button onClick={() => router.push('/dashboard')} style={styles.ctaBtn(t)}>
            Done — go to dashboard →
          </button>
        )}

      </div>

      <style>{`
        * { box-sizing: border-box; }
        input::placeholder { color: ${t.inputPlaceholder}; }
        input:focus { border-color: ${t.accent} !important; outline: none; }
        textarea::placeholder { color: ${t.inputPlaceholder}; }
        textarea:focus { border-color: ${t.accent} !important; outline: none; }
      `}</style>
    </main>
  )
}
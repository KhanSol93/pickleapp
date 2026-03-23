'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../../lib/supabase'
import { getTheme, styles } from '../../../lib/theme'
import LoadingSpinner from '../../../components/LoadingSpinner'

export default function NewSession() {
  const router = useRouter()
  const [darkMode, setDarkMode] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [user, setUser] = useState(null)
  const [group, setGroup] = useState(null)
  const [groupPlayers, setGroupPlayers] = useState([])
  const [selectedPlayers, setSelectedPlayers] = useState([])
  const [error, setError] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  // form
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [isDuprRated, setIsDuprRated] = useState(false)
  const [numCourts, setNumCourts] = useState(2)
  const [playersPerCourt, setPlayersPerCourt] = useState(4)
  const [scoreFormat, setScoreFormat] = useState('to11')
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15)
  const [movementMode, setMovementMode] = useState('one')
  const [lateArrivalMode, setLateArrivalMode] = useState('hold')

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
        const { data: groups } = await supabase
          .from('groups').select('id, name')
          .eq('organizer_id', user.id).eq('status', 'active').limit(1)
        if (!groups || groups.length === 0) { router.push('/groups/new'); return }
        const g = groups[0]
        setGroup(g)
        const { data: gPlayers } = await supabase
          .from('group_players')
          .select('id, player_id, players(id, display_name, email, phone, dupr_rating_doubles)')
          .eq('group_id', g.id).eq('status', 'active')
        setGroupPlayers(gPlayers || [])
      } catch (err) { console.error(err) }
      finally { setLoading(false) }
    }
    load()
  }, [router])

  function togglePlayer(playerId) {
    setSelectedPlayers(prev =>
      prev.includes(playerId) ? prev.filter(id => id !== playerId) : [...prev, playerId]
    )
  }

  function getHint() {
    const total = selectedPlayers.length
    if (total === 0) return { msg: 'No players selected yet — you can add them later', ok: null }
    const perCourt = Math.ceil(total / numCourts)
    if (perCourt < 4) return { msg: `Only ${perCourt} per court — try fewer courts or add more players`, ok: false }
    if (perCourt > 6) return { msg: `${perCourt} per court is a lot — try more courts`, ok: false }
    const extra = total % numCourts
    if (extra === 0) return { msg: `${total} players across ${numCourts} courts — ${playersPerCourt} per court. Looks good!`, ok: true }
    return { msg: `${total} players, ${numCourts} courts — uneven split but still works!`, ok: true }
  }

  // isReady = has name + at least 4 players
  const isReady = title.trim().length > 0 && selectedPlayers.length >= 4

  async function handleSave(e) {
    e.preventDefault()
    if (!title.trim()) { setError('Session name is required to save'); return }
    setSaving(true)
    setError('')
    try {
      const supabase = createClient()
      let scheduledAt = null
      if (date) {
        const dt = time ? new Date(`${date}T${time}`) : new Date(date)
        scheduledAt = dt.toISOString()
      }
      const { data: session, error: sErr } = await supabase
        .from('sessions')
        .insert({
          organizer_id: user.id,
          title: title.trim(),
          location: location.trim() || null,
          scheduled_at: scheduledAt,
          status: 'draft',
          num_courts: numCourts,
          players_per_court: playersPerCourt,
          score_format: scoreFormat,
          time_limit_minutes: scoreFormat === 'timed' ? timeLimitMinutes : null,
          movement_mode: movementMode,
          late_arrival_mode: lateArrivalMode,
          is_dupr_rated: isDuprRated,
          submit_to_dupr: isDuprRated,
          format_type: 'round_robin_cross_court',
        })
        .select().single()
      if (sErr) { setError(sErr.message); setSaving(false); return }

      await supabase.from('group_sessions').insert({
        group_id: group.id, session_id: session.id,
        label: title.trim(), display_order: 1,
      })

      if (selectedPlayers.length > 0) {
        const playerInserts = selectedPlayers.map(playerId => {
          const gp = groupPlayers.find(p => p.player_id === playerId)
          return {
            session_id: session.id, player_id: playerId,
            status: 'confirmed',
            dupr_rating_at_signup: gp?.players?.dupr_rating_doubles || null,
          }
        })
        await supabase.from('session_players').insert(playerInserts)
      }

      router.push('/dashboard')
    } catch (err) { setError(err.message); setSaving(false) }
  }

  if (darkMode === null) return null
  if (loading) return <LoadingSpinner darkMode={darkMode} />

  const t = getTheme(darkMode)
  const d = darkMode
  const hint = getHint()

  return (
    <main style={styles.page(t)}>
      <nav style={styles.nav(t)}>
        <button onClick={() => router.back()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.backBtn, fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>← Back</button>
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

        {/* ready to start prompt */}
        {isReady && (
          <div style={{ background: t.accentBg, border: `1px solid ${t.accentBorder}`, borderRadius: 12, padding: '14px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ color: t.accentText, fontSize: 13, fontWeight: 700, marginBottom: 2 }}>Ready to start!</div>
              <div style={{ color: t.accentText, fontSize: 11, opacity: 0.8 }}>You have a name and {selectedPlayers.length} players. Save as draft or start now.</div>
            </div>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: t.accent, flexShrink: 0 }}/>
          </div>
        )}

        <h1 style={{ color: t.text, fontSize: 20, fontWeight: 800, marginBottom: 4, letterSpacing: '-0.5px' }}>New session</h1>
        <p style={{ color: t.textMuted, fontSize: 13, marginBottom: 24 }}>{group?.name}</p>

        <form onSubmit={handleSave}>

          <label style={styles.fieldLabel(t)}>SESSION NAME</label>
          <input style={{ ...styles.input(t), marginBottom: 16 }} placeholder="e.g. Tuesday Open Play" value={title} onChange={e => setTitle(e.target.value)} required/>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            <div>
              <label style={styles.fieldLabel(t)}>DATE</label>
              <input type="date" style={{ ...styles.input(t), colorScheme: d ? 'dark' : 'light' }} value={date} onChange={e => setDate(e.target.value)}/>
            </div>
            <div>
              <label style={styles.fieldLabel(t)}>TIME</label>
              <input type="time" style={{ ...styles.input(t), colorScheme: d ? 'dark' : 'light' }} value={time} onChange={e => setTime(e.target.value)}/>
            </div>
          </div>

          <label style={styles.fieldLabel(t)}>LOCATION <span style={{ color: t.textFaint, fontSize: 10, fontWeight: 400, letterSpacing: 0 }}>(optional)</span></label>
          <input style={{ ...styles.input(t), marginBottom: 16 }} placeholder="Sunset Park Court 3, Las Vegas" value={location} onChange={e => setLocation(e.target.value)}/>

          <div onClick={() => setIsDuprRated(!isDuprRated)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: t.inputBg, border: `1px solid ${t.inputBorder}`, borderRadius: 9, padding: '14px 16px', marginBottom: 24, cursor: 'pointer' }}>
            <div>
              <div style={{ color: t.text, fontSize: 13, fontWeight: 700, marginBottom: 3 }}>DUPR Rated</div>
              <div style={{ color: t.textMuted, fontSize: 11 }}>Results submitted to DUPR after session</div>
            </div>
            <div style={{ width: 40, height: 22, background: isDuprRated ? t.toggleOn : t.toggleOff, borderRadius: 11, position: 'relative', flexShrink: 0, transition: 'background 0.2s' }}>
              <div style={{ width: 16, height: 16, background: isDuprRated ? t.toggleThumbOn : t.toggleThumbOff, borderRadius: '50%', position: 'absolute', top: 3, left: isDuprRated ? 'auto' : 3, right: isDuprRated ? 3 : 'auto' }}/>
            </div>
          </div>

          <div style={{ borderTop: `1px solid ${t.divider}`, marginBottom: 20 }}/>
          <div style={styles.sectionLabel(t)}>COURT SETUP</div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
            {[
              { label: 'NUMBER OF COURTS', val: numCourts, set: setNumCourts, min: 1, max: 20 },
              { label: 'PLAYERS PER COURT', val: playersPerCourt, set: setPlayersPerCourt, min: 4, max: 8 },
            ].map((item, i) => (
              <div key={i}>
                <label style={styles.fieldLabel(t)}>{item.label}</label>
                <div style={{ display: 'flex', alignItems: 'center', background: t.inputBg, border: `1px solid ${t.inputBorder}`, borderRadius: 9, overflow: 'hidden' }}>
                  <button type="button" onClick={() => item.set(v => Math.max(item.min, v - 1))} style={{ background: 'none', border: 'none', padding: '10px 14px', color: t.textMuted, fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>−</button>
                  <span style={{ flex: 1, textAlign: 'center', color: t.text, fontSize: 16, fontWeight: 800 }}>{item.val}</span>
                  <button type="button" onClick={() => item.set(v => Math.min(item.max, v + 1))} style={{ background: 'none', border: 'none', padding: '10px 14px', color: t.accentTextStrong, fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>+</button>
                </div>
              </div>
            ))}
          </div>

          {hint.ok !== null && (
            <div style={{ background: hint.ok ? t.accentBg : t.cancelBg, border: `1px solid ${hint.ok ? t.accentBorder : t.cancelBorder}`, borderRadius: 9, padding: '10px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: hint.ok ? t.accent : t.cancelText, flexShrink: 0 }}/>
              <span style={{ color: hint.ok ? t.accentText : t.cancelText, fontSize: 12 }}>{hint.msg}</span>
            </div>
          )}

          <button type="button" onClick={() => setShowAdvanced(!showAdvanced)} style={{ width: '100%', background: 'none', border: `1px solid ${t.border}`, borderRadius: 9, padding: '12px 16px', fontSize: 13, fontWeight: 600, color: t.textMuted, cursor: 'pointer', fontFamily: 'inherit', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Advanced settings</span>
            <span style={{ color: t.textFaint, fontSize: 12 }}>{showAdvanced ? '▲' : '▾'}</span>
          </button>

          {showAdvanced && (
            <div style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, borderRadius: 12, padding: 16, marginBottom: 20 }}>
              <label style={styles.fieldLabel(t)}>SCORING FORMAT</label>
              <select style={{ ...styles.select(t), marginBottom: 14 }} value={scoreFormat} onChange={e => setScoreFormat(e.target.value)}>
                <option value="to11">First to 11 (win by 2)</option>
                <option value="to15">First to 15 (win by 2)</option>
                <option value="timed">Timed game</option>
              </select>
              {scoreFormat === 'timed' && (
                <>
                  <label style={styles.fieldLabel(t)}>TIME LIMIT (MINUTES)</label>
                  <input type="number" style={{ ...styles.input(t), marginBottom: 14 }} value={timeLimitMinutes} onChange={e => setTimeLimitMinutes(parseInt(e.target.value))} min={5} max={60}/>
                </>
              )}
              <label style={styles.fieldLabel(t)}>CROSS-COURT MOVEMENT</label>
              <select style={{ ...styles.select(t), marginBottom: 14 }} value={movementMode} onChange={e => setMovementMode(e.target.value)}>
                <option value="one">1 player moves up / 1 moves down</option>
                <option value="two">2 players move up / 2 move down</option>
                <option value="organizer">Organizer decides each round</option>
              </select>
              <label style={styles.fieldLabel(t)}>LATE ARRIVALS</label>
              <select style={{ ...styles.select(t) }} value={lateArrivalMode} onChange={e => setLateArrivalMode(e.target.value)}>
                <option value="hold">Hold until next round</option>
                <option value="auto">Auto-assign by rating</option>
                <option value="manual">Organizer places manually</option>
              </select>
            </div>
          )}

          <div style={{ borderTop: `1px solid ${t.divider}`, marginBottom: 20 }}/>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={styles.sectionLabel(t)}>SELECT PLAYERS <span style={{ color: t.textFaint, fontSize: 10, fontWeight: 400, letterSpacing: 0, textTransform: 'none' }}>(optional)</span></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: t.accentTextStrong, fontSize: 11, fontWeight: 700 }}>{selectedPlayers.length} / {groupPlayers.length}</span>
              <button type="button" onClick={() => selectedPlayers.length === groupPlayers.length ? setSelectedPlayers([]) : setSelectedPlayers(groupPlayers.map(gp => gp.player_id))} style={{ background: 'none', border: 'none', color: t.accentText, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                {selectedPlayers.length === groupPlayers.length ? 'Clear all' : 'Select all'}
              </button>
            </div>
          </div>

          {groupPlayers.length === 0 && (
            <div style={{ textAlign: 'center', padding: 24, color: t.textFaint, fontSize: 13, background: t.surfaceAlt, borderRadius: 12, marginBottom: 20 }}>
              No players in group yet —{' '}
              <button type="button" onClick={() => router.push('/players')} style={{ background: 'none', border: 'none', color: t.accentTextStrong, cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit', fontSize: 13 }}>Add players first</button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 24 }}>
            {groupPlayers.map(gp => {
              const p = gp.players
              const isSelected = selectedPlayers.includes(gp.player_id)
              const name = p?.display_name || p?.email || p?.phone || 'Unknown'
              const dupr = p?.dupr_rating_doubles
              return (
                <div key={gp.id} onClick={() => togglePlayer(gp.player_id)} style={{ background: isSelected ? t.activeBg : t.cardBg, border: `1px solid ${isSelected ? t.activeBorder : t.cardBorder}`, borderRadius: 9, padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', opacity: isSelected ? 1 : 0.55, transition: 'all 0.15s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, background: isSelected ? t.avatarBg : t.surfaceAlt, border: `1px solid ${isSelected ? t.avatarBorder : t.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: isSelected ? t.avatarText : t.textFaint }}>
                      {name[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ color: t.text, fontSize: 13, fontWeight: 600, marginBottom: 1 }}>{name}</div>
                      <div style={{ color: dupr ? t.accentText : t.textFaint, fontSize: 11 }}>{dupr ? `DUPR ${dupr.toFixed(1)}` : 'No DUPR'}</div>
                    </div>
                  </div>
                  <div style={{ width: 20, height: 20, borderRadius: 5, background: isSelected ? t.ctaBg : t.surfaceAlt, border: `1px solid ${isSelected ? t.accentBorder : t.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, color: isSelected ? t.ctaText : 'transparent', flexShrink: 0 }}>
                    {isSelected ? '✓' : ''}
                  </div>
                </div>
              )
            })}
          </div>

          {error && (
            <div style={{ color: t.cancelText, fontSize: 13, marginBottom: 12, padding: '10px 14px', background: t.cancelBg, border: `1px solid ${t.cancelBorder}`, borderRadius: 9 }}>{error}</div>
          )}

          <button type="submit" disabled={saving} style={{ ...styles.ctaBtn(t), opacity: saving ? 0.6 : 1, marginBottom: 10 }}>
            {saving ? 'Saving...' : 'Save session →'}
          </button>
          <button type="button" onClick={() => router.push('/dashboard')} style={styles.cancelBtn(t)}>Cancel</button>

        </form>
      </div>
      <style>{`* { box-sizing: border-box; } input::placeholder { color: ${t.inputPlaceholder}; } input:focus { border-color: ${t.accent} !important; outline: none; } select:focus { border-color: ${t.accent} !important; outline: none; }`}</style>
    </main>
  )
}
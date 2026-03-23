'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../../lib/supabase'
import { getTheme, styles } from '../../../lib/theme'
import LoadingSpinner from '../../../components/LoadingSpinner'

export default function NewGroup() {
  const router = useRouter()
  const [darkMode, setDarkMode] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')

  // form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isDuprRated, setIsDuprRated] = useState(false)
  const [minDupr, setMinDupr] = useState('')
  const [maxDupr, setMaxDupr] = useState('')
  const [gender, setGender] = useState('any')
  const [skillLabel, setSkillLabel] = useState('any')
  const [minAge, setMinAge] = useState('')
  const [maxAge, setMaxAge] = useState('')

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setDarkMode(mq.matches)
    const handler = e => setDarkMode(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    async function checkAuth() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/'); return }
      setUser(user)
    }
    checkAuth()
  }, [router])

  async function handleCreate(e) {
    e.preventDefault()
    if (!name.trim()) { setError('Group name is required'); return }
    setSaving(true)
    setError('')
    const supabase = createClient()
    const { data, error: err } = await supabase
      .from('groups')
      .insert({
        organizer_id: user.id,
        name: name.trim(),
        description: description.trim() || null,
        eligibility_min_dupr: minDupr ? parseFloat(minDupr) : null,
        eligibility_max_dupr: maxDupr ? parseFloat(maxDupr) : null,
        eligibility_gender: gender !== 'any' ? gender : null,
        eligibility_skill_label: skillLabel !== 'any' ? skillLabel : null,
        eligibility_min_age: minAge ? parseInt(minAge) : null,
        eligibility_max_age: maxAge ? parseInt(maxAge) : null,
        status: 'active',
      })
      .select()
      .single()

    if (err) {
      setError(err.message)
      setSaving(false)
      return
    }
    router.push(`/dashboard`)
  }

  if (darkMode === null) return null
  if (loading) return <LoadingSpinner darkMode={darkMode} />

  const t = getTheme(darkMode)
  const d = darkMode

  return (
    <main style={styles.page(t)}>

      {/* nav */}
      <nav style={styles.nav(t)}>
        <button
          onClick={() => router.back()}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.backBtn, fontSize: 13, fontWeight: 600, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4 }}
        >
          ← Back
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={styles.logoBox(t)}>LV</div>
          <span style={{ fontWeight: 800, fontSize: 13, color: t.text, letterSpacing: '0.06em' }}>LVFPB</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => router.push('/dashboard')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: t.textMuted, fontSize: 18, lineHeight: 1, padding: '4px' }}
            aria-label="Close"
          >✕</button>
          <button onClick={() => setDarkMode(!d)} style={styles.toggleBtn(t)}>
            {d ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>

      {/* body */}
      <div style={styles.body()}>
        <h1 style={{ color: t.text, fontSize: 20, fontWeight: 800, marginBottom: 4, letterSpacing: '-0.5px' }}>
          New group
        </h1>
        <p style={{ color: t.textMuted, fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>
          Groups hold your player pool across multiple sessions.
        </p>

        <form onSubmit={handleCreate}>

          {/* group name */}
          <label style={styles.fieldLabel(t)}>GROUP NAME</label>
          <input
            style={{ ...styles.input(t), marginBottom: 10 }}
            placeholder="e.g. Spring League 2025"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
          <div style={{ ...styles.fieldHint(t), marginBottom: 18 }}>
            This is what players will see when they join.
          </div>

          {/* description */}
          <label style={styles.fieldLabel(t)}>
            DESCRIPTION{' '}
            <span style={{ color: t.textFaint, fontSize: 10, fontWeight: 400, letterSpacing: 0 }}>(optional)</span>
          </label>
          <textarea
            style={{ ...styles.textarea(t), height: 80, marginBottom: 18 }}
            placeholder="Tuesday nights at Sunset Park, all skill levels welcome..."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />

          {/* DUPR rated toggle */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: t.inputBg,
            border: `1px solid ${t.inputBorder}`,
            borderRadius: 9,
            padding: '14px 16px',
            marginBottom: 24,
            cursor: 'pointer',
          }} onClick={() => setIsDuprRated(!isDuprRated)}>
            <div>
              <div style={{ color: t.text, fontSize: 13, fontWeight: 700, marginBottom: 3 }}>
                DUPR Rated sessions
              </div>
              <div style={{ color: t.textMuted, fontSize: 11 }}>
                Players must connect their DUPR account to join
              </div>
            </div>
            <div style={{
              width: 40, height: 22,
              background: isDuprRated ? t.toggleOn : t.toggleOff,
              borderRadius: 11,
              position: 'relative',
              flexShrink: 0,
              transition: 'background 0.2s',
            }}>
              <div style={{
                width: 16, height: 16,
                background: isDuprRated ? t.toggleThumbOn : t.toggleThumbOff,
                borderRadius: '50%',
                position: 'absolute',
                top: 3,
                left: isDuprRated ? 'auto' : 3,
                right: isDuprRated ? 3 : 'auto',
                transition: 'left 0.2s, right 0.2s',
              }}/>
            </div>
          </div>

          {/* divider */}
          <div style={{ borderTop: `1px solid ${t.divider}`, marginBottom: 20 }}/>

          {/* eligibility rules */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ color: t.secLabel, fontSize: 11, fontWeight: 700, letterSpacing: '0.12em' }}>
              ELIGIBILITY RULES
            </span>
            <span style={{
              background: t.optionalPillBg,
              border: `1px solid ${t.optionalPillBorder}`,
              color: t.optionalPillText,
              fontSize: 10, padding: '2px 8px', borderRadius: 20,
            }}>OPTIONAL</span>
          </div>

          {/* DUPR range */}
          <label style={styles.fieldLabel(t)}>DUPR RATING RANGE</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            <input
              style={{ ...styles.input(t), padding: '10px 12px', fontSize: 13 }}
              placeholder="Min (e.g. 3.0)"
              value={minDupr}
              onChange={e => setMinDupr(e.target.value)}
              type="number" step="0.1" min="1" max="8"
            />
            <input
              style={{ ...styles.input(t), padding: '10px 12px', fontSize: 13 }}
              placeholder="Max (e.g. 5.0)"
              value={maxDupr}
              onChange={e => setMaxDupr(e.target.value)}
              type="number" step="0.1" min="1" max="8"
            />
          </div>

          {/* gender + skill */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            <div>
              <label style={styles.fieldLabel(t)}>GENDER</label>
              <select style={styles.select(t)} value={gender} onChange={e => setGender(e.target.value)}>
                <option value="any">Any</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
            <div>
              <label style={styles.fieldLabel(t)}>SKILL LEVEL</label>
              <select style={styles.select(t)} value={skillLabel} onChange={e => setSkillLabel(e.target.value)}>
                <option value="any">Any</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          {/* age range */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 28 }}>
            <div>
              <label style={styles.fieldLabel(t)}>MIN AGE</label>
              <input
                style={{ ...styles.input(t), padding: '10px 12px', fontSize: 13 }}
                placeholder="e.g. 18"
                value={minAge}
                onChange={e => setMinAge(e.target.value)}
                type="number" min="5" max="100"
              />
            </div>
            <div>
              <label style={styles.fieldLabel(t)}>MAX AGE</label>
              <input
                style={{ ...styles.input(t), padding: '10px 12px', fontSize: 13 }}
                placeholder="e.g. 60"
                value={maxAge}
                onChange={e => setMaxAge(e.target.value)}
                type="number" min="5" max="100"
              />
            </div>
          </div>

          {/* error */}
          {error && (
            <div style={{ color: t.cancelText, fontSize: 13, marginBottom: 12, padding: '10px 14px', background: t.cancelBg, border: `1px solid ${t.cancelBorder}`, borderRadius: 9 }}>
              {error}
            </div>
          )}

          {/* create button */}
          <button
            type="submit"
            disabled={saving}
            style={{ ...styles.ctaBtn(t), opacity: saving ? 0.6 : 1, marginBottom: 10 }}
          >
            {saving ? 'Creating...' : 'Create group →'}
          </button>

          {/* cancel button */}
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            style={styles.cancelBtn(t)}
          >
            Cancel — don't create group
          </button>

        </form>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        input::placeholder { color: ${t.inputPlaceholder}; }
        input:focus { border-color: ${t.accent} !important; }
        textarea::placeholder { color: ${t.inputPlaceholder}; }
        textarea:focus { border-color: ${t.accent} !important; }
        select:focus { border-color: ${t.accent} !important; }
      `}</style>
    </main>
  )
}

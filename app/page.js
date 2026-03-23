'use client'
import { useState, useEffect } from 'react'
import { createClient } from '../lib/supabase'

export default function Home() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [darkMode, setDarkMode] = useState(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setDarkMode(mq.matches)
    const handler = e => setDarkMode(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  async function handleMagicLink(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` }
    })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      setSent(true)
      setLoading(false)
    }
  }

  if (darkMode === null) return null

  const d = darkMode

  const t = {
    bg:              d ? '#111111' : '#f5f5f0',
    surface:         d ? '#1a1a1a' : '#ffffff',
    surfaceAlt:      d ? '#222222' : '#fafaf8',
    border:          d ? '#333333' : '#e8e8e0',
    borderLight:     d ? '#2a2a2a' : '#f0f0e8',
    text:            d ? '#ffffff' : '#1a1a1a',
    textMuted:       d ? '#aaaaaa' : '#888888',
    textFeat:        d ? '#cccccc' : '#555555',
    textFaint:       d ? '#666666' : '#cccccc',
    textSubtle:      d ? '#777777' : '#aaaaaa',
    accent:          '#c8f135',
    accentDark:      '#7ab800',
    accentBg:        d ? '#1e2e0a' : '#f0fbd0',
    accentBorder:    d ? '#2e4a10' : '#c8f135',
    accentText:      d ? '#9fd840' : '#3B6D11',
    logoBg:          d ? '#c8f135' : '#1a1a1a',
    logoText:        d ? '#111111' : '#c8f135',
    btnBg:           d ? '#c8f135' : '#1a1a1a',
    btnText:         d ? '#111111' : '#c8f135',
    toggleBg:        d ? '#2a2a2a' : '#e8e8e0',
    duprBtnBg:       d ? '#111111' : '#ffffff',
    duprBtnText:     d ? '#dddddd' : '#1a1a1a',
    cardLabel:       d ? '#999999' : '#bbbbbb',
    inputPlaceholder:d ? '#666666' : '#cccccc',
    playerNoteBg:    d ? '#1a2a0a' : '#f3fce4',
    playerNoteBorder:d ? '#2a3a10' : '#d8f0b0',
    playerNoteText:  d ? '#8aba5a' : '#4a7a1a',
    orDivider:       d ? '#555555' : '#cccccc',
    statBg:          d ? '#1a1a1a' : '#ffffff',
    statBorder:      d ? '#2a2a2a' : '#e8e8e0',
    statNum:         d ? '#c8f135' : '#7ab800',
    statLabel:       d ? '#888888' : '#aaaaaa',
  }

  return (
    <main style={{
      minHeight: '100vh',
      background: t.bg,
      fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      transition: 'background 0.3s, color 0.3s',
    }}>

      {/* nav */}
      <nav style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 24px',
        borderBottom: `1px solid ${t.border}`,
        position: 'sticky',
        top: 0,
        background: t.bg,
        zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36,
            background: t.logoBg,
            borderRadius: 9,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: 11, color: t.logoText, letterSpacing: '-0.5px',
          }}>LV</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 14, color: t.text, letterSpacing: '0.08em' }}>LVFPB</div>
            <div style={{ fontSize: 10, color: t.textMuted, letterSpacing: '0.1em' }}>LAS VEGAS, NV</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            background: t.accentBg,
            color: t.accentText,
            fontSize: 11, fontWeight: 600,
            padding: '4px 12px',
            borderRadius: 20,
            border: `1px solid ${t.accentBorder}`,
          }}>DUPR Ready</span>
          <button
            onClick={() => setDarkMode(!d)}
            style={{
              width: 36, height: 36,
              borderRadius: 9,
              background: t.toggleBg,
              border: `1px solid ${t.border}`,
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 15,
            }}
            aria-label="Toggle dark mode"
          >
            {d ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>

      {/* main content */}
      <div style={{
        maxWidth: 960,
        margin: '0 auto',
        padding: '40px 24px 60px',
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 40,
          alignItems: 'start',
        }}>

          {/* LEFT — hero */}
          <div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              background: t.accentBg,
              border: `1px solid ${t.accentBorder}`,
              borderRadius: 20,
              padding: '5px 14px',
              marginBottom: 20,
            }}>
              <div style={{
                width: 7, height: 7,
                background: t.accent,
                borderRadius: '50%',
              }}/>
              <span style={{ color: t.accentText, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em' }}>
                SESSIONS OPEN
              </span>
            </div>

            <h1 style={{
              fontSize: 'clamp(36px, 7vw, 52px)',
              lineHeight: 1.05,
              color: t.text,
              margin: '0 0 14px',
              letterSpacing: '-1.5px',
              fontWeight: 800,
              fontFamily: 'Georgia, serif',
            }}>
              Las Vegas<br/>
              Friendly<br/>
              <span style={{ color: d ? t.accent : t.accentDark }}>Pickleball.</span>
            </h1>

            <p style={{
              color: t.textMuted,
              fontSize: 14,
              lineHeight: 1.7,
              margin: '0 0 28px',
              maxWidth: 380,
            }}>
              Smart sessions, auto-assigned courts, and DUPR-rated play —
              all from your phone browser. No app download ever.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
              {[
                'Smart court assignment by skill level',
                'Magic link invites — no signup required',
                'Live scores and real-time standings',
                'Round robin + cross-court movement',
              ].map((f, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 7, height: 7,
                    background: t.accent,
                    borderRadius: '50%',
                    border: `1px solid ${t.accentDark}`,
                    flexShrink: 0,
                  }}/>
                  <span style={{ color: t.textFeat, fontSize: 13 }}>{f}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                { num: '100%', label: 'free to join' },
                { num: 'DUPR', label: 'integrated' },
                { num: 'Live', label: 'scores' },
              ].map((s, i) => (
                <div key={i} style={{
                  background: t.statBg,
                  border: `1px solid ${t.statBorder}`,
                  borderRadius: 10,
                  padding: '10px 16px',
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: t.statNum, lineHeight: 1 }}>{s.num}</div>
                  <div style={{ fontSize: 10, color: t.statLabel, marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — login card */}
          <div>
            <div style={{
              background: t.surface,
              border: `1px solid ${t.border}`,
              borderRadius: 18,
              padding: 24,
            }}>
              {!sent ? (
                <>
                  <p style={{
                    color: t.cardLabel,
                    fontSize: 11, fontWeight: 600,
                    letterSpacing: '0.18em',
                    margin: '0 0 16px',
                  }}>ORGANIZER LOGIN</p>

                  <form onSubmit={handleMagicLink} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <input
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        background: t.surfaceAlt,
                        border: `1px solid ${t.border}`,
                        borderRadius: 9,
                        padding: '12px 14px',
                        fontSize: 14,
                        color: t.text,
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                    {error && (
                      <p style={{ color: '#e24b4a', fontSize: 12, margin: 0 }}>{error}</p>
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        width: '100%',
                        background: t.btnBg,
                        color: t.btnText,
                        border: 'none',
                        borderRadius: 9,
                        padding: '13px 0',
                        fontWeight: 800,
                        fontSize: 14,
                        letterSpacing: '0.04em',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.6 : 1,
                      }}
                    >
                      {loading ? 'Sending...' : 'Send magic link →'}
                    </button>
                  </form>

                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    margin: '16px 0',
                  }}>
                    <div style={{ flex: 1, height: 1, background: t.borderLight }}/>
                    <span style={{ color: t.orDivider, fontSize: 11 }}>or</span>
                    <div style={{ flex: 1, height: 1, background: t.borderLight }}/>
                  </div>

                  <button style={{
                    width: '100%',
                    background: t.duprBtnBg,
                    border: `1px solid ${t.border}`,
                    borderRadius: 9,
                    padding: '12px 0',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    marginBottom: 12,
                  }}>
                    <div style={{
                      width: 20, height: 20,
                      background: d ? t.accent : '#1a1a1a',
                      borderRadius: 4,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 9, fontWeight: 900,
                      color: d ? '#111' : '#c8f135',
                    }}>D</div>
                    <span style={{ color: t.duprBtnText, fontSize: 13, fontWeight: 600 }}>
                      Connect DUPR account
                    </span>
                  </button>

                  <div style={{
                    background: t.playerNoteBg,
                    border: `1px solid ${t.playerNoteBorder}`,
                    borderRadius: 9,
                    padding: '10px 14px',
                  }}>
                    <p style={{ color: t.playerNoteText, fontSize: 12, margin: 0, textAlign: 'center', lineHeight: 1.5 }}>
                      Player? Your invite link is already in your email or SMS.
                    </p>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <div style={{
                    width: 52, height: 52,
                    borderRadius: '50%',
                    background: t.accentBg,
                    border: `2px solid ${t.accent}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 16px',
                    fontSize: 22, color: t.accent,
                  }}>✓</div>
                  <p style={{ color: t.text, fontWeight: 700, fontSize: 16, margin: '0 0 6px' }}>
                    Check your email
                  </p>
                  <p style={{ color: t.textMuted, fontSize: 13, margin: '0 0 20px', lineHeight: 1.6 }}>
                    We sent a magic link to<br/>
                    <span style={{ color: t.text, fontWeight: 600 }}>{email}</span>
                  </p>
                  <button
                    onClick={() => { setSent(false); setEmail('') }}
                    style={{
                      background: 'none', border: 'none',
                      color: t.textMuted, fontSize: 12,
                      cursor: 'pointer', textDecoration: 'underline',
                    }}
                  >
                    Use a different email
                  </button>
                </div>
              )}
            </div>

            <p style={{
              color: t.textSubtle,
              fontSize: 11,
              textAlign: 'center',
              marginTop: 14,
              lineHeight: 1.5,
            }}>
              Works on any device · No app download needed
            </p>
          </div>

        </div>
      </div>

      <footer style={{
        borderTop: `1px solid ${t.border}`,
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span style={{ color: t.textSubtle, fontSize: 12 }}>© 2025 LVFPB</span>
        <span style={{ color: t.textSubtle, fontSize: 12 }}>Las Vegas, NV</span>
      </footer>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        input::placeholder { color: ${t.inputPlaceholder}; }
        input:focus { border-color: ${t.accent} !important; outline: none; }
        * { box-sizing: border-box; }
      `}</style>
    </main>
  )
}
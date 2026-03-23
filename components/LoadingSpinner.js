'use client'
import { useEffect, useState } from 'react'

const MESSAGES = [
  "Dinking in progress...",
  "Warming up the kitchen...",
  "Assigning courts fairly, we promise",
  "Checking your DUPR — no sandbagging!",
  "Third shot drop incoming...",
  "Pickling your data...",
  "Finding you worthy opponents...",
  "The non-volley zone is loading...",
  "Rally scoring your patience...",
  "ATP shot calculating...",
]

export default function LoadingSpinner({ darkMode }) {
  const [msgIndex, setMsgIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex(i => (i + 1) % MESSAGES.length)
    }, 3200)
    return () => clearInterval(interval)
  }, [])

  const d = darkMode
  const accent = d ? '#c8f135' : '#7ab800'
  const accentFaint = d ? '#c8f13544' : '#7ab80044'
  const faceFill = d ? '#1a1a1a' : '#ffffff'
  const throatFill = d ? '#1e1e1e' : '#eeeee8'
  const handleFill = d ? '#2a2a2a' : '#e0e0d8'
  const gripLine = d ? '#3a3a3a' : '#cccccc'
  const buttFill = d ? '#333333' : '#d0d0c8'
  const dotFill = d ? '#252525' : '#ebebeb'
  const innerEdge = d ? '#252525' : '#ebebeb'
  const crossLine = d ? '#222222' : '#f0f0e8'
  const msgColor = d ? '#777777' : '#bbbbbb'
  const ballColor = d ? '#c8f135' : '#7ab800'
  const ballGlow = d ? '#c8f13566' : '#7ab80044'
  const bg = d ? '#111111' : '#f5f5f0'

  return (
    <div style={{
      minHeight: '100vh',
      background: bg,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 32,
      fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      transition: 'background 0.3s',
    }}>

      {/* orbit system */}
      <div style={{
        position: 'relative',
        width: 170, height: 170,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>

        {/* pulse ring */}
        <div style={{
          position: 'absolute',
          width: 156, height: 156,
          borderRadius: '50%',
          border: `1px solid ${accentFaint}`,
          animation: 'pulse-ring 2.4s ease-in-out infinite',
        }}/>

        {/* paddle */}
        <svg width="88" height="142" viewBox="0 0 88 142" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* handle */}
          <rect x="35" y="106" width="18" height="34" rx="9" fill={handleFill}/>
          <line x1="36.5" y1="113" x2="51.5" y2="113" stroke={gripLine} strokeWidth="2" strokeLinecap="round"/>
          <line x1="36.5" y1="119" x2="51.5" y2="119" stroke={gripLine} strokeWidth="2" strokeLinecap="round"/>
          <line x1="36.5" y1="125" x2="51.5" y2="125" stroke={gripLine} strokeWidth="2" strokeLinecap="round"/>
          <line x1="36.5" y1="131" x2="51.5" y2="131" stroke={gripLine} strokeWidth="2" strokeLinecap="round"/>
          {/* butt cap */}
          <rect x="33" y="134" width="22" height="6" rx="3" fill={buttFill}/>
          {/* green stripe down handle */}
          <line x1="44" y1="106" x2="44" y2="140" stroke={accent} strokeWidth="2" strokeLinecap="round" opacity="0.7"/>
          {/* throat */}
          <path d="M35 106 Q31 94 24 86 Q18 80 15 72 L73 72 Q70 80 64 86 Q57 94 53 106 Z" fill={throatFill}/>
          {/* green stripe down throat */}
          <line x1="44" y1="72" x2="44" y2="106" stroke={accent} strokeWidth="2" strokeLinecap="round" opacity="0.7"/>
          {/* paddle face */}
          <rect x="5" y="3" width="78" height="71" rx="18" fill={faceFill}/>
          {/* green outline around face */}
          <rect x="5" y="3" width="78" height="71" rx="18" fill="none" stroke={accent} strokeWidth="2.5"/>
          {/* inner edge */}
          <rect x="9" y="7" width="70" height="63" rx="15" fill="none" stroke={innerEdge} strokeWidth="1"/>
          {/* cross lines */}
          <line x1="44" y1="5" x2="44" y2="72" stroke={crossLine} strokeWidth="0.8"/>
          <line x1="6" y1="38" x2="82" y2="38" stroke={crossLine} strokeWidth="0.8"/>
          {/* LVFPB */}
          <text x="44" y="27" textAnchor="middle" fill={accent} fontSize="9" fontFamily="sans-serif" fontWeight="900" letterSpacing="2" opacity="0.85">LVFPB</text>
          {/* accent lines */}
          <line x1="12" y1="32" x2="28" y2="32" stroke={accent} strokeWidth="1" strokeLinecap="round" opacity="0.45"/>
          <line x1="60" y1="32" x2="76" y2="32" stroke={accent} strokeWidth="1" strokeLinecap="round" opacity="0.45"/>
          {/* dot texture */}
          {[48, 56].map(cy =>
            [20,28,36,44,52,60,68].map(cx =>
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" fill={dotFill}/>
            )
          )}
          {[24,32,40,48,56,64].map(cx =>
            <circle key={`b-${cx}`} cx={cx} cy={64} r="1.5" fill={dotFill}/>
          )}
          {/* subtle center stripe on face */}
          <line x1="44" y1="5" x2="44" y2="71" stroke={accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.2"/>
        </svg>

        {/* orbiting ball */}
        <div style={{
          position: 'absolute',
          width: 15, height: 15,
          borderRadius: '50%',
          background: ballColor,
          boxShadow: `0 0 8px ${ballGlow}`,
          top: '50%', left: '50%',
          marginTop: -7.5, marginLeft: -7.5,
          animation: 'orbit 2.2s linear infinite',
        }}/>
      </div>

      {/* rotating funny message */}
      <p style={{
        color: msgColor,
        fontSize: 13,
        letterSpacing: '0.04em',
        textAlign: 'center',
        maxWidth: 280,
        lineHeight: 1.5,
        margin: 0,
        animation: 'fadeSwap 3.2s ease-in-out infinite',
      }}>
        {MESSAGES[msgIndex]}
      </p>

      <style>{`
        @keyframes orbit {
          from { transform: rotate(0deg) translateX(78px) rotate(0deg); }
          to   { transform: rotate(360deg) translateX(78px) rotate(-360deg); }
        }
        @keyframes pulse-ring {
          0%,100% { transform: scale(0.97); opacity: 0.25; }
          50%     { transform: scale(1.04); opacity: 0.1; }
        }
        @keyframes fadeSwap {
          0%   { opacity: 0; transform: translateY(5px); }
          12%  { opacity: 1; transform: translateY(0); }
          88%  { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-5px); }
        }
      `}</style>
    </div>
  )
}
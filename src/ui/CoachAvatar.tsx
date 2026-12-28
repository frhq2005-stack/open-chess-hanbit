export type CoachMood = 'neutral' | 'thinking' | 'celebrate' | 'alert'

export function CoachAvatar({ mood = 'neutral', size = 48 }: { mood?: CoachMood; size?: number }) {
  const stroke = '#191C33'
  const face = '#FFFCF5'
  const panel = '#262A48'
  const gold = '#FFC93C'
  const blue = '#3560DA'
  // expressions
  const eyeY = mood === 'thinking' ? 20 : mood === 'alert' ? 21 : 20
  const eyeL = mood === 'thinking' ? 16 : 17
  const eyeR = mood === 'thinking' ? 30 : 29
  const browTilt = mood === 'thinking' ? 'M14 16 L20 15' : mood === 'alert' ? 'M14 15 L20 16' : null
  const browTiltR = mood === 'thinking' ? 'M26 15 L32 16' : mood === 'alert' ? 'M26 16 L32 15' : null
  const mouth = mood === 'celebrate'
    ? 'M20 28 Q23 32 26 28'
    : mood === 'alert'
      ? 'M20 30 Q23 28 26 30'
      : mood === 'thinking'
        ? 'M21 29 L25 29'
        : 'M20 28 Q23 30 26 28'
  const sparkle = mood === 'celebrate'
  const alertMark = mood === 'alert'

  return (
    <svg width={size} height={size} viewBox="0 0 46 46" fill="none" role="img" aria-label={`Coach ${mood}`} style={{ flexShrink: 0 }}>
      <defs>
        <filter id="coach-shadow" x="0" y="0" width="46" height="46">
          <feOffset dx="0" dy="1" />
        </filter>
      </defs>
      {/* base shadow */}
      <path d="M10 38h26v3a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-3Z" fill={stroke} opacity="0.18" />
      {/* knight body */}
      <path d="M12 38V18l4-6 4 4 3-10 6 2 3 8 4 4v18H12Z" fill={panel} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
      {/* face plate */}
      <rect x="15" y="17" width="16" height="16" rx="4" fill={face} stroke={stroke} strokeWidth="2.5" />
      {/* ear */}
      <path d="M31 14l4-2 1 5-4 1" fill={gold} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      {/* mane */}
      <path d="M23 6l2 5h-4l2-5Z" fill={gold} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      {/* eyes */}
      {sparkle ? (
        <>
          <path d={`M${eyeL} ${eyeY-2}l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z`} fill={gold} stroke={stroke} strokeWidth="1" />
          <path d={`M${eyeR} ${eyeY-2}l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z`} fill={gold} stroke={stroke} strokeWidth="1" />
        </>
      ) : (
        <>
          <circle cx={eyeL} cy={eyeY} r={mood === 'alert' ? 2.2 : 1.8} fill={stroke} />
          <circle cx={eyeR} cy={eyeY} r={mood === 'alert' ? 2.2 : 1.8} fill={stroke} />
        </>
      )}
      {browTilt && <path d={browTilt} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />}
      {browTiltR && <path d={browTiltR} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />}
      {/* mouth */}
      <path d={mouth} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* collar */}
      <path d="M15 35h16" stroke={gold} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="23" cy="36" r="2.2" fill={blue} stroke={stroke} strokeWidth="1.5" />
      {/* alert badge */}
      {alertMark && <circle cx="35" cy="12" r="4" fill={gold} stroke={stroke} strokeWidth="1.8" />}
      {alertMark && <path d="M35 10v2.5M35 14h.01" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />}
      {/* thinking dots */}
      {mood === 'thinking' && <circle cx="37" cy="11" r="1.5" fill={blue} stroke={stroke} strokeWidth="1" />}
      {mood === 'thinking' && <circle cx="41" cy="8" r="2" fill={blue} stroke={stroke} strokeWidth="1" />}
    </svg>
  )
}

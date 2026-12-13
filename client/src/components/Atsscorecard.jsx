import { useEffect, useRef, useState } from 'react'

// Reusable ATS Score card (independent of the Dashboard).
//
// Props
//   score      – number 0-100
//   status     – optional label override (defaults to getAtsStatus(score))
//   title      – card heading
//   menuItems  – optional [{ label, onSelect }] shown in the "..." menu (menu hidden if empty)
//   className  – extra classes for the outer card

const RING_RADIUS = 90
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export function getAtsStatus(score) {
  if (score >= 80) return 'Excellent'
  if (score >= 60) return 'Good'
  if (score >= 40) return 'Fair'
  return 'Needs Work'
}

export default function ATSScoreCard({
  score,
  status,
  title = 'ATS Score',
  menuItems = [],
  className = '',
}) {
  const hasScore = Number.isFinite(score)
  const clamped = hasScore ? Math.min(100, Math.max(0, Math.round(score))) : 0
  const statusLabel = status ?? (hasScore ? getAtsStatus(clamped) : 'No score yet')

  // animate the ring from its previous value to the new one
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(clamped))
    return () => cancelAnimationFrame(frame)
  }, [clamped])

  // "..." menu
  const menuRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    if (!menuOpen) return undefined
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    const onKeyDown = (event) => event.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  return (
    <section
      aria-label={title}
      className={`relative flex min-h-0 min-w-0 flex-col justify-center gap-3 overflow-y-auto overscroll-contain border-2 border-[#111] bg-[#5fdc98] p-4 shadow-[6px_6px_0_#111] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-7 sm:py-5 max-[1100px]:flex-row max-[1100px]:gap-2 max-[1100px]:p-2 ${className}`}
    >
      {menuItems.length > 0 && (
        <div ref={menuRef} className="absolute right-4 top-3 z-20">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`${title} options`}
            onClick={() => setMenuOpen((open) => !open)}
            className="grid h-8 w-12 place-items-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/30"
          >
            <svg viewBox="0 0 30 8" className="h-2 w-7" aria-hidden="true">
              <circle cx="4" cy="4" r="4" fill="#111" />
              <circle cx="15" cy="4" r="4" fill="#111" />
              <circle cx="26" cy="4" r="4" fill="#111" />
            </svg>
          </button>
          {menuOpen && (
            <ul
              role="menu"
              className="absolute right-0 top-9 w-44 border-2 border-[#111] bg-white shadow-[4px_4px_0_#111]"
            >
              {menuItems.map(({ label, onSelect }) => (
                <li key={label} role="none" className="border-b-2 border-[#111] last:border-b-0">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      onSelect?.()
                    }}
                    className="block w-full px-4 py-2.5 text-left text-sm font-extrabold hover:bg-[#ffe74a] focus-visible:bg-[#ffe74a] focus-visible:outline-none"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* left: title, big number, status pill */}
      <div className="min-w-0">
        <h2 className="text-[clamp(1.2rem,3.8vh,2.125rem)] font-black uppercase leading-none tracking-tight [@media(max-height:520px)]:text-base">
          {title}
        </h2>
        <p className="mt-4 flex items-end font-black leading-none tracking-tight [@media(max-height:520px)]:mt-1">
          <span className="text-[clamp(2.75rem,10vh,5.5rem)] leading-[0.85] [@media(max-height:520px)]:text-3xl">{hasScore ? clamped : '--'}</span>
          {hasScore && <span className="mb-1 text-[clamp(1.5rem,5vh,2.75rem)] [@media(max-height:520px)]:text-base">%</span>}
        </p>
        <p className="mt-2 inline-block w-fit rounded-full bg-[#b290ff] px-5 py-1.5 text-[clamp(0.9rem,3.2vh,1.875rem)] font-black uppercase leading-none [@media(max-height:520px)]:mt-1 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1">
          {statusLabel}
        </p>
      </div>

      {/* right: circular progress */}
      <div className="relative mx-auto h-[clamp(5rem,24vh,13.75rem)] w-[clamp(5rem,24vh,13.75rem)] shrink-0 sm:mx-0 sm:mr-2 max-[1100px]:mr-0 max-[1100px]:h-[clamp(4rem,12vh,7rem)] max-[1100px]:w-[clamp(4rem,12vh,7rem)] [@media(max-height:520px)]:hidden">
        <svg
          viewBox="0 0 220 220"
          className="h-full w-full"
          role="img"
          aria-label={hasScore ? `${title}: ${clamped} percent, ${statusLabel}` : `${title}: not available`}
        >
          <circle cx="110" cy="110" r={RING_RADIUS} fill="none" stroke="#f6f6f6" strokeWidth="20" />
          {/* starts at 12 o'clock and fills counter-clockwise, like the reference */}
          <g transform="translate(110 110) scale(-1 1) rotate(-90)">
            <circle
              r={RING_RADIUS}
              fill="none"
              stroke="#7c5cff"
              strokeWidth="20"
              strokeDasharray={`${(RING_CIRCUMFERENCE * shown) / 100} ${RING_CIRCUMFERENCE}`}
              className="transition-[stroke-dasharray] duration-[900ms] ease-out motion-reduce:transition-none"
            />
          </g>
        </svg>
        <p
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center font-black leading-none tracking-tight"
        >
          <span className="text-[clamp(1.5rem,6vh,3.5rem)]">{hasScore ? clamped : '--'}</span>
          {hasScore && <span className="mt-1 text-[clamp(0.8rem,3vh,1.75rem)]">%</span>}
        </p>
      </div>
    </section>
  )
}

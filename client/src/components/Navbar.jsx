import { Bell, ChevronDown, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import useUserStore from '../stores/userStore.js'

// Red and green displace the two axes towards the center, magnifying the backdrop.
const lensMap = 'data:image/svg+xml,' + encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="x"><stop stop-color="#ff8000"/><stop offset="1" stop-color="#008000"/></linearGradient>
      <linearGradient id="y" x2="0" y2="1"><stop stop-color="#80ff00"/><stop offset="1" stop-color="#800000"/></linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#x)"/>
    <rect width="100" height="100" fill="url(#y)" opacity=".5"/>
  </svg>
`)

export default function Navbar() {
  const user = useUserStore(state => state.userAllData)
  const profileName = user?.fullName || 'Candidate'

  return (
    <nav aria-label="Account" className="layout-navbar sticky top-0 z-30 flex h-14 w-full justify-end text-black">
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true" focusable="false">
        <defs>
          <filter id="navbar-glass-lens" primitiveUnits="objectBoundingBox" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={lensMap} x="0" y="0" width="1" height="1" preserveAspectRatio="xMidYMid slice" result="lensMap" />
            <feDisplacementMap in="SourceGraphic" in2="lensMap" scale=".095" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <div className="ml-auto flex h-full max-w-full min-w-0 items-center justify-end gap-4 whitespace-nowrap pr-6 max-[1100px]:gap-3 max-[1100px]:pr-4 max-[720px]:gap-1 max-[720px]:pr-2">
        <button
          type="button"
          aria-label="Notifications"
          className="relative grid h-10 w-10 shrink-0 place-items-center text-[#111] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/30 max-[720px]:h-8 max-[720px]:w-8"
        >
          <Bell aria-hidden="true" className="h-7 w-7 stroke-[2.2] max-[720px]:h-6 max-[720px]:w-6" />
          <span
            aria-hidden="true"
            className="absolute right-0 top-0 grid h-5 min-w-5 -translate-y-1/4 translate-x-1/4 place-items-center rounded-full border border-[#111] bg-[#b290ff] px-1 text-xs font-black leading-none text-[#111]"
          >
            2
          </span>
        </button>

        <span aria-hidden="true" className="h-7 w-px shrink-0 bg-[#111] max-[720px]:hidden" />

        <Link to="/profile" aria-label="Open your profile" className="flex min-w-0 items-center gap-2.5 max-[1100px]:gap-2 max-[720px]:gap-1">
          <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[#111] bg-[#b290ff] max-[720px]:size-8">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt={`${profileName} avatar`}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound aria-hidden="true" className="h-6 w-6 text-[#111]" />
            )}
          </div>
          <span className="max-w-56 truncate text-base font-bold text-[#111] max-[1100px]:text-sm max-[720px]:sr-only">
            {profileName}
          </span>
          <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-[#111] max-[720px]:h-4 max-[720px]:w-4" />
        </Link>
      </div>
    </nav>
  )
}

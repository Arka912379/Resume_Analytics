import { Bell, ChevronDown, Clock3, Code2, LogOut, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useUserStore from '../stores/userStore.js'

const nameSizeClasses = {
  small: 'text-[clamp(1.4rem,2.2vw,1.8rem)]',
  medium: 'text-[clamp(1.6rem,2.8vw,2.4rem)]',
  large: 'text-[clamp(2rem,3.6vw,3.4rem)]',
}

const defaultSubtitle = 'Track your progress and get interview ready.'

const pageHeadings = [
  {
    paths: ['history', 'oldactivities'],
    title: 'Old Activities',
    subtitle: 'View your past interviews, resume analysis, and score updates.',
  },
  {
    paths: ['interview'],
    title: 'AI Interview',
    subtitle: 'Practice your interview skills and improve your confidence.',
  },
  {
    paths: ['resumeanalysis'],
    title: 'Resume Analysis',
    subtitle: 'Review your resume and find ways to improve it.',
  },
  {
    paths: ['jobdescriptionanalysis', 'jdanalysis', 'analysisresult', 'jobdescriptionresult'],
    title: 'Job Description Analysis',
    subtitle: 'Get detailed insights on your resume and make it stronger.',
  },
  {
    paths: ['jobdescription', 'jd'],
    title: 'Job Description',
    subtitle: 'Get detailed insights on your resume and make it stronger.',
  },
  {
    paths: ['jobfinder', 'jobs'],
    title: 'Job Finder',
    subtitle: '',
    greeting: true,
  },
  {
    paths: ['profile', 'myprofile'],
    title: 'My Profile',
    subtitle: 'Manage your profile and account details.',
  },
]

const compactPath = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

// '/' (dashboard) returns undefined -> "Welcome Back, NAME!"
const getPageHeading = (pathname) => {
  const current = compactPath(pathname)
  if (!current) return undefined
  return pageHeadings.find(({ paths }) => paths.some((path) => current.endsWith(path)))
}

const formatDuration = (totalSeconds) => {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}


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

function GlassLensFilter() {
  return (
    <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden="true" focusable="false">
      <defs>
        <filter id="navbar-glass-lens" primitiveUnits="objectBoundingBox" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={lensMap} x="0" y="0" width="1" height="1" preserveAspectRatio="xMidYMid slice" result="lensMap" />
          <feDisplacementMap in="SourceGraphic" in2="lensMap" scale=".095" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  )
}


function AccountBar({ notificationCount }) {
  const navigate = useNavigate()
  const user = useUserStore((state) => state.userAllData)
  const logout = useUserStore((state) => state.logout)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const profileName = user?.fullName || 'Candidate'

  const handleLogout = async () => {
    setLoggingOut(true)
    setLogoutError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('Could not finish logging out. Please try again.')
      setLoggingOut(false)
    }
  }

  return (
    <nav
      aria-label="Account"
      className="layout-navbar pointer-events-auto relative mr-6 mt-4 flex h-14 min-w-0 shrink-0 items-center gap-3 whitespace-nowrap border-2 border-[#111] bg-white/60 px-3 text-[#111] shadow-[3px_3px_0_#111] backdrop-blur-md max-[1100px]:mr-4 max-[1100px]:gap-2 max-[720px]:mr-2 max-[720px]:gap-1 max-[720px]:px-2"
      style={{ backdropFilter: 'url(#navbar-glass-lens) blur(10px) saturate(1.3)' }}
    >
      <GlassLensFilter />

      {/* <button
        type="button"
        aria-label={notificationCount > 0 ? `Notifications, ${notificationCount} unread` : 'Notifications'}
        className="relative grid h-10 w-10 shrink-0 place-items-center text-[#111] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/30 max-[720px]:h-8 max-[720px]:w-8"
      >
        <Bell aria-hidden="true" className="h-7 w-7 stroke-[2.2] max-[720px]:h-6 max-[720px]:w-6" />
        {notificationCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-0 top-0 grid h-5 min-w-5 -translate-y-1/4 translate-x-1/4 place-items-center rounded-full border border-[#111] bg-[#b290ff] px-1 text-xs font-black leading-none text-[#111]"
          >
            {notificationCount}
          </span>
        )}
      </button> */}

      {/* <span aria-hidden="true" className="h-7 w-px shrink-0 bg-[#111] max-[720px]:hidden" /> */}

      <Link
        to="/profile"
        aria-label="Open your profile"
        className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/30 max-[1100px]:gap-2 max-[720px]:gap-1"
      >
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[#111] bg-[#b290ff] max-[1100px]:size-9 max-[720px]:size-8">
          {user?.imageUrl ? (
            <img src={user.imageUrl} alt={`${profileName} avatar`} className="h-full w-full object-cover" />
          ) : (
            <UserRound aria-hidden="true" className="h-6 w-6 text-[#111]" />
          )}
        </span>
        <span className="max-w-56 truncate text-base font-bold text-[#111] max-[1100px]:text-sm max-[720px]:sr-only">
          {profileName}
        </span>
      </Link>

      <button
        type="button"
        disabled={loggingOut}
        onClick={handleLogout}
        className="inline-flex shrink-0 items-center gap-2 border-2 border-[#111] bg-[#ffd93b] px-3 py-2 text-sm font-bold shadow-[3px_3px_0_#111] transition-[transform,box-shadow,background-color] duration-100 hover:bg-[#ffe979] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-wait disabled:opacity-60 max-[720px]:px-2"
      >
        <LogOut size={16} aria-hidden="true" />
        <span className="max-[720px]:sr-only">{loggingOut ? 'Logging out...' : 'Log out'}</span>
      </button>

      {logoutError && (
        <p
          role="alert"
          className="absolute right-0 top-full mt-2 w-max max-w-xs whitespace-normal border-2 border-[#111] bg-[#ffe1e4] p-2 text-xs font-bold shadow-[3px_3px_0_#111]"
        >
          {logoutError}
        </p>
      )}
    </nav>
  )
}

const Navbar = ({
  variant = 'default',
  eyebrow,
  title,
  subtitle,
  titleAccent,
  rightContent,
  status = 'ready',
  elapsedSeconds = 0,
  interviewTitle = 'Software Developer Interview',
  showStatus = true,
  showDuration = true,
  notificationCount = 2,
  className = '',
}) => {
  const { pathname } = useLocation()
  const user = useUserStore((state) => state.userAllData)
  const pageHeading = getPageHeading(pathname)
  const profileName = user?.fullName || 'Candidate'
  const greetingName = (profileName.trim().split(/\s+/)[0] || 'Candidate').toUpperCase()
  const selectedNameSize = nameSizeClasses.large
  const routeSubtitle = pageHeading ? pageHeading.subtitle : defaultSubtitle

  /* ---------------------------------------------------------------- interview */
  if (variant === 'interview') {
    const duration = formatDuration(elapsedSeconds)
    const statusLabel = status === 'live' ? 'Live' : status === 'ended' ? 'Ended' : 'Not Started'

    return (
      <div className={`flex w-full min-w-0 flex-wrap items-center justify-between gap-3 border-b-2 border-black/20 pb-3 text-[#111] ${className}`}>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-black bg-[#b290ff] shadow-[2px_2px_0_#111]"><Code2 aria-hidden="true" className="h-5 w-5" /></span>
            <h1 className="text-base font-black leading-tight sm:text-lg">{interviewTitle}</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {showStatus && <span className={`inline-flex items-center gap-2 border-2 border-black px-2.5 py-1.5 text-xs font-black shadow-[2px_2px_0_#111] ${status === 'live' ? 'bg-[#d7f8e5]' : 'bg-[#efefef]'}`}>
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full border border-black ${status === 'live' ? 'bg-[#5fdc98]' : 'bg-[#a6a6a6]'}`} />{statusLabel}
          </span>}
          {showDuration && <div className="flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1 shadow-[2px_2px_0_#111]">
            <Clock3 aria-hidden="true" className="h-4 w-4" />
            <span><strong className="block font-mono text-sm leading-none">{duration}</strong><span className="block text-[0.62rem] font-bold leading-tight">Interview Duration</span></span>
          </div>}
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden border-2 border-black bg-[#b290ff]">
              {user?.imageUrl ? <img src={user.imageUrl} alt={`${profileName} avatar`} className="h-full w-full object-cover" /> : <UserRound aria-hidden="true" className="h-5 w-5" />}
            </div>
            <span className="max-w-40 truncate text-xs font-bold sm:text-sm">{profileName}</span>
            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0" />
          </div>
        </div>
      </div>
    )
  }

  /* --------------------------------------------------------------------- page */
  if (variant === 'page') {
    const pageTitle = title || pageHeading?.title || 'Page'
    // a subtitle passed by the page now wins; the heading from the URL is the fallback
    const pageSubtitle = subtitle ?? routeSubtitle

    return (
      <header className={`relative z-20 flex w-full min-w-0 flex-col gap-3 border-b-2 border-black/20 pb-3 text-[#111] sm:flex-row sm:items-center sm:justify-between ${className}`}>
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="mb-1 text-[0.65rem] font-black uppercase tracking-[0.16em] text-[#111]">{eyebrow}</p>}
          <h1 className="text-[clamp(1.55rem,2.35vw,2.1rem)] font-black leading-tight tracking-tight">{pageTitle}</h1>
          {pageSubtitle && <p className="mt-1 max-w-3xl text-sm font-medium leading-snug">{pageSubtitle}</p>}
        </div>
        {rightContent && <div className="w-full shrink-0 sm:w-56 lg:w-60">{rightContent}</div>}
      </header>
    )
  }

  /* ------------------------------------------------------------------ default */
  const headingTitle = title || pageHeading?.title
  const headingSubtitle = subtitle ?? routeSubtitle

  const titleLabel = (
    <p className={`mb-2 w-fit max-w-full border-[3px] border-[#111] bg-[#b290ff] px-3 py-1 ${selectedNameSize} font-black uppercase leading-none tracking-tight text-[#111] shadow-[5px_5px_0_#111]`}>
      {headingTitle}
    </p>
  )

  return (
    <div className={`pointer-events-none relative z-30 flex min-h-[10.5rem] w-full min-w-0 items-start justify-between text-black max-[720px]:min-h-24 ${className}`}>
      <div className="heading mt-5 flex min-w-0 flex-1 items-start pl-6 max-[720px]:mt-2 max-[720px]:pl-3">
        <div className="flex min-w-0 flex-col items-start gap-1">
          {headingTitle ? (
            <>
              {pageHeading?.greeting && !title && (
                <p className="text-[clamp(1.15rem,2vw,1.7rem)] font-black uppercase leading-none tracking-tight">
                  Welcome Back,
                </p>
              )}
              {titleAccent ? (
                <div className="flex items-start gap-3">
                  {titleLabel}
                  {titleAccent}
                </div>
              ) : (
                titleLabel
              )}
            </>
          ) : (
            <>
              <p className="text-[clamp(1.15rem,2vw,1.7rem)] font-black uppercase leading-none tracking-tight">
                Welcome Back,
              </p>
              <p className={`mb-2 w-fit max-w-full whitespace-nowrap border-[3px] border-[#111] bg-[#b290ff] px-3 py-1 ${selectedNameSize} font-black leading-none tracking-tight text-[#111] shadow-[5px_5px_0_#111]`}>
                {greetingName}!
              </p>
            </>
          )}
          {headingSubtitle && (
            <p className="text-[clamp(0.8rem,1vw,1rem)] font-medium leading-snug">
              {headingSubtitle}
            </p>
          )}
        </div>
      </div>

      <AccountBar notificationCount={notificationCount} />
    </div>
  )
}

export default Navbar

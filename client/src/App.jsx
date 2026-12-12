import { Outlet, useLocation } from 'react-router-dom'
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Navbar from './components/Navbar.jsx'
import useUserStore from './stores/userStore.js'

function App() {
  const { pathname } = useLocation()
  const onDashboard = pathname === '/'
  const [interviewStage, setInterviewStage] = useState(null)
  const onInterview = pathname.replace(/\/$/, '') === '/interview'
  const mainRef = useRef(null)

  useEffect(() => {
    let retryAfter = 0
    function recordVisit() {
      const { isAuthenticated, streakValidUntil, refreshStreak } = useUserStore.getState()
      if (document.hidden || !isAuthenticated || Date.now() < Math.max(streakValidUntil || 0, retryAfter)) return
      retryAfter = Date.now() + 60_000
      refreshStreak().catch(() => { /* Retry on subsequent activity. */ })
    }
    recordVisit()
    window.addEventListener('focus', recordVisit)
    document.addEventListener('visibilitychange', recordVisit)
    document.addEventListener('pointerdown', recordVisit, true)
    document.addEventListener('keydown', recordVisit, true)
    document.addEventListener('scroll', recordVisit, true)
    return () => {
      window.removeEventListener('focus', recordVisit)
      document.removeEventListener('visibilitychange', recordVisit)
      document.removeEventListener('pointerdown', recordVisit, true)
      document.removeEventListener('keydown', recordVisit, true)
      document.removeEventListener('scroll', recordVisit, true)
    }
  }, [])

  useLayoutEffect(() => {
    mainRef.current.scrollTop = 0
  }, [pathname])

  return (
    <div className="flex h-dvh w-full min-w-0 items-stretch overflow-hidden">
      {!(onInterview && ['live', 'ended'].includes(interviewStage)) && <Sidebar className="sticky top-0 self-start" />}
      <main ref={mainRef} className={`h-dvh min-w-0 flex-1 overflow-x-hidden ${onDashboard ? 'overflow-y-hidden' : 'overflow-y-auto'} scroll-pt-14`}>
        {!(onInterview && ['ready', 'live'].includes(interviewStage)) && <Navbar />}
        <Suspense fallback={<div>Loading...</div>}>
          <Outlet context={{ setInterviewStage }} />
        </Suspense>
      </main>
    </div>
  )
}

export default App

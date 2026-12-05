import { Outlet, useLocation } from 'react-router-dom'
import { Suspense, useLayoutEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Navbar from './components/Navbar.jsx'

function App() {
  const { pathname } = useLocation()
  const [interviewLocked, setInterviewLocked] = useState(false)
  const mainRef = useRef(null)

  useLayoutEffect(() => {
    mainRef.current.scrollTop = 0
  }, [pathname])

  return (
    <div className="flex h-screen w-full items-start overflow-hidden">
      {!(pathname === '/interview' && interviewLocked) && <Sidebar className="sticky top-0 self-start" />}
      <main ref={mainRef} className="h-screen min-w-0 flex-1 overflow-y-auto scroll-pt-14">
        <Navbar />
        <Suspense fallback={<div>Loading...</div>}>
          <Outlet context={{ setInterviewLocked }} />
        </Suspense>
      </main>
    </div>
  )
}

export default App

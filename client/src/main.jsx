import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import { hasAccountData, requireUser } from './components/ProtectedRoute.js'
import useUserStore, { sessionChanges } from './stores/userStore.js'
import AccountSkeleton, { PendingAccountLayout } from './components/AccountSkeleton.jsx'
import App from './App.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignUpPage from './pages/SignUpPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ForgotPassword from './pages/Forgotpassword.jsx'
import ResumeUpload from './pages/ResumeUpload.jsx'
import History from './pages/History.jsx'
import JDAnalysis from './pages/JDAnalysis.jsx'
import ProfilePage from './pages/Profilepage.jsx'
import InterviewPage from './pages/InterviewPage.jsx'
import JobFinder from './pages/JobFinder.jsx'
import JobDescription from './pages/JobDescription.jsx'

const routes = [
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/signup",
    element: <SignUpPage />,
  },
  {
    id: 'account',
    loader: requireUser,
    hydrateFallbackElement: <AccountSkeleton />,
    shouldRevalidate: ({ nextUrl }) => !hasAccountData(nextUrl.pathname),
    children: [
      { path: '/forgotPassword', element: <ForgotPassword /> },
      
      {
        path: '/',
        element: <App />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'jobFinder', element: <JobFinder /> },
          { path: 'history', element: <History /> },
          { path: 'jdAnalysis', element: <JDAnalysis /> },
          { path: 'jobDescription', element: <JobDescription /> },
          { path: 'jobDescription/history/:historyId', element: <JDAnalysis /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'interview', element: <InterviewPage /> },
          { path: 'resumeUpload', element: <ResumeUpload /> },
        ],
      },
    ],
  },
]

const router = createBrowserRouter([{ element: <PendingAccountLayout />, children: routes }])

// Cookies and Firebase sign-ins are shared across tabs. Discard data from the previous identity.
sessionChanges?.addEventListener('message', () => {
  useUserStore.getState().clearSession()
  if (router.state.matches.some(match => match.route.id === 'account')) window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>
)

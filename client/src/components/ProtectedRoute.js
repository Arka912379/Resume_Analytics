import { replace } from 'react-router-dom'
import useUserStore from '../stores/userStore.js'

const pagePath = (pathname) => pathname.toLowerCase().replace(/\/+$/, '')

const needsUploadRedirect = (user, path) =>
  user?.needsResumeUpload && path !== '/resumeupload' && path !== '/forgotpassword'

export function hasAccountData(pathname) {
  const { userAllData, dashboardMetrics, activityHistory } = useUserStore.getState()
  if (!userAllData) return false
  const path = pagePath(pathname)
  if (needsUploadRedirect(userAllData, path)) return false
  if (path === '') return dashboardMetrics !== null && activityHistory !== null
  if (path === '/history') return activityHistory !== null
  return true
}

// The router waits for this loader before mounting any protected page.
export async function requireUser({ request }) {
  try {
    await useUserStore.getState().fetchUser()
  } catch (error) {
    if (request.signal.aborted) throw error
    const status = error.response?.status
    if (status === 404) return replace('/login?session=missing-profile')
    if (status === 401) return replace('/login')
    return replace('/login?session=unavailable')
  }

  // Load page details only after the server has confirmed the account.
  request.signal.throwIfAborted()
  const path = pagePath(new URL(request.url).pathname)
  const { userAllData, fetchDashboardMetrics, fetchActivityHistory } = useUserStore.getState()
  if (needsUploadRedirect(userAllData, path)) return replace('/resumeUpload')
  try {
    if (path === '') await Promise.all([fetchDashboardMetrics(), fetchActivityHistory()])
    if (path === '/history') await fetchActivityHistory()
    return null
  } catch (error) {
    if (request.signal.aborted) throw error
    if (error.name !== 'AbortError') useUserStore.getState().clearSession()
    return replace(error.response?.status === 401 ? '/login' : '/login?session=unavailable')
  }
}

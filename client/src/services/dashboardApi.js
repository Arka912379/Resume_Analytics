import api from '../api/api.js'

const activityTitles = {
  interview: 'Interview completed',
  resume: 'Resume analyzed',
  jobFinder: 'Job search',
  jobDescriptionAnalysis: 'Job description analyzed',
}

export async function getActivityHistory(signal) {
  const { data } = await api.get('/api/v1/history/getUserHistory', { signal, timeout: 15000 })
  if (!Array.isArray(data.data)) throw new Error('Activity history is unavailable.')
  return data.data
}

async function getMetric(endpoint, field, signal) {
  const { data } = await api.get('/api/v1/dashboard/' + endpoint, { signal, timeout: 15000 })
  const value = data.data?.[field]
  if (value === null && field === 'atsScore') return null
  if (!Number.isFinite(value)) throw new Error('Dashboard information is unavailable.')
  return value
}

export async function getDashboardMetrics(signal) {
  const [atsScore, interviews, averageScore] = await Promise.all([
    getMetric('ats-score', 'atsScore', signal),
    getMetric('interview-count', 'totalInterviews', signal),
    getMetric('average-interview-score', 'averageScore', signal),
  ])
  return { atsScore, interviews, averageScore }
}

export function recentActivity(history) {
  return history.slice(0, 5).map(record => ({
    id: record._id,
    type: record.typeOfHistory,
    title: activityTitles[record.typeOfHistory] || 'Activity recorded',
    timestamp: record.createdAt,
  }))
}

import { Calendar, FileClock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ATSScoreCard from '../components/Atsscorecard.jsx'
import BarsIcon from '../components/BarsIcon.jsx'
import QuickActions from '../components/Quickactions.jsx'
import RecentActivity from '../components/RecentActivity.jsx'
import StatCard from '../components/Statcard.jsx'
import useUserStore from '../stores/userStore.js'
import { recentActivity } from '../services/dashboardApi.js'

const padCount = (value) => String(value).padStart(2, '0')

// dot grid + staircase from the reference (desktop only, purely decorative)
function Decorations() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 right-[260px] hidden h-[85px] w-[125px] bg-[radial-gradient(circle,#111_1.6px,transparent_2px)] [background-size:20px_20px] xl:block"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 233 123"
        className="pointer-events-none absolute -top-[123px] right-0 hidden h-[123px] w-[233px] xl:block"
      >
        <rect x="113" y="0" width="120" height="123" fill="#7c5cff" />
        <rect x="90" y="0" width="23" height="123" fill="#111" />
        <rect x="60" y="31" width="30" height="92" fill="#111" />
        <rect x="30" y="63" width="30" height="60" fill="#111" />
        <rect x="0" y="95" width="30" height="28" fill="#111" />
      </svg>
    </>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const data = useUserStore(state => state.dashboardMetrics)
  const history = useUserStore(state => state.activityHistory)
  const daysActive = useUserStore(state => state.strikeDay)
  if (!data || !history) return null

  const atsMenu = [
    { label: 'Analyze resume', onSelect: () => navigate('/ResumeUpload') },
    { label: 'View history', onSelect: () => navigate('/history') },
    { label: 'Refresh', onSelect: () => window.location.reload() },
  ]

  return (
    <div className="relative isolate flex h-[calc(100dvh-10.5rem)] min-h-0 w-full min-w-0 flex-col overflow-hidden bg-[#f7f7f7] pb-4 text-[#111] max-[720px]:h-[calc(100dvh-6rem)] max-[720px]:pb-2">
      <Decorations />
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1.1fr)_auto_minmax(0,1fr)] gap-4 px-6 sm:px-7 lg:pr-10 max-[1100px]:grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] max-[1100px]:gap-3 max-[1100px]:px-4 max-[720px]:px-2">
        <div className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-4 max-[1100px]:gap-3 max-[450px]:grid-cols-1 max-[450px]:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
          <ATSScoreCard score={data.atsScore} menuItems={atsMenu} />
          <QuickActions />
        </div>

        <div className="grid min-w-0 grid-cols-3 gap-4 max-[1100px]:gap-2">
          <StatCard
            label="Interviews Taken"
            icon={FileClock}
            iconBg="bg-[#8f72f7]"
            color="#7c5cff"
            value={data.interviews}
            formatValue={padCount}
            formatTooltip={(v) => `${v} ${v === 1 ? 'interview' : 'interviews'}`}
          />
          <StatCard
            label="Average Score"
            icon={BarsIcon}
            iconBg="bg-[#ffe74a]"
            color="#f5c800"
            value={data.averageScore}
            formatValue={(v) => `${v}%`}
          />
          <StatCard
            label="Days Active"
            icon={Calendar}
            iconBg="bg-[#8f72f7]"
            color="#7c5cff"
            value={daysActive}
            formatValue={(v) => String(v)}
            formatTooltip={(v) => `${v} ${v === 1 ? 'day' : 'days'}`}
          />
        </div>

        <RecentActivity items={recentActivity(history)} className="min-h-0" />
      </div>
    </div>
  )
}

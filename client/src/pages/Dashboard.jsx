import PageHeading from '../components/PageHeading.jsx'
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
        className="pointer-events-none absolute bottom-5 right-[260px] hidden h-[85px] w-[125px] bg-[radial-gradient(circle,#111_1.6px,transparent_2px)] [background-size:20px_20px] xl:block"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 233 123"
        className="pointer-events-none absolute bottom-0 right-0 hidden h-[123px] w-[233px] xl:block"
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
  const fullName = useUserStore(state => state.userAllData?.fullName)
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
    <div className="isolate min-h-screen w-full min-w-0 overflow-x-clip bg-[#f7f7f7] pb-8 text-[#111]">
      <PageHeading
        eyebrow="Welcome Back,"
        title={`${fullName || 'Candidate'}!`}
        subtitle="Track your progress and get interview ready."
        className="px-4 sm:px-6 xl:pr-[410px]"
      >
        <Decorations />
      </PageHeading>
      <div className="flex flex-col gap-7 px-4 sm:px-6 lg:pr-10">
        <div className="grid gap-7 lg:grid-cols-[1.16fr_1fr]">
          <ATSScoreCard score={data.atsScore} menuItems={atsMenu} />
          <QuickActions />
        </div>

        <div className="grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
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

        <RecentActivity items={recentActivity(history)} />
      </div>
    </div>
  )
}

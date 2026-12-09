import PageHeading from '../components/PageHeading.jsx'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import AnalysisSummaryCard from '../components/AnalysisSummaryCard.jsx'
import AreasToImprove from '../components/AreasToImprove.jsx'
import Suggestions from '../components/Suggestions.jsx'
import WhatsWorkingWell from '../components/WorkingWell.jsx'

import useUserStore from '../stores/userStore.js'
import { getSavedJobAnalysis } from '../services/dashboardApi.js'

const FIRST_PAGE_ROUTE = '/jobDescription'

// fade + slide-up used when the page opens, staggered with `delay` (ms)
function Reveal({ delay = 0, className = '', children }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  )
}

// dot grid + lavender block from the reference (wide screens only)
function Decorations() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-10 top-4 hidden h-[57px] w-[133px] bg-[radial-gradient(circle,#111_1.6px,transparent_2px)] [background-size:19px_19px] xl:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-24 hidden h-[129px] w-[52px] bg-[#b290ff] xl:block"
      />
    </>
  )
}

function AnalysisResults({ data }) {
  return (
    <div className="relative z-10 flex flex-col gap-6 lg:min-h-0 lg:flex-1">
      <Reveal className="shrink-0">
        <AnalysisSummaryCard
          matchScore={data.matchScore}
          company={data.company || 'Company unspecified'}
          role={data.title || data.role || 'Role unspecified'}
          summary={data.summary || 'No summary provided.'}
        />
      </Reveal>

      <Reveal
        delay={120}
        className="grid gap-6 lg:min-h-0 lg:flex-[313_1_0%] lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]"
      >
        <AreasToImprove items={data.missingKeywords ?? data.improvements} />
        <WhatsWorkingWell items={data.matchedKeywords ?? data.strengths} />
      </Reveal>

      <Reveal delay={240} className="flex min-h-0 flex-col lg:flex-[220_1_0%]">
        <Suggestions items={data.suggestions} className="flex-1" />
      </Reveal>
    </div>
  )
}

function SavedAnalysis({ historyId }) {
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getSavedJobAnalysis(historyId, controller.signal).then(result => {
      if (!controller.signal.aborted) setAnalysis(result)
    }).catch(problem => {
      if (!controller.signal.aborted) {
        setError(problem.response?.data?.message || problem.message || 'Could not load this analysis.')
      }
    })
    return () => controller.abort()
  }, [historyId, attempt])

  if (analysis) return <AnalysisResults data={analysis} />
  if (error) {
    return (
      <div className="relative border-2 border-black bg-white p-5 shadow-[6px_6px_0_#111]">
        <p role="alert" className="font-bold">{error}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="button" className="border-2 border-black bg-[#ffe74a] px-3 py-2 font-bold"
            onClick={() => { setError(''); setAttempt(value => value + 1) }}>
            Try again
          </button>
          <Link to="/history" className="font-bold underline">Back to history</Link>
        </div>
      </div>
    )
  }
  return (
    <div role="status" className="relative">
      <span className="sr-only">Loading saved job description analysis.</span>
      <div aria-hidden="true" className="grid gap-6 motion-safe:animate-pulse lg:grid-cols-2">
        <div className="h-40 border-2 border-black bg-[#e6deff] shadow-[6px_6px_0_#111] lg:col-span-2" />
        <div className="h-52 border-2 border-black bg-[#ffe6ec] shadow-[6px_6px_0_#111]" />
        <div className="h-52 border-2 border-black bg-[#e4faf1] shadow-[6px_6px_0_#111]" />
        <div className="h-36 border-2 border-black bg-[#fff6d6] shadow-[6px_6px_0_#111] lg:col-span-2" />
      </div>
    </div>
  )
}

export default function JobDescriptionAnalysis({ analysis, firstPageRoute = FIRST_PAGE_ROUTE }) {
  const { historyId } = useParams()
  const location = useLocation()
  const userId = useUserStore(state => state.userAllData?._id)
  const data = analysis || location.state?.analysis
  if (!historyId && (!data || (!analysis && data.userId !== userId) || !Number.isFinite(data.matchScore))) {
    return <Navigate to={firstPageRoute} replace />
  }

  return (
    <div className="relative isolate flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#f7f7f7] px-4 pb-8 text-[#111] sm:px-6 lg:pr-8">
      <Decorations />
      <PageHeading title="Job Description Analysis" subtitle="Get detailed insights on your resume and make it stronger." className="xl:pr-44" />
      {historyId
        ? <SavedAnalysis key={`${userId}-${historyId}`} historyId={historyId} />
        : <AnalysisResults data={data} />}
    </div>
  )
}

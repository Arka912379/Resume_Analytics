import { useEffect, useRef, useState } from 'react'
import PageHeading from './PageHeading.jsx'
import InterviewMetaCard from './InterviewMetaCard.jsx'
import OverallScoreCard from './OverallScoreCard.jsx'
import RecommendationsCard from './RecommendationsCard.jsx'
import ResultsDecorations from './ResultsDecorations.jsx'
import SkillBreakdownCard from './SkillBreakdownCard.jsx'
import StrengthsCard from './StrengthsCard.jsx'
import WeaknessesCard from './WeaknessesCard.jsx'

// ===========================================================================
// InterviewResults.jsx - the "Interview Results" page.
//
// RESPONSIVE, ONE SCREEN:
//   - wide screens ("fit" mode): the page is exactly one screen high and never
//     scrolls. The boxes stretch to the full width (left edge = heading, right
//     edge = the margin with the decorations) and the whole stage is scaled so
//     every box, including Recommendations, is visible.
//   - narrow / very small windows ("flow" mode): the boxes stack in one or two
//     columns and the page scrolls normally, so text never gets unreadably small.
//
// Each box is its own component in components/interview-results/:
//   InterviewMetaCard, OverallScoreCard, SkillBreakdownCard,
//   StrengthsCard, WeaknessesCard, RecommendationsCard (+ ResultsDecorations)
//
// ===========================================================================
const MIN_STAGE_W = 860 // narrowest stage drawn in "fit" mode
const WIDE_FROM = 820 // from this width on the boxes use the desktop arrangement
const MIN_SCALE = 0.62 // below this the page switches to normal scrolling
const MAX_SCALE = 1.25
const BOTTOM_GAP = 24 // free space kept under the last box

export default function InterviewResults({ results, duration }) {
  const { interview, questions } = results
  const { overallScore, summary, strengths, weaknesses, recommendations } = interview.finalEvaluation
  const interviewDate = new Date(interview.completedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })
  const skills = [
    { label: 'Technical Knowledge', score: interview.finalEvaluation.technicalScore },
    { label: 'Communication', score: interview.finalEvaluation.communicationScore },
    { label: 'Problem Solving', score: interview.finalEvaluation.problemSolvingScore },
    { label: 'Resume Knowledge', score: interview.finalEvaluation.resumeKnowledgeScore },
  ]

  const rootRef = useRef(null)
  const areaRef = useRef(null)
  const stageRef = useRef(null)
  const [layout, setLayout] = useState({ ready: false, mode: 'fit', scale: 1, wide: true, rootH: 0 })

  // Work out how to show the stage: stretch it to the full width, then scale it
  // (height decides the scale) until every box fits under the heading bar.
  useEffect(() => {
    const root = rootRef.current
    const area = areaRef.current
    const stage = stageRef.current
    if (!root || !area || !stage) return undefined

    const update = () => {
      // real, measured space: from the top of the free area to the bottom of the
      // visible window (so anything above the page, e.g. a layout border, is respected)
      const viewportH = document.documentElement.clientHeight || window.innerHeight
      const rootH = Math.max(0, viewportH - Math.max(0, root.getBoundingClientRect().top))
      const areaW = area.clientWidth
      const areaH = viewportH - area.getBoundingClientRect().top - BOTTOM_GAP
      if (areaW <= 0 || areaH <= 0) return

      let next
      if (areaW < MIN_STAGE_W) {
        stage.style.width = ''
        next = { ready: true, mode: 'flow', scale: 1, wide: areaW >= WIDE_FROM, rootH }
      } else {
        const maxByWidth = areaW / MIN_STAGE_W
        // the stage is (areaW / scale) px wide, so its height depends on the scale
        const measure = (scale) => {
          stage.style.width = `${Math.max(MIN_STAGE_W, areaW / scale)}px`
          return stage.offsetHeight
        }

        let scale = Math.min(MAX_SCALE, maxByWidth, 1)
        let height = measure(scale)
        for (let i = 0; i < 8; i += 1) {
          const target = Math.min(MAX_SCALE, maxByWidth, areaH / height)
          if (Math.abs(target - scale) < 0.003) break
          scale = target
          height = measure(scale)
        }
        if (scale * height > areaH + 0.5) {
          scale = areaH / height
          measure(scale)
        }

        if (scale < MIN_SCALE) {
          stage.style.width = ''
          next = { ready: true, mode: 'flow', scale: 1, wide: true, rootH }
        } else {
          next = { ready: true, mode: 'fit', scale, wide: true, rootH }
        }
      }

      setLayout((prev) =>
        prev.ready &&
        prev.mode === next.mode &&
        prev.wide === next.wide &&
        Math.abs(prev.scale - next.scale) < 0.001 &&
        prev.rootH === next.rootH
          ? prev
          : next
      )
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(area)
    observer.observe(stage) // text re-wrapping (fonts loading) changes the stage height
    window.addEventListener('resize', update)
    document.fonts?.ready.then(update)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [results])

  const fit = layout.mode === 'fit'
  const { wide } = layout

  return (
    <div
      ref={rootRef}
      className={`relative isolate flex w-full min-w-0 flex-col bg-white text-[#111] ${
        fit ? 'h-screen overflow-hidden' : 'min-h-screen overflow-x-hidden'
      }`}
      style={fit && layout.rootH ? { height: layout.rootH } : undefined}
    >
      <ResultsDecorations />

      <PageHeading
        title="Interview Results"
        subtitle={summary}
        className="px-5"
      />

      {/* free area under the heading bar; the right margin is kept for the decorations */}
      <div className={`relative z-10 pl-5 pr-5 xl:pr-[76px] ${fit ? 'min-h-0 flex-1' : 'pb-8'}`}>
        <div ref={areaRef} className="relative h-full w-full">
          <div
            ref={stageRef}
            className={`flex flex-col gap-5 pb-2 pr-2 ${fit ? 'absolute left-0 top-0' : 'relative w-full'}`}
            style={
              fit
                ? {
                    transformOrigin: '0 0',
                    transform: `scale(${layout.scale})`,
                    opacity: layout.ready ? 1 : 0,
                  }
                : undefined
            }
          >
            {/* date + duration (with the dot grid beside it) */}
            <div className={`flex items-center gap-4 ${wide ? 'justify-end' : 'justify-start'}`}>
              {wide && (
                <span
                  aria-hidden="true"
                  className="h-[76px] w-[86px] shrink-0 bg-[radial-gradient(circle,#111_2px,transparent_2.6px)] [background-size:19px_19px]"
                />
              )}
              <InterviewMetaCard date={interviewDate} duration={duration} />
            </div>

            {/* overall score + skill breakdown */}
            <div
              className={`grid gap-[18px] ${
                wide ? 'grid-cols-[minmax(240px,22.5%)_minmax(0,1fr)]' : 'grid-cols-1'
              }`}
            >
              <OverallScoreCard score={overallScore} />
              <SkillBreakdownCard skills={skills} compact={!wide} />
            </div>

            {/* strengths + weaknesses */}
            <div className={`grid gap-5 ${wide ? 'grid-cols-[minmax(0,49fr)_minmax(0,51fr)]' : 'grid-cols-1'}`}>
              <StrengthsCard items={strengths} />
              <WeaknessesCard items={weaknesses} />
            </div>

            <RecommendationsCard items={recommendations} />
            <details className="border-2 border-black bg-white p-4">
              <summary className="cursor-pointer font-bold">Question review · {interview.questionsAsked} asked · {interview.questionsSkipped} skipped</summary>
              <ol className="mt-3 divide-y divide-black/20">
                {questions.map(q => (
                  <li key={q._id} className="space-y-1 py-3">
                    <h3 className="font-bold">{q.number}. {q.simplifiedQuestion}</h3>
                    <p className="text-sm capitalize">{q.section} · {q.difficulty} · {q.status}</p>
                    {q.answer && <p>{q.answer}</p>}
                    {q.evaluation?.score != null && <>
                      <p>Score {q.evaluation.score}/100 · Relevance {q.evaluation.relevance}/10 · Technical accuracy {q.evaluation.technicalAccuracy}/10 · Clarity {q.evaluation.clarity}/10</p>
                      {q.evaluation.strengths?.length > 0 && <p><strong>Strengths</strong> — {q.evaluation.strengths.join(' · ')}</p>}
                      {q.evaluation.weaknesses?.length > 0 && <p><strong>Weaknesses</strong> — {q.evaluation.weaknesses.join(' · ')}</p>}
                      {q.evaluation.missingPoints?.length > 0 && <p><strong>Missing points</strong> — {q.evaluation.missingPoints.join(' · ')}</p>}
                      {q.evaluation.followUpNeeded && <p>Follow-up recommended.</p>}
                    </>}
                  </li>
                ))}
              </ol>
            </details>
          </div>
        </div>
      </div>
    </div>
  )
}

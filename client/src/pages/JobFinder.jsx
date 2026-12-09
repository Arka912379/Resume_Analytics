import PageHeading from '../components/PageHeading.jsx'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Calendar,
  ChevronDown,
  ExternalLink,
  GraduationCap,
  MapPin,
  UserRound,
  X,
} from 'lucide-react'

import useJobFinderStore from '../stores/jobFinderStore.js'
import useUserStore from '../stores/userStore.js'

function CodeSlashIcon({ className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
      <line x1="14" y1="4" x2="10" y2="20" />
    </svg>
  )
}

const CHIP_TONES = ['bg-[#b290ff]', 'bg-[#ffe74a]'] // lavender, yellow, alternating like the reference
const bannerClass = 'flex flex-col gap-5 border-2 border-[#111] bg-[#5fdc98] p-5 shadow-[10px_10px_0_#111] sm:flex-row sm:items-stretch sm:gap-0 sm:p-6'
const avatarClass = 'grid h-28 w-28 place-items-center overflow-hidden rounded-full border-[3px] border-[#111] bg-[#b290ff] sm:h-32 sm:w-32 lg:h-[clamp(7rem,9vw,9.5rem)] lg:w-[clamp(7rem,9vw,9.5rem)]'
const cardClass = 'flex w-full flex-col border-2 border-[#111] bg-white p-5 shadow-[8px_8px_0_#111] sm:p-6'
const jobsGridClass = 'grid grid-cols-1 gap-[21px] lg:grid-cols-2'

function JobFinderSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Finding jobs that match your resume.</span>
      <div aria-hidden="true" className="flex flex-col gap-10 lg:gap-12">
        <div className={bannerClass}>
          <div className="flex shrink-0 items-center justify-center sm:pr-6">
            <div className={avatarClass}>
              <UserRound className="size-1/2 text-black/20 motion-safe:animate-pulse" />
            </div>
          </div>
          <div className="hidden w-0.5 shrink-0 bg-[#111] sm:block" />
          <div className="min-w-0 flex-1 sm:pl-6">
            <div className="flex flex-wrap gap-3 motion-safe:animate-pulse">
              <div className="h-9 w-24 rounded-full bg-[#b290ff] sm:h-10" />
              <div className="h-9 w-36 rounded-full bg-[#ffe74a] sm:h-10" />
              <div className="h-9 w-32 rounded-full bg-[#b290ff] sm:h-10" />
            </div>
            <div className="mt-4 space-y-2 motion-safe:animate-pulse">
              <div className="h-4 w-11/12 rounded bg-black/15" />
              <div className="h-4 w-2/3 rounded bg-black/15" />
            </div>
          </div>
        </div>
        <div className={`${jobsGridClass} pb-2 pr-2 pt-1`}>
          {[0, 1, 2, 3].map(index => (
            <div key={index} className={cardClass}>
              <div className="motion-safe:animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="size-16 shrink-0 rounded-lg bg-[#ded1ff] sm:size-[72px]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-5 w-4/5 rounded bg-black/15" />
                    <div className="h-3 w-3/5 rounded bg-black/10" />
                  </div>
                </div>
                <div className="mt-5 space-y-2">
                  <div className="h-4 rounded bg-black/10" />
                  <div className="h-4 w-4/5 rounded bg-black/10" />
                  <div className="h-4 w-11/12 rounded bg-black/10" />
                </div>
                <div className="mt-4 h-4 w-20 rounded bg-[#ded1ff]" />
                <div className="mt-5 h-12 border-2 border-black/20 bg-[#e5dbff] shadow-[6px_6px_0_#dedade]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ProfileSummaryBanner({ profile, avatarUrl, className = '' }) {
  const years = profile.yearsOfExperience
  const chips = [
    { label: profile.experienceLevel, icon: GraduationCap },
    { label: Number.isFinite(years) ? `${years} ${years === 1 ? 'year' : 'years'} of experience` : null, icon: Calendar },
    ...(profile.developerTypes || []).map((role) => ({ label: role, icon: CodeSlashIcon })),
  ].filter((chip) => chip.label)

  const photo = avatarUrl

  return (
    <section
      aria-label="Your profile summary"
      className={`${bannerClass} ${className}`}
    >
      <div className="flex shrink-0 items-center justify-center sm:pr-6">
        <div className={avatarClass}>
          {photo ? (
            <img src={photo} alt="Your profile" className="h-full w-full object-cover" />
          ) : (
            <UserRound aria-hidden="true" className="h-1/2 w-1/2 text-[#111]" />
          )}
        </div>
      </div>

      <span aria-hidden="true" className="hidden w-0.5 shrink-0 bg-[#111] sm:block" />

      <div className="min-w-0 flex-1 sm:pl-6">
        <ul className="flex flex-wrap gap-3">
          {chips.map(({ label, icon: Icon }, index) => (
            <li
              key={`${label}-${index}`}
              className={`flex items-center gap-2.5 rounded-full px-4 py-1.5 text-base font-extrabold leading-tight tracking-tight sm:px-5 sm:py-2 sm:text-lg lg:text-[clamp(1rem,1.6vw,1.625rem)] ${CHIP_TONES[index % CHIP_TONES.length]}`}
            >
              <Icon aria-hidden="true" className="h-6 w-6 shrink-0 stroke-[2.5] lg:h-7 lg:w-7" />
              {label}
            </li>
          ))}
        </ul>

        <p className="mt-3 text-base leading-snug sm:text-lg lg:text-[clamp(1rem,1.5vw,1.5rem)]">
          <span className="font-extrabold text-[#6b2bf0]">Resume Summary:</span>{' '}
          <span aria-hidden="true">|</span> {profile.profileSummary}
        </p>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// 3. JobCard  (one job recommendation)
// ---------------------------------------------------------------------------
// Coloured square with the company letter (also used in the details dialog)
function JobLogo({ company, className = 'h-[72px] w-[72px] text-[40px]' }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-lg bg-[#7b2ff0] font-extrabold leading-none text-white ${className}`}
    >
      {company?.trim()[0]?.toUpperCase() || '?'}
    </span>
  )
}

const LABEL = 'font-extrabold text-[#6b2bf0]'
const BODY = 'text-sm leading-snug tracking-tight sm:text-base lg:text-[clamp(0.875rem,1.2vw,1.25rem)]'

function JobCard({ job, onReadMore }) {
  return (
    <article className={cardClass}>
      <div className="flex items-center gap-4">
        <JobLogo company={job.company} className="h-16 w-16 text-4xl sm:h-[72px] sm:w-[72px] sm:text-[40px]" />
        <div className="min-w-0">
          <h3 className="text-base font-extrabold leading-tight tracking-tight sm:text-lg lg:text-[clamp(1rem,1.35vw,1.375rem)]">
            {job.title}
          </h3>
          <p className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 ${BODY}`}>
            <span>{job.company || 'Company unspecified'}</span>
            <span aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 stroke-[2.5]" />
              {job.location || 'Location unspecified'}
            </span>
          </p>
        </div>
      </div>

      <p className={`mt-5 line-clamp-3 ${BODY}`}>
        <span className={LABEL}>Match Reason:</span> {job.matchReason || 'No match explanation provided.'}
      </p>
      <p className={`mt-2 line-clamp-2 ${BODY}`}>
        <span className={LABEL}>Job Description:</span> {job.description || 'See the listing for details.'}
      </p>

      <button
        type="button"
        onClick={() => onReadMore(job)}
        aria-haspopup="dialog"
        aria-label={`Read more about ${job.title} ${job.company ? 'at ' + job.company : ''}`}
        className={`mt-3 inline-flex w-fit items-center gap-1.5 font-extrabold text-[#6b2bf0] hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6b2bf0]/40 ${BODY}`}
      >
        Read More
        <ChevronDown aria-hidden="true" className="h-5 w-5 stroke-[3]" />
      </button>

      {job.applyUrl && (
        <div className="mt-auto pt-5">
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Apply for ${job.title} ${job.company ? 'at ' + job.company : ''} (opens in a new tab)`}
            className="flex w-full items-center justify-center gap-3 border-2 border-[#111] bg-[#6b2bf0] py-2.5 text-2xl font-extrabold tracking-tight text-white shadow-[6px_6px_0_#111] transition-[transform,box-shadow] duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#111] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/40 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none lg:text-[clamp(1.25rem,2vw,2rem)]"
          >
            Apply
            <ExternalLink aria-hidden="true" className="h-6 w-6 stroke-[2.5]" />
          </a>
        </div>
      )}
    </article>
  )
}

// ---------------------------------------------------------------------------
// 4. JobDetailsModal  (expanded job, light blurred background)
// ---------------------------------------------------------------------------
// Expanded view of one job. It opens over the page with a light blurred
// background (rendered in a portal so it also covers the sidebar and navbar).
// Closes with the X button, the Escape key, or a click on the blurred area.

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function Section({ title, children }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-lg font-black uppercase leading-none tracking-tight text-[#6b2bf0]">{title}</h3>
      {children}
    </section>
  )
}

function JobDetailsModal({ job, onClose }) {
  const dialogRef = useRef(null)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    const frame = requestAnimationFrame(() => setEntered(true))
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [])

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return

    // keep keyboard focus inside the dialog
    const items = dialogRef.current?.querySelectorAll(FOCUSABLE)
    if (!items?.length) return
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === dialogRef.current)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      onKeyDown={handleKeyDown}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-white/30 p-4 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-details-title"
        tabIndex={-1}
        className={`flex max-h-[90vh] w-full max-w-3xl flex-col border-2 border-[#111] bg-white text-[#111] shadow-[10px_10px_0_#111] outline-none transition-[transform,opacity] duration-200 motion-reduce:transition-none ${
          entered ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        {/* header */}
        <header className="flex items-start gap-4 border-b-2 border-[#111] bg-[#5fdc98] p-5">
          <JobLogo company={job.company} className="h-16 w-16 text-4xl sm:h-[72px] sm:w-[72px] sm:text-[40px]" />
          <div className="min-w-0 flex-1">
            <h2 id="job-details-title" className="text-xl font-black leading-tight tracking-tight sm:text-2xl">
              {job.title}
            </h2>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-base font-semibold">
              <span>{job.company || 'Company unspecified'}</span>
              <span aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="h-4 w-4 stroke-[2.5]" />
                {job.location || 'Location unspecified'}
              </span>
            </p>
            {job.postedAgo && <p className="mt-1 text-sm">{job.postedAgo}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job details"
            className="grid h-10 w-10 shrink-0 place-items-center border-2 border-[#111] bg-white transition-colors hover:bg-[#ffe74a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/40"
          >
            <X aria-hidden="true" className="h-6 w-6 stroke-[3]" />
          </button>
        </header>

        {/* scrollable details */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-color:#111_#efefef] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:bg-[#111] [&::-webkit-scrollbar-track]:bg-[#efefef] sm:p-6">
          {Number.isFinite(job.matchPercentage) && (
            <span className="rounded-full bg-[#b290ff] px-4 py-1.5 font-bold">{job.matchPercentage}% match</span>
          )}

          <Section title="Match Reason">
            <p className="text-base leading-snug">{job.matchReason || 'No match explanation provided.'}</p>
          </Section>

          <Section title="Job Description">
            <p className="text-base leading-snug">{job.description || 'See the listing for details.'}</p>
          </Section>

        </div>

        {/* footer */}
        {job.applyUrl && (
          <footer className="border-t-2 border-[#111] p-5">
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Apply for ${job.title} ${job.company ? 'at ' + job.company : ''} (opens in a new tab)`}
              className="flex w-full items-center justify-center gap-3 border-2 border-[#111] bg-[#6b2bf0] py-3 text-2xl font-extrabold tracking-tight text-white shadow-[6px_6px_0_#111] transition-[transform,box-shadow] duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#111] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/40 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              Apply
              <ExternalLink aria-hidden="true" className="h-6 w-6 stroke-[2.5]" />
            </a>
          </footer>
        )}
      </div>
    </div>,
    document.body
  )
}

// ---------------------------------------------------------------------------
// 5. Page
// ---------------------------------------------------------------------------
// dot grid + staircase from the reference (desktop only, purely decorative)
// They sit at the top of the page and scroll away with it.
function Decorations() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[24%] top-3 hidden h-[110px] w-[170px] bg-[radial-gradient(circle,#111_1.8px,transparent_2.2px)] [background-size:20px_20px] 2xl:block"
      />
      {/* the lavender block continues behind the banner and shows past its right edge */}
      <svg
        aria-hidden="true"
        viewBox="0 0 170 113"
        className="pointer-events-none absolute right-0 top-6 hidden h-[113px] w-[170px] xl:block"
      >
        <rect x="73" y="0" width="97" height="113" fill="#b290ff" />
        <rect x="67" y="0" width="6" height="67" fill="#111" />
        <rect x="33" y="20" width="34" height="47" fill="#111" />
        <rect x="0" y="45" width="33" height="22" fill="#111" />
      </svg>
    </>
  )
}

// The whole page scrolls as one piece: there is no fixed height and no inner
// scroll area. (overflow-x-clip only hides sideways overflow of the decorations,
// it does not create a scroll container.)
export default function JobFinder() {
  const { jobResults, loading, error, findJobs } = useJobFinderStore()
  const avatarUrl = useUserStore(state => state.userAllData?.imageUrl)
  const [selectedJob, setSelectedJob] = useState(null)

  useEffect(() => {
    findJobs()
  }, [findJobs])


  return (
    <div className="relative isolate flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-[#f7f7f7] px-4 pb-12 text-[#111] sm:px-6">
      <Decorations />
      <PageHeading eyebrow="Welcome Back," title="Job Finder" />

      <div className="relative z-10 flex flex-col gap-10 lg:gap-12">
        {!jobResults && !error && <JobFinderSkeleton />}
        {jobResults && loading && <span role="status" className="sr-only">Refreshing job recommendations.</span>}
        {error && (
          <div role="alert" className="border-2 border-black bg-white p-5 shadow-[5px_5px_0_#111]">
            <p>{error}</p>
            <button type="button" onClick={findJobs} className="mt-3 border-2 border-black bg-[#ffe74a] px-4 py-2 font-bold">
              Try again
            </button>
          </div>
        )}
        {jobResults && (
          <>
            <ProfileSummaryBanner profile={jobResults} avatarUrl={avatarUrl} />
            <section aria-label="Job recommendations" className="pb-2 pr-2 pt-1">
              {jobResults.jobs.length === 0 ? (
                <p className="border-2 border-[#111] bg-white p-6 text-center font-bold shadow-[8px_8px_0_#111]">
                  No matching jobs found.
                </p>
              ) : (
                <ul className={jobsGridClass}>
                  {jobResults.jobs.map(job => (
                    <li key={job._id || job.url} className="flex">
                      <JobCard job={job} onReadMore={setSelectedJob} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>

      {selectedJob && <JobDetailsModal job={selectedJob} onClose={() => setSelectedJob(null)} />}
    </div>
  )
}

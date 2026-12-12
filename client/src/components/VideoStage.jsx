import { useEffect, useState } from 'react'
import { Maximize, Video } from 'lucide-react'
import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision'
import AiInterviewerCard from './AiInterviewerCard.jsx'

// Counts the faces in the live camera preview and tells you when more than one person
// is on screen. Runs fully in the browser (MediaPipe face detector) - no video leaves it.
// To avoid false alarms the warning only turns on after a few checks in a row see more
// than one face, and it stays on for a moment after the extra person leaves.

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'

const CHECK_EVERY_MS = 300 // ~3 checks per second is plenty and light on the CPU
const TRIGGER_CHECKS = 3 // checks in a row with 2+ faces before the warning shows (~1 second)
const CLEAR_AFTER_MS = 2500 // keep the warning this long after the extra person is gone
const MIN_CONFIDENCE = 0.4 // lower = also catches half-visible faces at the edge of the frame

// Turns raw face counts into a steady "multiple people" yes/no.
function createMultiPersonTracker() {
  let streak = 0
  let lastMultiple = -Infinity
  return (faceCount, now) => {
    streak = faceCount > 1 ? streak + 1 : 0
    if (streak >= TRIGGER_CHECKS) lastMultiple = now
    return now - lastMultiple < CLEAR_AFTER_MS
  }
}

// The detector is heavy to create, so it is built once and shared.
let detectorPromise
function loadDetector() {
  if (!detectorPromise) {
    detectorPromise = FilesetResolver.forVisionTasks(WASM_URL)
      .then(async (fileset) => {
        const create = (delegate) =>
          FaceDetector.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate },
            runningMode: 'VIDEO',
            minDetectionConfidence: MIN_CONFIDENCE,
          })
        try {
          return await create('GPU')
        } catch {
          return create('CPU') // some machines have no usable GPU path
        }
      })
      .catch((error) => {
        detectorPromise = undefined // allow a retry next time
        throw error
      })
  }
  return detectorPromise
}

const IDLE = { faceCount: 0, multiple: false, failed: false }

function useMultiPersonDetection(videoRef, enabled) {
  const [state, setState] = useState(IDLE)

  useEffect(() => {
    if (!enabled) {
      setState((prev) => (prev === IDLE ? prev : IDLE))
      return undefined
    }

    let cancelled = false
    let timer
    let lastVideoTime = -1
    const track = createMultiPersonTracker()

    loadDetector()
      .then((detector) => {
        if (cancelled) return
        const check = () => {
          const video = videoRef.current
          // only look at a frame if the video really moved on since the last check
          if (video && video.readyState >= 2 && video.videoWidth > 0 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime
            try {
              const now = performance.now()
              const faceCount = detector.detectForVideo(video, now).detections.length
              const multiple = track(faceCount, now)
              setState((prev) =>
                prev.faceCount === faceCount && prev.multiple === multiple ? prev : { faceCount, multiple, failed: false },
              )
            } catch {
              // a single bad frame is not worth reporting
            }
          }
          timer = setTimeout(check, CHECK_EVERY_MS)
        }
        check()
      })
      .catch(() => {
        // model could not be loaded (offline, blocked host...): stay quiet, the interview goes on
        if (!cancelled) setState({ faceCount: 0, multiple: false, failed: true })
      })

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [enabled, videoRef])

  return state
}

// Big camera frame of the interview session.
// frameRef / videoRef come from the page (fullscreen target + srcObject attach).
// Props: stage, stream, cameraActive, previewLoading, cameraError, onRetry, onToggleFullscreen

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6 md:h-7 md:w-7">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  )
}

export default function VideoStage({
  frameRef,
  videoRef,
  stage,
  stream,
  cameraActive,
  previewLoading,
  cameraError,
  onRetry,
  onToggleFullscreen,
}) {
  // watch the camera for extra people only while the interview is live
  const { multiple } = useMultiPersonDetection(videoRef, stage === 'live' && cameraActive)
  const showWarning = stage === 'live' && cameraActive && multiple

  return (
    <div className="mx-auto w-full md:min-h-0 md:flex-1 md:w-[89%]">
      <div
        ref={frameRef}
        className="relative aspect-video w-full overflow-hidden border-4 border-[#111] bg-[#242533] shadow-[6px_6px_0_#111] md:aspect-auto md:h-full"
      >
        {cameraActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            aria-label="Your live camera preview"
            className="h-full w-full -scale-x-100 object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[#252536] text-center text-white">
            <div className="max-w-sm px-4">
              <Video aria-hidden="true" className="mx-auto h-10 w-10" />
              <p className="mt-2 font-bold">
                {stage === 'guidelines'
                  ? 'Camera preview will start after you acknowledge the guidelines.'
                  : previewLoading
                    ? 'Starting your camera preview...'
                    : 'Camera preview is not available yet.'}
              </p>
              {cameraError && (
                <p className="mt-2 text-sm font-semibold text-[#ffe1e4]" role="alert">
                  {cameraError}
                </p>
              )}
              {stage === 'ready' && (
                <button
                  type="button"
                  disabled={previewLoading}
                  onClick={onRetry}
                  className="mt-4 border-2 border-[#111] bg-[#b290ff] px-4 py-2 font-black text-[#111] shadow-[3px_3px_0_#111] disabled:opacity-60"
                >
                  {previewLoading ? 'Starting Camera...' : 'Retry Camera Preview'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* red outline around the whole frame while more than one person is visible */}
        {showWarning && <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 border-4 border-[#ff5a5f]" />}

        {/* "You" tag */}
        <div className="absolute left-3 top-3 inline-flex items-center gap-2.5 border-2 border-[#111] bg-[#ffd93b] px-3 py-1 text-base font-bold leading-tight text-[#111] sm:left-5 sm:top-5 md:left-8 md:top-7 md:px-4 md:py-1.5 md:text-xl">
          You
          {cameraActive && (
            <span aria-label="Camera active" className="h-3.5 w-3.5 rounded-full bg-[#22c55e] md:h-[18px] md:w-[18px]" />
          )}
        </div>

        {/* multiple people warning (small and left-aligned on phones so it clears the AI card) */}
        {showWarning && (
          <div
            role="alert"
            aria-live="assertive"
            className="absolute left-3 top-14 z-20 flex w-[calc(100%-9rem)] items-center gap-2 border-2 border-[#111] bg-[#ff5a5f] px-3 py-1.5 text-[#111] shadow-[3px_3px_0_#111] sm:left-1/2 sm:top-20 sm:w-[calc(100%-2rem)] sm:max-w-[32rem] sm:-translate-x-1/2 sm:gap-3 sm:px-4 sm:py-2.5 sm:shadow-[4px_4px_0_#111] md:top-7 md:w-[calc(100%-20rem)]"
          >
            <WarningIcon />
            <p className="text-xs font-bold leading-snug sm:text-sm md:text-base">
              <span className="sm:hidden">More than one person detected.</span>
              <span className="hidden sm:inline">More than one person is visible. Please make sure only you are in the camera frame.</span>
            </p>
          </div>
        )}

        {/* fullscreen */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label="Enter or exit fullscreen"
          className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-lg border-2 border-[#2b2b33] bg-[#3a3a42] text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 sm:right-5 sm:top-5 md:right-8 md:top-7 md:h-[54px] md:w-[54px]"
        >
          <Maximize aria-hidden="true" className="h-5 w-5 md:h-7 md:w-7" />
        </button>

        {stage === 'live' && <AiInterviewerCard stream={stream} className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 md:bottom-7 md:right-8" />}
      </div>
    </div>
  )
}
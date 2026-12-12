import { useEffect, useRef } from 'react'

// The AI orb: a round sky with deep blue on top, soft wispy cloud below and a blurry,
// drifting cloud edge (rebuilt from the reference video).
//
// It reacts to BOTH sides of the conversation:
//   - INPUT  (your voice, from the microphone):  the orb zooms in and out with how loud you speak.
//   - OUTPUT (the AI interviewer's voice):        the orb zooms in and out with the AI's voice too,
//                                                  and the clouds glide faster while it talks.
//   - Silence: the orb rests slightly smaller, breathes a little, and the clouds drift slowly.
// The zoom follows words (not single syllables) and the clouds only follow "AI talking or not",
// both through smooth envelopes, so nothing vibrates.
//
// Props
//   stream     - the live MediaStream with the microphone track (your voice)
//   aiAudio    - the AI's voice, any ONE of: an <audio>/<video> element, a ref to one, or a MediaStream
//   aiSpeaking - true while the AI is talking. Use it when the voice has no audio you can hand over
//                (for example window.speechSynthesis). It is also fine to pass it together with aiAudio.
//
// Audio is only measured (Web Audio AnalyserNode). An element given as aiAudio is routed through the
// audio context and stays connected to the speakers, so it keeps sounding exactly as before.

// ---- tuning (loudness is RMS, 0..1) --------------------------------------------------
const NOISE_FLOOR = 0.008 // quieter than this counts as silence (room noise)
const FULL_SCALE = 0.06 // this much above the floor counts as "full voice"
const PEAK_FALL = 0.45 // seconds: how slowly the loudness peak falls, so the orb follows words, not single syllables

const REST_SCALE = 0.94 // size of the orb when nobody speaks (voice then zooms it IN from here)
const SWELL = 0.2 // how much YOUR voice zooms the orb at full volume (0.2 = +20 %)
const AI_SWELL = 0.16 // how much the AI's voice zooms the orb at full volume
const MIC_UP = 0.1 // seconds: how quickly the zoom follows your voice up
const MIC_DOWN = 0.5 // seconds: how slowly it zooms back out
const AI_ZOOM_UP = 0.12 // seconds: same for the AI's voice
const AI_ZOOM_DOWN = 0.55
const ZOOM_SMOOTH = 0.14 // seconds: final smoothing of the size itself (removes the 4-per-second flutter)
const BREATHE = 0.02 // size of the idle breathing

const CLOUD_UP = 0.9 // seconds: how slowly the clouds wake up when the AI speaks
const CLOUD_DOWN = 1.8 // seconds: how slowly they calm down (pauses between words never change their speed)
const RATE_IDLE = 0.15 // cloud speed in silence (1 = the speed in the reference video)
const RATE_ACTIVE = 0.5 // cloud speed while the AI speaks
const RES = 128 // cloud buffer size in pixels (soft clouds, so this is plenty)

const N = 256
const LATTICE = (() => {
  const a = new Float32Array(N * N)
  let s = 1234567
  for (let i = 0; i < a.length; i += 1) {
    s = (s * 1664525 + 1013904223) >>> 0
    a[i] = s / 4294967296
  }
  return a
})()

// smooth 2D value noise, 0..1
function noise(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const x0 = xi & 255
  const x1 = (xi + 1) & 255
  const y0 = (yi & 255) * N
  const y1 = ((yi + 1) & 255) * N
  const a = LATTICE[y0 + x0]
  const b = LATTICE[y0 + x1]
  const c = LATTICE[y1 + x0]
  const d = LATTICE[y1 + x1]
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

const DRIFT = [
  [0.9, 0.3],
  [-0.6, 0.5],
  [0.4, -0.7],
  [-0.8, -0.4],
]

// layered noise that slowly evolves with time t, 0..1
function fbm(x, y, t, octaves) {
  let sum = 0
  let norm = 0
  let amp = 0.5
  let f = 1
  for (let o = 0; o < octaves; o += 1) {
    sum += amp * noise(x * f + t * DRIFT[o][0], y * f + t * DRIFT[o][1])
    norm += amp
    amp *= 0.5
    f *= 2.1
  }
  return sum / norm
}

function smooth(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// where the cloud edge sits at animation time T (T runs in seconds at video speed):
// level = height of the edge, tilt = diagonal lean, arch = bend. Matches the reference,
// where the edge wanders between roughly 10 % and 60 % of the orb's height.
function skyParams(T) {
  return {
    level: 0.36 + 0.16 * Math.sin(T * 0.7 + 0.5) + 0.07 * Math.sin(T * 1.46 + 1.7) + 0.03 * Math.sin(T * 2.7),
    tilt: 0.34 * Math.sin(T * 0.82 + 2) + 0.12 * Math.sin(T * 1.9),
    arch: 0.1 * Math.sin(T * 0.55 + 4),
  }
}

// Fills `data` (RGBA, res x res) with the sky at animation time T.
function renderClouds(data, res, T) {
  const { level, tilt, arch } = skyParams(T)
  let p = 0
  for (let j = 0; j < res; j += 1) {
    const y = (j + 0.5) / res
    for (let i = 0; i < res; i += 1) {
      const x = (i + 0.5) / res
      const cx = x - 0.5

      // slow warping, then fine wispy streaks on top of it
      const wx = fbm(x * 1.5 + 3.1, y * 2.2, T * 0.3, 2) - 0.5
      const wy = fbm(x * 1.5 + 7.7, y * 2.2 + 5.3, T * 0.26, 2) - 0.5
      const wisp = fbm(x * 3 + wx * 1.1, y * 5.5 + wy * 1.4, T * 0.18, 4)

      // signed distance below the cloud edge (negative = in the blue sky)
      const edge = level + tilt * cx - arch * (1 - 4 * cx * cx)
      const d = y - edge + wy * 0.45 + (wisp - 0.5) * 0.22

      // blue sky: deep on top, lighter and hazier towards the edge
      const vb = Math.min(1, y / 0.6)
      let r0 = 47 + (79 - 47) * vb
      let g0 = 94 + (124 - 94) * vb
      let b0 = 227 + (238 - 227) * vb
      const haze = smooth(-0.17, 0.02, d) * 0.75
      r0 += (150 - r0) * haze
      g0 += (175 - g0) * haze
      b0 += (246 - b0) * haze
      const fib = smooth(0.62, 0.9, wisp) * smooth(-0.35, 0, d) * 0.45 // thin fibres in the blue
      r0 += (255 - r0) * fib
      g0 += (255 - g0) * fib
      b0 += (255 - b0) * fib

      // cloud: brightest right under the edge, fading to lavender further down
      const band = 0.92 * Math.exp(-Math.max(d, 0) / 0.32) * (1 - 0.45 * smooth(0.7, 1, y))
      const shade = (wisp - 0.5) * 30
      const r1 = 182 + (244 - 182) * band + shade
      const g1 = 197 + (245 - 197) * band + shade
      const b1 = 248 + (255 - 248) * band + shade * 0.5

      const c = smooth(-0.07, 0.1, d)
      data[p] = r0 + (r1 - r0) * c
      data[p + 1] = g0 + (g1 - g0) * c
      data[p + 2] = Math.min(255, b0 + (b1 - b0) * c)
      data[p + 3] = 255
      p += 4
    }
  }
}

function createOrb() {
  return { T: 0, mic: 0, aiZ: 0, aiSlow: 0, micPeak: 0, aiPeak: 0, scale: REST_SCALE }
}

function loudness(rms) {
  return Math.min(1, Math.pow(Math.max(0, rms - NOISE_FLOOR) / FULL_SCALE, 0.7))
}

function follow(prev, target, dt, up, down) {
  return prev + (target - prev) * (1 - Math.exp(-dt / (target > prev ? up : down)))
}

// Advances the orb by dt seconds. micRms / aiRms are measured loudness, aiFlag is the
// optional "the AI is talking" boolean, now is in ms.
function stepOrb(s, dt, micRms, aiRms, aiFlag, now, calm) {
  const fall = Math.exp(-dt / PEAK_FALL)
  s.micPeak = Math.max(micRms, s.micPeak * fall)
  s.aiPeak = Math.max(aiRms, s.aiPeak * fall)

  // with only a boolean to go on, fake a lively speech-like rhythm
  const flagLevel = aiFlag ? Math.min(1, 0.55 + 0.3 * Math.sin(now / 150) + 0.15 * Math.sin(now / 370)) : 0
  const aiLevel = Math.max(loudness(s.aiPeak), flagLevel)
  s.mic = follow(s.mic, loudness(s.micPeak), dt, MIC_UP, MIC_DOWN) // drives the zoom
  s.aiZ = follow(s.aiZ, aiLevel, dt, AI_ZOOM_UP, AI_ZOOM_DOWN) // drives the zoom
  s.aiSlow = follow(s.aiSlow, aiLevel, dt, CLOUD_UP, CLOUD_DOWN) // very slow: drives the clouds
  const talking = Math.min(1, s.aiSlow * 1.5) // 0 = AI quiet, 1 = AI is in a conversation turn

  // the clouds only know "the AI is talking or not", never single words, so they glide without flutter
  if (!calm) s.T += dt * (RATE_IDLE + (RATE_ACTIVE - RATE_IDLE) * talking)

  // while the AI talks the microphone mostly hears the speakers, so its zoom steps aside
  const userZoom = s.mic * (1 - talking)
  const target = REST_SCALE + (calm ? 0 : BREATHE * Math.sin(now / 720)) + SWELL * userZoom + AI_SWELL * s.aiZ
  s.scale += (target - s.scale) * (1 - Math.exp(-dt / ZOOM_SMOOTH))
}

// ---- audio plumbing ---------------------------------------------------------------------
// One shared audio context for the whole page: an <audio> element can only be attached once.
let sharedContext
function getContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  if (!sharedContext || sharedContext.state === 'closed') sharedContext = new AudioContextClass()
  return sharedContext
}
const elementSources = new WeakMap()

// Returns { analyser, stop } for a MediaStream or a media element, or null if it is not ready yet.
function createMeter(ctx, target) {
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 512
  analyser.smoothingTimeConstant = 0.6

  if (typeof MediaStream !== 'undefined' && target instanceof MediaStream) {
    const tracks = target.getAudioTracks().filter((track) => track.readyState === 'live')
    if (!tracks.length) return null
    const source = ctx.createMediaStreamSource(new MediaStream(tracks))
    source.connect(analyser) // measured only, never played back, so no echo
    return { analyser, stop: () => source.disconnect() }
  }

  // a media element: send it through the context but keep it connected to the speakers
  if (ctx.state !== 'running') return null // routing it through a stopped context would mute it
  let source = elementSources.get(target)
  if (!source) {
    try {
      source = ctx.createMediaElementSource(target)
      source.connect(ctx.destination)
      elementSources.set(target, source)
    } catch {
      // someone else already owns this element: listen to a copy of its output instead
      const copy = target.captureStream?.() ?? target.mozCaptureStream?.()
      return copy ? createMeter(ctx, copy) : null
    }
  }
  source.connect(analyser)
  return {
    analyser,
    stop: () => {
      try {
        source.disconnect(analyser)
      } catch {
        // already disconnected
      }
    },
  }
}

function readRms(analyser, data) {
  analyser.getByteTimeDomainData(data)
  let sum = 0
  for (let i = 0; i < data.length; i += 1) {
    const sample = (data[i] - 128) / 128
    sum += sample * sample
  }
  return Math.sqrt(sum / data.length)
}

// accepts an element, a MediaStream or a ref to either
function resolveTarget(value) {
  return value && typeof value === 'object' && 'current' in value ? value.current : value
}

export default function VoiceOrb({ stream, aiAudio, aiSpeaking = false, className = '' }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const aiAudioRef = useRef(aiAudio)
  const aiSpeakingRef = useRef(aiSpeaking)
  aiAudioRef.current = aiAudio // read inside the animation loop, so changes never restart it
  aiSpeakingRef.current = aiSpeaking

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!wrap || !canvas || !ctx) return undefined

    const buffer = document.createElement('canvas')
    buffer.width = RES
    buffer.height = RES
    const bufferCtx = buffer.getContext('2d')
    const image = bufferCtx.createImageData(RES, RES)
    const orb = createOrb()
    const calm = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

    let size = 0
    let frame = 0
    let lastTime = 0

    const paint = () => {
      renderClouds(image.data, RES, orb.T)
      bufferCtx.putImageData(image, 0, 0)
      ctx.clearRect(0, 0, size, size)
      ctx.save()
      ctx.beginPath()
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(buffer, 0, 0, size, size)
      ctx.restore()
    }

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      const next = Math.max(1, Math.round(rect.width))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      size = next
      canvas.width = Math.round(next * dpr)
      canvas.height = Math.round(next * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint()
    }
    resize()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    observer?.observe(wrap)

    // ---- audio: your microphone (input) and the AI's voice (output) ----
    const audio = getContext()
    const micData = new Uint8Array(512)
    const aiData = new Uint8Array(512)
    let mic = null
    let ai = null
    let aiTarget = null
    let lastAiCheck = -1e9
    let lastResume = -1e9

    if (audio && stream) {
      try {
        mic = createMeter(audio, stream)
        if (!mic) console.warn('VoiceOrb: the stream has no live audio track, so the orb cannot hear the microphone.')
      } catch {
        mic = null
      }
    }

    // finds the AI audio (it may appear later, e.g. a ref filled after mount) and measures it
    const syncAi = () => {
      if (!audio) return
      const target = resolveTarget(aiAudioRef.current) || null
      if (target === aiTarget && (ai || !target)) return
      ai?.stop()
      ai = null
      aiTarget = target
      if (!target) return
      try {
        ai = createMeter(audio, target)
        if (!ai) aiTarget = undefined // not ready yet (no tracks / context not running): try again
      } catch {
        ai = null
      }
    }

    // browsers keep audio contexts stopped until the user has interacted with the page
    const wake = () => audio?.resume?.().catch(() => {})
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)

    // with "reduce motion" on in the system, the clouds stay still but the orb still answers your voice
    const tick = (time) => {
      const dt = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0.016
      lastTime = time

      if (audio && audio.state === 'suspended' && time - lastResume > 1000) {
        lastResume = time
        wake()
      }
      if (time - lastAiCheck > 500) {
        lastAiCheck = time
        syncAi()
      }

      const micRms = mic ? readRms(mic.analyser, micData) : 0
      const aiRms = ai ? readRms(ai.analyser, aiData) : 0
      stepOrb(orb, dt, micRms, aiRms, aiSpeakingRef.current, time, calm)
      if (!calm) paint()
      canvas.style.transform = `scale(${orb.scale.toFixed(4)})`
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      mic?.stop()
      ai?.stop()
      canvas.style.transform = ''
    }
  }, [stream])

  return (
    <div ref={wrapRef} aria-hidden="true" className={`relative aspect-square w-[78%] ${className}`}>
      <canvas ref={canvasRef} className="h-full w-full rounded-full will-change-transform" />
    </div>
  )
}
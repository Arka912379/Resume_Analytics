import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { auth } from '../lib/firebase.js'

// Start the microphone transcript after the interviewer has finished speaking.
function presentQuestion(prompt, setAnswer, setError) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  let recognition
  let stopped = false
  let previous = ''
  let current = ''

  function listen() {
    if (stopped) return
    if (!Recognition) {
      setError('This browser cannot capture spoken answers. Use a browser with speech recognition to take the interview.')
      return
    }
    recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = ({ results }) => {
      current = Array.from(results, result => result[0].transcript.trim()).join(' ')
      setAnswer([previous, current].filter(Boolean).join(' '))
    }
    recognition.onerror = ({ error }) => {
      if (error === 'no-speech' || stopped) return
      stopped = true
      setError(error === 'not-allowed' ? 'Microphone access was denied. Allow microphone access to record answers.' : 'Voice transcription stopped before the answer was complete.')
    }
    recognition.onend = () => {
      if (stopped) return
      previous = [previous, current].filter(Boolean).join(' ')
      current = ''
      listen()
    }
    try {
      recognition.start()
    } catch {
      stopped = true
      setError('Voice transcription could not start. Check microphone access in your browser.')
    }
  }

  if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
    const speech = new SpeechSynthesisUtterance(prompt)
    speech.lang = 'en-US'
    speech.onend = listen
    speech.onerror = listen
    window.speechSynthesis.speak(speech)
  } else {
    listen()
  }
  return () => {
    stopped = true
    if (recognition) {
      recognition.onresult = null
      recognition.abort()
    }
    window.speechSynthesis?.cancel()
  }
}

export function useInterviewSocket(setStage, endInterview) {
  const socketRef = useRef(null)
  const interviewId = useRef(null)
  const stopVoice = useRef(null)
  const starting = useRef(false)
  const submitting = useRef(false)
  const [connected, setConnected] = useState(false)
  const [pending, setPending] = useState('')
  const [question, setQuestion] = useState(null)
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)

  const stopSpeakingAndListening = useCallback(() => {
    stopVoice.current?.()
    stopVoice.current = null
  }, [])

  const finishInterview = useCallback(() => {
    if (!socketRef.current?.connected || !interviewId.current) return
    stopSpeakingAndListening()
    setPending('finish')
    setError('')
    endInterview()
    socketRef.current.emit('finish-interview', { interviewId: interviewId.current })
  }, [endInterview, stopSpeakingAndListening])

  // The server evaluates an active interview on disconnect. A new socket
  // therefore cannot submit answers to the previous socket's room.
  useEffect(() => {
    let feedback = ''
    const socket = io(import.meta.env.VITE_BACKEND_URL, {
      autoConnect: false,
      withCredentials: true,
      auth: async (send) => {
        const user = auth.currentUser
        if (!user) return send({ authType: 'normal' })
        try {
          send({ authType: 'firebase', token: await user.getIdToken() })
        } catch {
          send({ authType: 'firebase' })
        }
      },
    })
    socketRef.current = socket
    socket.on('connect', () => { setConnected(true); setError('') })
    socket.on('connect_error', (err) => setError(err.message))
    socket.on('interview-started', (data) => {
      starting.current = false
      interviewId.current = data.interviewId
      setStage('live')
    })
    socket.on('answer-result', (data) => {
      feedback = data.explanation || data.feedback || data.message || ''
    })
    socket.on('question', (data) => {
      stopSpeakingAndListening()
      submitting.current = false
      setPending('')
      setError('')
      setQuestion(data)
      setAnswer('')
      stopVoice.current = presentQuestion([feedback, data.question].filter(Boolean).join(' '), setAnswer, setError)
      feedback = ''
    })
    socket.on('all-questions-done', finishInterview)
    socket.on('interview-result', (data) => {
      interviewId.current = null
      setResults(data)
      setPending('')
      setStage('results')
    })
    socket.on('error', (err) => {
      starting.current = false
      submitting.current = false
      setError(err.message)
      setPending('')
    })
    socket.on('disconnect', () => {
      setConnected(false)
      setPending('')
      if (interviewId.current || starting.current) {
        stopSpeakingAndListening()
        interviewId.current = null
        starting.current = false
        socket.disconnect()
        endInterview()
        setError('The interview connection was lost before results arrived.')
      }
    })
    socket.connect()
    return () => {
      stopSpeakingAndListening()
      socket.off()
      socket.disconnect()
      socketRef.current = null
      interviewId.current = null
    }
  }, [setStage, endInterview, finishInterview, stopSpeakingAndListening])

  function startInterview() {
    if (!socketRef.current?.connected) throw new Error('Connect to the interview server before starting.')
    starting.current = true
    setError('')
    setPending('start')
    socketRef.current.emit('start-interview')
  }

  function submitAnswer() {
    if (submitting.current || pending || !answer.trim() || !socketRef.current?.connected || !interviewId.current) return
    submitting.current = true
    stopSpeakingAndListening()
    setPending('submit')
    setError('')
    socketRef.current.emit('submit-answer', { interviewId: interviewId.current, message: answer.trim() })
  }

  return { connected, pending, question, hasAnswer: Boolean(answer.trim()), error, results, startInterview, submitAnswer, finishInterview }
}

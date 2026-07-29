import { useEffect, useState } from 'react'

let playbackInstance = null
const listeners = new Set()
let playbackAnalyser = null
const analyserListeners = new Set()

export const setPlaybackInstance = (instance) => {
  if (playbackInstance === instance) return
  playbackInstance = instance
  listeners.forEach((listener) => listener(instance))
}

export const usePlaybackInstance = () => {
  const [instance, setInstance] = useState(playbackInstance)

  useEffect(() => {
    listeners.add(setInstance)
    setInstance(playbackInstance)
    return () => listeners.delete(setInstance)
  }, [])

  return instance
}

export const setPlaybackAnalyser = (analysis) => {
  if (playbackAnalyser === analysis) return
  playbackAnalyser = analysis
  analyserListeners.forEach((listener) => listener(analysis))
}

export const usePlaybackAnalyser = () => {
  const [analysis, setAnalysis] = useState(playbackAnalyser)

  useEffect(() => {
    analyserListeners.add(setAnalysis)
    setAnalysis(playbackAnalyser)
    return () => analyserListeners.delete(setAnalysis)
  }, [])

  return analysis
}

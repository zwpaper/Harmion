import { useEffect, useState } from 'react'

let playbackInstance = null
const listeners = new Set()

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

import { useEffect, useRef, useState } from 'react'
import { setDownloadLyrics } from '../actions'
import { httpClient } from '../dataProvider'

const preferencesEndpoint = '/api/user/preferences'

const saveLyricsPreference = (downloadLyrics) =>
  httpClient(preferencesEndpoint, {
    method: 'PUT',
    body: JSON.stringify({ downloadLyrics }),
  })

// Loads the per-user preference, defaults it to enabled, and keeps later
// Personal settings changes synchronized with the server.
export const useLyricsPreference = ({
  authenticated,
  dispatch,
  downloadLyrics,
}) => {
  const [ready, setReady] = useState(false)
  const valueRef = useRef(downloadLyrics)
  const savedRemoteValueRef = useRef()
  const saveQueueRef = useRef(Promise.resolve())
  const preferenceSessionRef = useRef(0)
  valueRef.current = downloadLyrics

  useEffect(() => {
    let cancelled = false
    const session = preferenceSessionRef.current + 1
    preferenceSessionRef.current = session
    setReady(false)
    savedRemoteValueRef.current = undefined

    if (!authenticated) {
      return () => {
        cancelled = true
        if (preferenceSessionRef.current === session) {
          preferenceSessionRef.current += 1
        }
      }
    }

    const localValueAtStart = valueRef.current
    httpClient(preferencesEndpoint)
      .then((response) => {
        if (cancelled) return

        const remoteValue = response.json?.downloadLyrics
        savedRemoteValueRef.current = remoteValue
        if (
          typeof remoteValue === 'boolean' &&
          valueRef.current === localValueAtStart
        ) {
          dispatch(setDownloadLyrics(remoteValue))
        }
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) {
          savedRemoteValueRef.current = valueRef.current
          setReady(true)
        }
      })

    return () => {
      cancelled = true
      if (preferenceSessionRef.current === session) {
        preferenceSessionRef.current += 1
      }
    }
  }, [authenticated, dispatch])

  useEffect(() => {
    if (
      !authenticated ||
      !ready ||
      savedRemoteValueRef.current === downloadLyrics
    ) {
      return
    }

    const value = downloadLyrics
    const session = preferenceSessionRef.current
    savedRemoteValueRef.current = value
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      if (preferenceSessionRef.current !== session) return

      try {
        await saveLyricsPreference(value)
      } catch (error) {
        if (savedRemoteValueRef.current === value) {
          savedRemoteValueRef.current = undefined
        }
        // eslint-disable-next-line no-console
        console.error('Error saving lyrics download preference:', error)
      }
    })
  }, [authenticated, downloadLyrics, ready])

  return ready
}

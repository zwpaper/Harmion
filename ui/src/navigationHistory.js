import { useEffect, useState } from 'react'
import { createHashHistory } from 'history'

const locationId = (location) =>
  location.key ||
  `${location.pathname || ''}${location.search || ''}${location.hash || ''}`

export const createNavigationTracker = (browserHistory) => {
  let entries = [locationId(browserHistory.location)]
  let index = 0
  const listeners = new Set()

  const getSnapshot = () => ({
    canGoBack: index > 0,
    canGoForward: index < entries.length - 1,
  })

  const notify = () => {
    const snapshot = getSnapshot()
    listeners.forEach((listener) => listener(snapshot))
  }

  browserHistory.listen((location, action) => {
    const id = locationId(location)

    if (action === 'PUSH') {
      entries = [...entries.slice(0, index + 1), id]
      index = entries.length - 1
    } else if (action === 'REPLACE') {
      entries[index] = id
    } else {
      const nextIndex = entries.indexOf(id)
      if (nextIndex >= 0) {
        index = nextIndex
      } else {
        // Hash assignments are reported as POP by history v4 even when they
        // create a new browser entry. Treat an unknown in-app location as new;
        // genuine back/forward locations are already present in `entries`.
        entries = [...entries.slice(0, index + 1), id]
        index = entries.length - 1
      }
    }

    notify()
  })

  return {
    back: () => browserHistory.goBack(),
    forward: () => browserHistory.goForward(),
    getSnapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export const history = createHashHistory()
export const navigationTracker = createNavigationTracker(history)

export const useNavigationHistory = () => {
  const [snapshot, setSnapshot] = useState(navigationTracker.getSnapshot)

  useEffect(() => navigationTracker.subscribe(setSnapshot), [])

  return {
    ...snapshot,
    goBack: navigationTracker.back,
    goForward: navigationTracker.forward,
  }
}

import { createMemoryHistory } from 'history'
import { describe, expect, it, vi } from 'vitest'
import { createNavigationTracker } from './navigationHistory'

describe('navigation history tracker', () => {
  it('tracks back and forward availability across app navigation', () => {
    const history = createMemoryHistory({ initialEntries: ['/'] })
    const tracker = createNavigationTracker(history)
    const listener = vi.fn()
    tracker.subscribe(listener)

    expect(tracker.getSnapshot()).toEqual({
      canGoBack: false,
      canGoForward: false,
    })

    history.push('/album')
    expect(tracker.getSnapshot()).toEqual({
      canGoBack: true,
      canGoForward: false,
    })

    history.goBack()
    expect(tracker.getSnapshot()).toEqual({
      canGoBack: false,
      canGoForward: true,
    })

    history.goForward()
    expect(tracker.getSnapshot()).toEqual({
      canGoBack: true,
      canGoForward: false,
    })
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('drops forward history after pushing a new route', () => {
    const history = createMemoryHistory({ initialEntries: ['/'] })
    const tracker = createNavigationTracker(history)

    history.push('/albums')
    history.push('/artists')
    history.goBack()
    expect(tracker.getSnapshot().canGoForward).toBe(true)

    history.push('/songs')
    expect(tracker.getSnapshot()).toEqual({
      canGoBack: true,
      canGoForward: false,
    })
  })
})

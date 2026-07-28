import { describe, it, expect } from 'vitest'
import { settingsReducer } from './settingsReducer'
import {
  SET_SIDEBAR_PLAYLISTS_FAVOURITES,
  setDownloadLyrics,
  setNowPlayingBackground,
  setSidebarPlaylistsOnlyFavourites,
} from '../actions'

describe('settingsReducer', () => {
  it('defaults sidebarPlaylistsOnlyFavourites to false', () => {
    const state = settingsReducer(undefined, { type: 'UNKNOWN' })
    expect(state.sidebarPlaylistsOnlyFavourites).toBe(false)
    expect(state.nowPlayingBackground).toBe(true)
    expect(state.downloadLyrics).toBe(true)
  })

  it('enables the flag via the action creator', () => {
    const state = settingsReducer(
      undefined,
      setSidebarPlaylistsOnlyFavourites(true),
    )
    expect(state.sidebarPlaylistsOnlyFavourites).toBe(true)
  })

  it('disables the flag and preserves other settings', () => {
    const initial = settingsReducer(undefined, { type: 'UNKNOWN' })
    const on = settingsReducer(initial, {
      type: SET_SIDEBAR_PLAYLISTS_FAVOURITES,
      data: true,
    })
    const off = settingsReducer(on, {
      type: SET_SIDEBAR_PLAYLISTS_FAVOURITES,
      data: false,
    })
    expect(off.sidebarPlaylistsOnlyFavourites).toBe(false)
    expect(off.notifications).toEqual(initial.notifications)
    expect(off.toggleableFields).toEqual(initial.toggleableFields)
  })

  it('toggles the blurred now-playing background', () => {
    const on = settingsReducer(undefined, setNowPlayingBackground(true))
    const off = settingsReducer(on, setNowPlayingBackground(false))

    expect(on.nowPlayingBackground).toBe(true)
    expect(off.nowPlayingBackground).toBe(false)
  })

  it('toggles automatic lyrics downloads', () => {
    const off = settingsReducer(undefined, setDownloadLyrics(false))
    const on = settingsReducer(off, setDownloadLyrics(true))

    expect(off.downloadLyrics).toBe(false)
    expect(on.downloadLyrics).toBe(true)
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import subsonic from '../subsonic'
import { getCurrentPlayingEntry, getNowPlayingCover } from './cover'

vi.mock('../subsonic', () => ({
  default: {
    getCoverArtUrl: vi.fn(),
  },
}))

describe('now-playing cover helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('finds the current item by playback UUID', () => {
    const current = { uuid: 'current' }
    const other = { uuid: 'other' }

    expect(
      getCurrentPlayingEntry({
        current,
        queue: [other, current],
        savedPlayIndex: 0,
      }),
    ).toBe(current)
  })

  it('falls back to the saved queue position', () => {
    const saved = { uuid: 'saved' }

    expect(
      getCurrentPlayingEntry({
        current: { uuid: 'not-in-queue' },
        queue: [{ uuid: 'first' }, saved],
        savedPlayIndex: 1,
      }),
    ).toBe(saved)
  })

  it('builds a high-resolution artwork URL for songs', () => {
    const entry = {
      trackId: 'track-1',
      song: {
        album: 'Album',
        updatedAt: '2026-07-28T12:00:00Z',
      },
    }
    subsonic.getCoverArtUrl.mockReturnValue('/cover/track-1')

    expect(getNowPlayingCover(entry)).toBe('/cover/track-1')
    expect(subsonic.getCoverArtUrl).toHaveBeenCalledWith(
      {
        album: 'Album',
        id: 'track-1',
        updatedAt: '2026-07-28T12:00:00Z',
      },
      720,
    )
  })

  it('uses a radio entry cover directly', () => {
    expect(
      getNowPlayingCover({
        cover: '/radio-cover.png',
        isRadio: true,
      }),
    ).toBe('/radio-cover.png')
    expect(subsonic.getCoverArtUrl).not.toHaveBeenCalled()
  })
})

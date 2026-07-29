import { describe, expect, it } from 'vitest'
import { getAlbumTrackPath } from './navigation'

describe('Now Playing album navigation', () => {
  it('builds an album URL that identifies the current track', () => {
    expect(
      getAlbumTrackPath({
        id: 'song/1',
        albumId: 'album-1',
      }),
    ).toBe('/album/album-1/show?track=song%2F1')
  })

  it('uses the queue track ID when the song has no ID', () => {
    expect(
      getAlbumTrackPath({ albumId: 'album-1' }, { trackId: 'song-1' }),
    ).toBe('/album/album-1/show?track=song-1')
  })

  it('does not link tracks without an album', () => {
    expect(getAlbumTrackPath({ id: 'song-1' })).toBeNull()
  })
})

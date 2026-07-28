import { describe, expect, it } from 'vitest'
import {
  appendPlaybackDiagnostic,
  createPlaybackDiagnostic,
  sanitizeMediaSource,
  shouldSkipCorruptTail,
} from './playbackDiagnostics'

const ranges = (...values) => ({
  length: values.length,
  start: (index) => values[index][0],
  end: (index) => values[index][1],
})

describe('playbackDiagnostics', () => {
  it('captures the media state and the catalog/native remaining time', () => {
    const diagnostic = createPlaybackDiagnostic({
      event: 'stalled',
      timestamp: '2026-07-27T10:00:00.000Z',
      audioInfo: {
        trackId: 'track-1',
        duration: 203,
        song: {
          title: 'Song',
          artist: 'Artist',
          suffix: 'flac',
        },
      },
      audio: {
        currentTime: 200.1254,
        duration: 202.75,
        paused: false,
        ended: false,
        readyState: 2,
        networkState: 2,
        buffered: ranges([0, 199.5], [200, 201.25]),
        seekable: ranges([0, 202.75]),
        currentSrc:
          'https://music.example/rest/stream?id=track-1&u=user&t=secret',
        error: { code: 2 },
      },
    })

    expect(diagnostic).toEqual({
      event: 'stalled',
      timestamp: '2026-07-27T10:00:00.000Z',
      track: {
        id: 'track-1',
        title: 'Song',
        artist: 'Artist',
        suffix: 'flac',
      },
      time: {
        current: 200.125,
        catalogDuration: 203,
        nativeDuration: 202.75,
        catalogRemaining: 2.875,
        nativeRemaining: 2.625,
      },
      media: {
        paused: false,
        ended: false,
        readyState: 2,
        networkState: 2,
        buffered: [
          { start: 0, end: 199.5 },
          { start: 200, end: 201.25 },
        ],
        seekable: [{ start: 0, end: 202.75 }],
        source: 'https://music.example/rest/stream',
        error: {
          code: 2,
          name: 'MEDIA_ERR_NETWORK',
        },
      },
    })
  })

  it('does not expose authentication parameters from media URLs', () => {
    expect(
      sanitizeMediaSource(
        '/rest/getTranscodeStream?transcodeParams=jwt&id=secret',
      ),
    ).toBe(
      `${window.location.protocol}//${window.location.host}/rest/getTranscodeStream`,
    )
  })

  it('uses null for non-finite media values so diagnostics serialize cleanly', () => {
    const diagnostic = createPlaybackDiagnostic({
      event: 'waiting',
      timestamp: 'now',
      audioInfo: { duration: undefined },
      audio: {
        currentTime: 12,
        duration: Infinity,
        buffered: ranges(),
        seekable: ranges(),
      },
    })

    expect(diagnostic.time.nativeDuration).toBeNull()
    expect(diagnostic.time.nativeRemaining).toBeNull()
    expect(JSON.parse(JSON.stringify(diagnostic))).toEqual(diagnostic)
  })

  it('keeps a bounded history in the original array', () => {
    const diagnostics = [{ event: 'one' }, { event: 'two' }]
    const result = appendPlaybackDiagnostic(diagnostics, { event: 'three' }, 2)

    expect(result).toBe(diagnostics)
    expect(result).toEqual([{ event: 'two' }, { event: 'three' }])
  })

  it('skips a decode error caused by a corrupt tail near the end', () => {
    expect(
      shouldSkipCorruptTail({
        audioInfo: {},
        audioLists: [{ uuid: 'current' }, { uuid: 'next' }],
        diagnostic: {
          time: { nativeRemaining: 2.506, catalogRemaining: 3 },
          media: { error: { code: 3 } },
        },
      }),
    ).toBe(true)
  })

  it('skips an unclassified Chromium media failure near the end', () => {
    expect(
      shouldSkipCorruptTail({
        audioInfo: {},
        audioLists: [{ uuid: 'current' }, { uuid: 'next' }],
        diagnostic: {
          time: { nativeRemaining: 2.611, catalogRemaining: 2.611 },
          media: { error: { code: null } },
        },
      }),
    ).toBe(true)
  })

  it('skips a source-not-supported error caused by a corrupt tail', () => {
    expect(
      shouldSkipCorruptTail({
        audioInfo: {},
        audioLists: [{ uuid: 'current' }, { uuid: 'next' }],
        diagnostic: {
          time: { nativeRemaining: 2.611, catalogRemaining: 2.611 },
          media: { error: { code: 4 } },
        },
      }),
    ).toBe(true)
  })

  it.each([
    {
      name: 'decode error in the middle of a track',
      audioInfo: {},
      audioLists: [{}, {}],
      diagnostic: {
        time: { nativeRemaining: 11, catalogRemaining: 11 },
        media: { error: { code: 3 } },
      },
    },
    {
      name: 'network error near the end',
      audioInfo: {},
      audioLists: [{}, {}],
      diagnostic: {
        time: { nativeRemaining: 2, catalogRemaining: 2 },
        media: { error: { code: 2 } },
      },
    },
    {
      name: 'radio stream',
      audioInfo: { isRadio: true },
      audioLists: [{}, {}],
      diagnostic: {
        time: { nativeRemaining: 2, catalogRemaining: 2 },
        media: { error: { code: 3 } },
      },
    },
    {
      name: 'queue without another track',
      audioInfo: {},
      audioLists: [{}],
      diagnostic: {
        time: { nativeRemaining: 2, catalogRemaining: 2 },
        media: { error: { code: 3 } },
      },
    },
  ])('does not skip a $name', ({ audioInfo, audioLists, diagnostic }) => {
    expect(shouldSkipCorruptTail({ audioInfo, audioLists, diagnostic })).toBe(
      false,
    )
  })
})

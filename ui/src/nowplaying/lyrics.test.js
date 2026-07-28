import { describe, expect, it } from 'vitest'
import { activeLyricIndex, parseLyrics } from './lyrics'

describe('now-playing lyrics', () => {
  it('prefers the synced main structured lyric', () => {
    const lyrics = JSON.stringify([
      {
        kind: 'translation',
        synced: false,
        line: [{ value: 'Translation' }],
      },
      {
        kind: 'main',
        synced: true,
        offset: 500,
        line: [
          { start: 1000, value: 'First line' },
          { start: 2500, value: 'Second line' },
        ],
      },
    ])

    expect(parseLyrics(lyrics)).toEqual([
      { time: 1.5, text: 'First line' },
      { time: 3, text: 'Second line' },
    ])
  })

  it('supports unsynced structured lyrics', () => {
    const lyrics = JSON.stringify([
      {
        kind: 'main',
        synced: false,
        line: [{ value: 'One' }, { value: 'Two' }],
      },
    ])

    expect(parseLyrics(lyrics)).toEqual([
      { time: null, text: 'One' },
      { time: null, text: 'Two' },
    ])
  })

  it('falls back to LRC lyrics and finds the active line', () => {
    const lines = parseLyrics('', '[00:05.00] Hello\n[00:10.50] World')

    expect(lines).toEqual([
      { time: 5, text: 'Hello' },
      { time: 10.5, text: 'World' },
    ])
    expect(activeLyricIndex(lines, 10.6)).toBe(1)
  })
})

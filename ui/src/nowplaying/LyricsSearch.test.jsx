import React from 'react'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { useTranslate } from 'react-admin'
import { useDispatch } from 'react-redux'
import { setTrackLyrics } from '../actions'
import { downloadLRCLIB, searchLRCLIB } from '../lyrics/lrclib'
import LyricsSearch from './LyricsSearch'

vi.mock('react-admin', () => ({
  useTranslate: vi.fn(),
}))

vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
}))

vi.mock('../actions', () => ({
  setTrackLyrics: vi.fn(),
}))

vi.mock('../lyrics/lrclib', () => ({
  downloadLRCLIB: vi.fn(),
  recordLyrics: (record) => record?.syncedLyrics || record?.plainLyrics || '',
  searchLRCLIB: vi.fn(),
}))

describe('<LyricsSearch />', () => {
  const dispatch = vi.fn()
  const bestMatch = {
    id: 42,
    trackName: 'Song',
    artistName: 'Artist',
    albumName: 'Album',
    duration: 180,
    syncedLyrics: '[00:01.00]Line',
    recommended: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    useDispatch.mockReturnValue(dispatch)
    useTranslate.mockReturnValue((key, options) => options?._ || key)
    searchLRCLIB.mockResolvedValue({ json: [bestMatch] })
    downloadLRCLIB.mockResolvedValue({ json: bestMatch })
    setTrackLyrics.mockReturnValue({
      type: 'PLAYER_SET_TRACK_LYRICS',
      data: { trackId: 'song-1', lyric: bestMatch.syncedLyrics },
    })
  })

  afterEach(cleanup)

  it('shows the ranked search list and downloads the chosen record', async () => {
    render(<LyricsSearch trackId="song-1" trackName="Song" />)

    fireEvent.click(screen.getByLabelText('Search LRCLIB'))

    await screen.findByText('Best match')
    expect(screen.getByText('Synced')).toBeInTheDocument()
    expect(searchLRCLIB).toHaveBeenCalledWith('song-1', 'Song')

    fireEvent.click(screen.getByText('Use lyrics'))

    await waitFor(() =>
      expect(downloadLRCLIB).toHaveBeenCalledWith('song-1', 42),
    )
    expect(setTrackLyrics).toHaveBeenCalledWith(
      'song-1',
      bestMatch.syncedLyrics,
    )
    expect(dispatch).toHaveBeenCalledWith({
      type: 'PLAYER_SET_TRACK_LYRICS',
      data: { trackId: 'song-1', lyric: bestMatch.syncedLyrics },
    })
    await waitFor(() =>
      expect(screen.getByText('Best match')).not.toBeVisible(),
    )
  })

  it('lets the listener search with an edited song name', async () => {
    render(<LyricsSearch trackId="song-1" trackName="Song" />)

    fireEvent.click(screen.getByLabelText('Search LRCLIB'))
    await screen.findByText('Best match')

    fireEvent.change(screen.getByLabelText('Song name'), {
      target: { value: 'Another Song' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() =>
      expect(searchLRCLIB).toHaveBeenLastCalledWith('song-1', 'Another Song'),
    )
  })
})

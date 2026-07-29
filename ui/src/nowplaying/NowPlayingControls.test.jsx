import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useGetOne, useTranslate } from 'react-admin'
import { useDispatch, useSelector } from 'react-redux'
import { openSaveQueueDialog, setEndless, setPlayMode } from '../actions'
import NowPlayingControls from './NowPlayingControls'

vi.mock('react-admin', () => ({
  useGetOne: vi.fn(),
  useTranslate: vi.fn(),
}))

vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}))

vi.mock('../common', () => ({
  LoveButton: ({ 'aria-label': ariaLabel, className, disabled }) => (
    <button aria-label={ariaLabel} className={className} disabled={disabled}>
      Favourite
    </button>
  ),
}))

vi.mock('../actions', () => ({
  openSaveQueueDialog: vi.fn(),
  setEndless: vi.fn(),
  setPlayMode: vi.fn(),
}))

describe('<NowPlayingControls />', () => {
  const dispatch = vi.fn()
  const instance = {
    currentTime: 45,
    muted: false,
    play: vi.fn(),
    volume: 0.8,
  }
  const currentEntry = {
    isRadio: false,
    trackId: 'song-1',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    instance.currentTime = 45
    useDispatch.mockReturnValue(dispatch)
    useSelector.mockImplementation((selector) =>
      selector({ player: { endless: false, mode: 'order' } }),
    )
    useGetOne.mockReturnValue({
      data: { id: 'song-1', starred: false },
      loading: false,
    })
    useTranslate.mockReturnValue((key, options) => options?._ || key)
    openSaveQueueDialog.mockReturnValue({ type: 'OPEN_SAVE_QUEUE_DIALOG' })
    setEndless.mockReturnValue({
      type: 'PLAYER_SET_ENDLESS',
      data: { endless: true },
    })
    setPlayMode.mockReturnValue({
      type: 'PLAYER_SET_MODE',
      data: { mode: 'orderLoop' },
    })
  })

  afterEach(cleanup)

  it('restarts the current song from the expanded player', () => {
    render(
      <NowPlayingControls
        currentEntry={currentEntry}
        instance={instance}
        muted={false}
        volume={0.8}
      />,
    )

    fireEvent.click(screen.getByLabelText('Restart'))

    expect(instance.currentTime).toBe(0)
    expect(instance.play).toHaveBeenCalled()
  })

  it('exposes independent shuffle and repeat controls with queue actions', () => {
    render(
      <NowPlayingControls
        currentEntry={currentEntry}
        instance={instance}
        muted={false}
        volume={0.8}
      />,
    )

    fireEvent.click(screen.getByLabelText('Shuffle'))
    fireEvent.click(screen.getByLabelText('Repeat'))
    fireEvent.click(screen.getByLabelText('Save queue to playlist'))
    fireEvent.click(screen.getByLabelText('Enable endless play'))

    expect(setPlayMode).toHaveBeenCalledWith('shufflePlay')
    expect(setPlayMode).toHaveBeenCalledWith('orderLoop')
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'PLAYER_SET_MODE' }),
    )
    expect(dispatch).toHaveBeenCalledWith({ type: 'OPEN_SAVE_QUEUE_DIALOG' })
    expect(setEndless).toHaveBeenCalledWith(true)
  })

  it('disables song-only controls for a radio stream', () => {
    render(
      <NowPlayingControls
        currentEntry={{ ...currentEntry, isRadio: true }}
        instance={instance}
        muted={false}
        volume={0.8}
      />,
    )

    expect(screen.getByLabelText('Restart')).toBeDisabled()
    expect(screen.getByLabelText('Save queue to playlist')).toBeDisabled()
    expect(screen.getByLabelText('Add this track to favourites')).toBeDisabled()
  })
})

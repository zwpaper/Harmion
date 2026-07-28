import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { useTranslate } from 'react-admin'
import { useDispatch, useSelector } from 'react-redux'
import { setNowPlayingBackground } from '../actions'
import { NowPlayingBackgroundToggle } from './NowPlayingBackgroundToggle'

vi.mock('react-admin', () => ({
  useTranslate: vi.fn(),
}))

vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}))

vi.mock('../actions', () => ({
  setNowPlayingBackground: vi.fn(),
}))

describe('<NowPlayingBackgroundToggle />', () => {
  const dispatch = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useDispatch.mockReturnValue(dispatch)
    useTranslate.mockReturnValue((key, options) => options?._ || key)
    useSelector.mockImplementation((selector) =>
      selector({ settings: { nowPlayingBackground: false } }),
    )
    setNowPlayingBackground.mockReturnValue({
      type: 'SET_NOW_PLAYING_BACKGROUND',
      data: true,
    })
  })

  it('enables the blurred album-art background', () => {
    render(<NowPlayingBackgroundToggle />)

    fireEvent.click(
      screen.getByLabelText('Use album artwork as the Now Playing background'),
    )

    expect(setNowPlayingBackground).toHaveBeenCalledWith(true)
    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_NOW_PLAYING_BACKGROUND',
      data: true,
    })
  })

  it('defaults the album-art background to enabled', () => {
    useSelector.mockImplementation((selector) => selector({ settings: {} }))

    render(<NowPlayingBackgroundToggle />)

    expect(
      screen.getByLabelText('Use album artwork as the Now Playing background'),
    ).toBeChecked()
  })
})

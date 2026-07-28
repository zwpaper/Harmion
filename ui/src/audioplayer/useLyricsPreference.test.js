import { act, renderHook } from '@testing-library/react-hooks'
import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { httpClient } from '../dataProvider'
import { useLyricsPreference } from './useLyricsPreference'

vi.mock('../dataProvider', () => ({
  httpClient: vi.fn(),
}))

describe('useLyricsPreference', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads a disabled backend preference into Redux', async () => {
    httpClient.mockResolvedValue({ json: { downloadLyrics: false } })
    const dispatch = vi.fn()

    const { result } = renderHook(() =>
      useLyricsPreference({
        authenticated: true,
        dispatch,
        downloadLyrics: true,
      }),
    )

    await waitFor(() => expect(result.current).toBe(true))
    expect(dispatch).toHaveBeenCalledWith({
      type: 'SET_DOWNLOAD_LYRICS',
      data: false,
    })
  })

  it('persists the default-on value when the backend has no preference', async () => {
    httpClient
      .mockResolvedValueOnce({ json: { downloadLyrics: null } })
      .mockResolvedValueOnce({})
    const dispatch = vi.fn()

    renderHook(() =>
      useLyricsPreference({
        authenticated: true,
        dispatch,
        downloadLyrics: true,
      }),
    )

    await waitFor(() => expect(httpClient).toHaveBeenCalledTimes(2))
    expect(httpClient).toHaveBeenLastCalledWith('/api/user/preferences', {
      method: 'PUT',
      body: JSON.stringify({ downloadLyrics: true }),
    })
  })

  it('saves a later Personal settings change', async () => {
    httpClient
      .mockResolvedValueOnce({ json: { downloadLyrics: true } })
      .mockResolvedValueOnce({})
    const dispatch = vi.fn()
    const hook = renderHook(
      ({ downloadLyrics }) =>
        useLyricsPreference({
          authenticated: true,
          dispatch,
          downloadLyrics,
        }),
      { initialProps: { downloadLyrics: true } },
    )

    await waitFor(() => expect(hook.result.current).toBe(true))
    act(() => hook.rerender({ downloadLyrics: false }))

    await waitFor(() => expect(httpClient).toHaveBeenCalledTimes(2))
    expect(httpClient).toHaveBeenLastCalledWith('/api/user/preferences', {
      method: 'PUT',
      body: JSON.stringify({ downloadLyrics: false }),
    })
  })
})

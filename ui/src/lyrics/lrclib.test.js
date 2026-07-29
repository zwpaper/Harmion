import { httpClient } from '../dataProvider'
import { searchLRCLIB } from './lrclib'

vi.mock('../dataProvider', () => ({
  httpClient: vi.fn(),
}))

describe('LRCLIB client', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    httpClient.mockResolvedValue({ json: [] })
  })

  it('keeps the metadata search endpoint when no title override is provided', async () => {
    await searchLRCLIB('song-1')

    expect(httpClient).toHaveBeenCalledWith('/api/song/song-1/lyrics/search')
  })

  it('trims and encodes a manually entered song name', async () => {
    await searchLRCLIB('song-1', '  Song & Dance  ')

    expect(httpClient).toHaveBeenCalledWith(
      '/api/song/song-1/lyrics/search?trackName=Song%20%26%20Dance',
    )
  })
})

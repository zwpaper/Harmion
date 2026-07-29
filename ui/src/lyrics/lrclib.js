import { httpClient } from '../dataProvider'

const endpoint = (trackId, suffix = '') =>
  `/api/song/${encodeURIComponent(trackId)}/lyrics${suffix}`

export const recordLyrics = (record) =>
  record?.syncedLyrics || record?.plainLyrics || ''

export const searchLRCLIB = (trackId, trackName = '') => {
  const title = trackName.trim()
  const query = title ? `?trackName=${encodeURIComponent(title)}` : ''
  return httpClient(endpoint(trackId, `/search${query}`))
}

export const autoDownloadLRCLIB = (trackId) =>
  httpClient(endpoint(trackId, '/auto'), { method: 'POST' })

export const downloadLRCLIB = (trackId, lrclibId) =>
  httpClient(endpoint(trackId, '/'), {
    method: 'PUT',
    body: JSON.stringify({ lrclibId }),
  })

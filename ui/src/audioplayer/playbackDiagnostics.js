const MEDIA_ERROR_NAMES = {
  1: 'MEDIA_ERR_ABORTED',
  2: 'MEDIA_ERR_NETWORK',
  3: 'MEDIA_ERR_DECODE',
  4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
}

export const CORRUPT_TAIL_MAX_REMAINING_SECONDS = 10

const roundTime = (value) =>
  Number.isFinite(value) ? Math.round(value * 1000) / 1000 : null

const safeDifference = (duration, currentTime) =>
  Number.isFinite(duration) && Number.isFinite(currentTime)
    ? roundTime(Math.max(0, duration - currentTime))
    : null

const serializeTimeRanges = (ranges) => {
  if (!ranges || !Number.isFinite(ranges.length)) return []

  const result = []
  for (let index = 0; index < ranges.length; index += 1) {
    try {
      result.push({
        start: roundTime(ranges.start(index)),
        end: roundTime(ranges.end(index)),
      })
    } catch {
      // A TimeRanges object can change while it is being read.
    }
  }
  return result
}

export const sanitizeMediaSource = (source) => {
  if (!source) return null

  try {
    const base =
      typeof window !== 'undefined' ? window.location.href : 'http://localhost'
    const url = new URL(source, base)
    return `${url.protocol}//${url.host}${url.pathname}`
  } catch {
    // Never expose a source we could not safely strip credentials from.
    return '<unparseable media source>'
  }
}

const getMediaError = (error, audio) => {
  const mediaError =
    audio?.error || (error && typeof error === 'object' ? error : null)
  const code = Number.isFinite(mediaError?.code) ? mediaError.code : null

  return {
    code,
    name: MEDIA_ERROR_NAMES[code] || null,
  }
}

export const createPlaybackDiagnostic = ({
  audio,
  audioInfo = {},
  error = null,
  event,
  timestamp = new Date().toISOString(),
}) => {
  const song = audioInfo.song || {}
  const currentTime = Number.isFinite(audio?.currentTime)
    ? audio.currentTime
    : audioInfo.currentTime
  const catalogDuration = audioInfo.duration
  const nativeDuration = audio?.duration
  const buffered = serializeTimeRanges(audio?.buffered)
  const seekable = serializeTimeRanges(audio?.seekable)

  return {
    event,
    timestamp,
    track: {
      id: audioInfo.trackId || song.id || null,
      title: song.title || audioInfo.name || null,
      artist: song.artist || audioInfo.singer || null,
      suffix: song.suffix || null,
    },
    time: {
      current: roundTime(currentTime),
      catalogDuration: roundTime(catalogDuration),
      nativeDuration: roundTime(nativeDuration),
      catalogRemaining: safeDifference(catalogDuration, currentTime),
      nativeRemaining: safeDifference(nativeDuration, currentTime),
    },
    media: {
      paused: audio?.paused ?? null,
      ended: audio?.ended ?? null,
      readyState: Number.isFinite(audio?.readyState) ? audio.readyState : null,
      networkState: Number.isFinite(audio?.networkState)
        ? audio.networkState
        : null,
      buffered,
      seekable,
      source: sanitizeMediaSource(audio?.currentSrc || audio?.src),
      error: getMediaError(error, audio),
    },
  }
}

export const appendPlaybackDiagnostic = (
  diagnostics,
  diagnostic,
  limit = 50,
) => {
  diagnostics.push(diagnostic)
  if (diagnostics.length > limit) {
    diagnostics.splice(0, diagnostics.length - limit)
  }
  return diagnostics
}

export const shouldSkipCorruptTail = ({
  audioInfo = {},
  audioLists = [],
  diagnostic,
}) => {
  const errorCode = diagnostic?.media?.error?.code
  // Chromium can clear HTMLMediaElement.error before the player callback runs
  // for a malformed FLAC tail. In that case the failure is unclassified
  // (null), but the near-end timing and a following pause still identify the
  // premature EOF. Chromium may also classify a malformed tail as
  // MEDIA_ERR_SRC_NOT_SUPPORTED. Preserve abort/network errors for diagnostics.
  const isCorruptOrUnclassified =
    errorCode === 3 || errorCode === 4 || errorCode == null

  if (audioInfo.isRadio || audioLists.length < 2 || !isCorruptOrUnclassified) {
    return false
  }

  const remaining =
    diagnostic.time.nativeRemaining ?? diagnostic.time.catalogRemaining
  return (
    remaining != null &&
    remaining >= 0 &&
    remaining <= CORRUPT_TAIL_MAX_REMAINING_SECONDS
  )
}

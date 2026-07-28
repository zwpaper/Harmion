const lrcTimestamp = /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/

const parseLrc = (value) => {
  const lines = value
    .split(/\r?\n/)
    .map((line) => {
      const match = line.match(lrcTimestamp)
      if (!match) return null
      return {
        time: Number(match[1]) * 60 + Number(match[2]),
        text: match[3].trim(),
      }
    })
    .filter((line) => line?.text)

  return lines.length ? lines : null
}

const parseStructured = (value) => {
  let tracks
  try {
    tracks = JSON.parse(value)
  } catch {
    return null
  }

  if (!Array.isArray(tracks)) return null
  const populated = tracks.filter(
    (track) => Array.isArray(track?.line) && track.line.length > 0,
  )
  const main = populated.filter((track) => !track.kind || track.kind === 'main')
  const track =
    main.find((candidate) => candidate.synced) ||
    main[0] ||
    populated.find((candidate) => candidate.synced) ||
    populated[0]

  if (!track) return []

  const offset = Number(track.offset || 0) / 1000
  return track.line
    .map((line) => ({
      time:
        track.synced && Number.isFinite(Number(line.start))
          ? Number(line.start) / 1000 + offset
          : null,
      text: String(line.value || '').trim(),
    }))
    .filter((line) => line.text)
}

export const parseLyrics = (structuredLyrics, fallbackLyric = '') => {
  if (typeof structuredLyrics === 'string' && structuredLyrics.trim()) {
    const structured = parseStructured(structuredLyrics)
    if (structured?.length) return structured
  }

  if (typeof fallbackLyric !== 'string' || !fallbackLyric.trim()) {
    return []
  }

  const synced = parseLrc(fallbackLyric)
  if (synced) return synced

  return fallbackLyric
    .split(/\r?\n/)
    .map((text) => ({ time: null, text: text.trim() }))
    .filter((line) => line.text)
}

export const activeLyricIndex = (lines, currentTime) => {
  if (!lines.some((line) => line.time != null)) return -1

  return lines.reduce(
    (active, line, index) =>
      line.time != null && line.time <= currentTime + 0.05 ? index : active,
    -1,
  )
}

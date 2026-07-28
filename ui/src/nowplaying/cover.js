import subsonic from '../subsonic'

export const getCurrentPlayingEntry = (player) => {
  const queue = player?.queue || []
  const fallbackIndex =
    player?.savedPlayIndex >= 0 && player.savedPlayIndex < queue.length
      ? player.savedPlayIndex
      : 0
  const matchedIndex = queue.findIndex(
    (entry) => entry.uuid === player?.current?.uuid,
  )
  const currentIndex = matchedIndex >= 0 ? matchedIndex : fallbackIndex

  return queue[currentIndex] || player?.current || null
}

export const getNowPlayingCover = (entry, size = 720) => {
  if (!entry) return null
  if (entry.isRadio || !entry.song) return entry.cover || null

  return subsonic.getCoverArtUrl(
    {
      id: entry.trackId,
      updatedAt: entry.song.updatedAt,
      album: entry.song.album,
    },
    size,
  )
}

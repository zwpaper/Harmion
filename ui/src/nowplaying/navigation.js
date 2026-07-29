export const getAlbumTrackPath = (song, currentEntry) => {
  const songId = song?.mediaFileId || song?.id || currentEntry?.trackId
  return song?.albumId && songId
    ? `/album/${song.albumId}/show?track=${encodeURIComponent(songId)}`
    : null
}

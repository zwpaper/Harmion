export const SET_NOTIFICATIONS_STATE = 'SET_NOTIFICATIONS_STATE'
export const SET_TOGGLEABLE_FIELDS = 'SET_TOGGLEABLE_FIELDS'
export const SET_OMITTED_FIELDS = 'SET_OMITTED_FIELDS'
export const SET_SIDEBAR_PLAYLISTS_FAVOURITES =
  'SET_SIDEBAR_PLAYLISTS_FAVOURITES'
export const SET_NOW_PLAYING_BACKGROUND = 'SET_NOW_PLAYING_BACKGROUND'
export const SET_DOWNLOAD_LYRICS = 'SET_DOWNLOAD_LYRICS'

export const setNotificationsState = (enabled) => ({
  type: SET_NOTIFICATIONS_STATE,
  data: enabled,
})

export const setToggleableFields = (obj) => ({
  type: SET_TOGGLEABLE_FIELDS,
  data: obj,
})

export const setOmittedFields = (obj) => ({
  type: SET_OMITTED_FIELDS,
  data: obj,
})

export const setSidebarPlaylistsOnlyFavourites = (enabled) => ({
  type: SET_SIDEBAR_PLAYLISTS_FAVOURITES,
  data: enabled,
})

export const setNowPlayingBackground = (enabled) => ({
  type: SET_NOW_PLAYING_BACKGROUND,
  data: enabled,
})

export const setDownloadLyrics = (enabled) => ({
  type: SET_DOWNLOAD_LYRICS,
  data: enabled,
})

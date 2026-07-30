import React, { useCallback, useEffect, useState } from 'react'
import {
  Button,
  Chip,
  CircularProgress,
  Collapse,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import CloudDownloadOutlinedIcon from '@material-ui/icons/CloudDownloadOutlined'
import SearchIcon from '@material-ui/icons/Search'
import { useTranslate } from 'react-admin'
import { useDispatch } from 'react-redux'
import { setTrackLyrics } from '../actions'
import { downloadLRCLIB, recordLyrics, searchLRCLIB } from '../lyrics/lrclib'
import { formatDuration } from '../utils'

const useStyles = makeStyles(
  (theme) => ({
    root: {
      display: 'contents',
    },
    searchButton: {
      marginLeft: theme.spacing(1),
    },
    collapse: {
      left: theme.spacing(1),
      position: 'absolute',
      right: theme.spacing(1),
      top: theme.spacing(6.5),
      zIndex: 8,
    },
    panel: {
      backdropFilter: 'blur(32px) saturate(1.12)',
      backgroundColor: 'rgba(12,12,17,0.92)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 22,
      boxShadow: '0 24px 70px rgba(0,0,0,0.42)',
      color: '#fff',
      padding: theme.spacing(1.5),
    },
    form: {
      display: 'grid',
      gap: theme.spacing(1),
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      marginBottom: theme.spacing(1),
    },
    input: {
      '& .MuiInputBase-root': {
        color: '#fff',
      },
      '& .MuiInputLabel-root': {
        color: 'rgba(255,255,255,0.48)',
      },
      '& .MuiInputLabel-root.Mui-focused': {
        color: 'rgba(255,255,255,0.78)',
      },
      '& .MuiOutlinedInput-notchedOutline': {
        borderColor: 'rgba(255,255,255,0.16)',
      },
      '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
        borderColor: 'rgba(255,255,255,0.3)',
      },
      '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: 'rgba(255,255,255,0.62)',
      },
    },
    submit: {
      borderRadius: 12,
      color: '#fff',
      minWidth: 88,
    },
    status: {
      color: 'rgba(255,255,255,0.5)',
      padding: theme.spacing(2, 1),
      textAlign: 'center',
    },
    error: {
      color: theme.palette.error.light,
    },
    results: {
      display: 'grid',
      gap: theme.spacing(0.75),
      maxHeight: 'min(320px, 38dvh)',
      overflowY: 'auto',
      padding: theme.spacing(0.5),
      scrollbarColor: 'rgba(255,255,255,0.16) transparent',
      scrollbarWidth: 'thin',
    },
    result: {
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.035)',
      border: '1px solid rgba(255,255,255,0.075)',
      borderRadius: 14,
      display: 'grid',
      gap: theme.spacing(1),
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      padding: theme.spacing(1),
      textAlign: 'left',
    },
    recommended: {
      backgroundColor: 'rgba(255,255,255,0.09)',
      borderColor: 'rgba(255,255,255,0.2)',
    },
    metadata: {
      minWidth: 0,
    },
    title: {
      display: 'block',
      fontSize: '0.86rem',
      fontWeight: 700,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    subtitle: {
      color: 'rgba(255,255,255,0.48)',
      display: 'block',
      fontSize: '0.75rem',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    badges: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: theme.spacing(0.5),
      marginTop: theme.spacing(0.5),
    },
    chip: {
      color: 'rgba(255,255,255,0.7)',
      fontSize: '0.66rem',
      height: 20,
      '&.MuiChip-outlined': {
        borderColor: 'rgba(255,255,255,0.14)',
      },
    },
    saved: {
      color: theme.palette.success.light,
    },
    '@media (prefers-reduced-motion: reduce)': {
      collapse: {
        transition: 'none',
      },
    },
  }),
  { name: 'HarmionLyricsSearch' },
)

const LyricsSearch = ({ trackId, trackName = '' }) => {
  const classes = useStyles()
  const dispatch = useDispatch()
  const translate = useTranslate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(trackName)
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)
  const [downloadedId, setDownloadedId] = useState(null)
  const [records, setRecords] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    setOpen(false)
    setQuery(trackName)
    setHasSearched(false)
    setLoading(false)
    setDownloadingId(null)
    setDownloadedId(null)
    setRecords([])
    setError('')
  }, [trackId, trackName])

  const runSearch = useCallback(
    async (songName) => {
      setLoading(true)
      setHasSearched(true)
      setRecords([])
      setError('')
      try {
        const response = await searchLRCLIB(trackId, songName)
        setRecords(Array.isArray(response.json) ? response.json : [])
      } catch (searchError) {
        setError(
          searchError?.message ||
            translate('nowPlaying.lyricsSearchFailed', {
              _: 'Could not search LRCLIB.',
            }),
        )
      } finally {
        setLoading(false)
      }
    },
    [trackId, translate],
  )

  const toggleSearch = () => {
    const nextOpen = !open
    setOpen(nextOpen)
    if (nextOpen && !hasSearched && !loading) {
      runSearch(query)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!loading) runSearch(query)
  }

  const chooseLyrics = async (record) => {
    setDownloadingId(record.id)
    setDownloadedId(null)
    setError('')
    try {
      const response = await downloadLRCLIB(trackId, record.id)
      const lyric = recordLyrics(response.json)
      if (lyric) {
        dispatch(setTrackLyrics(trackId, lyric))
      }
      setDownloadedId(record.id)
      setOpen(false)
    } catch (downloadError) {
      setError(
        downloadError?.message ||
          translate('nowPlaying.lyricsDownloadFailed', {
            _: 'Could not download these lyrics.',
          }),
      )
    } finally {
      setDownloadingId(null)
    }
  }

  const searchLabel = translate('nowPlaying.searchLyrics', {
    _: 'Search LRCLIB',
  })

  return (
    <div className={classes.root}>
      <Tooltip title={searchLabel}>
        <IconButton
          className={classes.searchButton}
          disabled={!trackId}
          onClick={toggleSearch}
          size="small"
          aria-expanded={open}
          aria-label={searchLabel}
        >
          <SearchIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Collapse className={classes.collapse} in={open}>
        <div className={classes.panel}>
          <form className={classes.form} onSubmit={handleSubmit}>
            <TextField
              autoComplete="off"
              className={classes.input}
              id="lyrics-song-name-search"
              inputProps={{ maxLength: 200 }}
              label={translate('nowPlaying.lyricsSongName', {
                _: 'Song name',
              })}
              onChange={(event) => setQuery(event.target.value)}
              size="small"
              value={query}
              variant="outlined"
            />
            <Button
              className={classes.submit}
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress color="inherit" size={16} />
                ) : (
                  <SearchIcon fontSize="small" />
                )
              }
              type="submit"
              variant="outlined"
            >
              {translate('nowPlaying.lyricsSearchAction', { _: 'Search' })}
            </Button>
          </form>
          {loading && records.length === 0 && (
            <div className={classes.status}>
              {translate('nowPlaying.searchingLyrics', {
                _: 'Searching lyrics…',
              })}
            </div>
          )}
          {!loading && error && (
            <Typography className={`${classes.status} ${classes.error}`}>
              {error}
            </Typography>
          )}
          {!loading && !error && hasSearched && records.length === 0 && (
            <Typography className={classes.status}>
              {translate('nowPlaying.noLyricsMatches', {
                _: 'No LRCLIB matches found.',
              })}
            </Typography>
          )}
          {!loading && records.length > 0 && (
            <div className={classes.results}>
              {records.map((record) => {
                const downloadable =
                  Boolean(record.syncedLyrics || record.plainLyrics) &&
                  !record.instrumental
                const downloading = downloadingId === record.id
                const downloaded = downloadedId === record.id
                return (
                  <div
                    className={`${classes.result} ${
                      record.recommended ? classes.recommended : ''
                    }`}
                    key={record.id}
                  >
                    <div className={classes.metadata}>
                      <span className={classes.title}>{record.trackName}</span>
                      <span className={classes.subtitle}>
                        {[record.artistName, record.albumName]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <div className={classes.badges}>
                        {record.recommended && (
                          <Chip
                            className={classes.chip}
                            color="primary"
                            label={translate('nowPlaying.bestLyricsMatch', {
                              _: 'Best match',
                            })}
                            size="small"
                          />
                        )}
                        <Chip
                          className={classes.chip}
                          label={formatDuration(record.duration || 0)}
                          size="small"
                          variant="outlined"
                        />
                        <Chip
                          className={classes.chip}
                          label={
                            record.syncedLyrics
                              ? translate('nowPlaying.syncedLyrics', {
                                  _: 'Synced',
                                })
                              : record.plainLyrics
                                ? translate('nowPlaying.plainLyrics', {
                                    _: 'Plain',
                                  })
                                : translate('nowPlaying.noLyrics', {
                                    _: 'No lyrics',
                                  })
                          }
                          size="small"
                          variant="outlined"
                        />
                      </div>
                    </div>
                    <Button
                      color="primary"
                      disabled={!downloadable || downloading}
                      onClick={() => chooseLyrics(record)}
                      size="small"
                      startIcon={
                        downloading ? (
                          <CircularProgress size={16} />
                        ) : (
                          <CloudDownloadOutlinedIcon fontSize="small" />
                        )
                      }
                    >
                      <span className={downloaded ? classes.saved : undefined}>
                        {downloaded
                          ? translate('nowPlaying.lyricsSaved', { _: 'Saved' })
                          : translate('nowPlaying.useLyrics', {
                              _: 'Use lyrics',
                            })}
                      </span>
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Collapse>
    </div>
  )
}

export default LyricsSearch

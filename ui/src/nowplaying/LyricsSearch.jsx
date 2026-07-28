import React, { useEffect, useState } from 'react'
import {
  Button,
  Chip,
  CircularProgress,
  Collapse,
  IconButton,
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
    searchButton: {
      marginLeft: theme.spacing(1),
    },
    panel: {
      borderTop: `1px solid ${theme.palette.divider}`,
      marginTop: theme.spacing(1),
      paddingTop: theme.spacing(1),
    },
    status: {
      color: theme.palette.text.secondary,
      padding: theme.spacing(1),
      textAlign: 'center',
    },
    error: {
      color: theme.palette.error.main,
    },
    results: {
      display: 'grid',
      gap: theme.spacing(0.75),
      maxHeight: 'min(260px, 30dvh)',
      overflowY: 'auto',
      padding: theme.spacing(0.5),
    },
    result: {
      alignItems: 'center',
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.shape.borderRadius,
      display: 'grid',
      gap: theme.spacing(1),
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      padding: theme.spacing(1),
      textAlign: 'left',
    },
    recommended: {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.action.selected,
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
      color: theme.palette.text.secondary,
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
      height: 20,
      fontSize: '0.66rem',
    },
    saved: {
      color: theme.palette.success.main,
    },
  }),
  { name: 'NDLyricsSearch' },
)

const LyricsSearch = ({ trackId }) => {
  const classes = useStyles()
  const dispatch = useDispatch()
  const translate = useTranslate()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)
  const [downloadedId, setDownloadedId] = useState(null)
  const [records, setRecords] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    setOpen(false)
    setLoading(false)
    setDownloadingId(null)
    setDownloadedId(null)
    setRecords([])
    setError('')
  }, [trackId])

  const toggleSearch = async () => {
    const nextOpen = !open
    setOpen(nextOpen)
    if (!nextOpen || records.length > 0 || loading) return

    setLoading(true)
    setError('')
    try {
      const response = await searchLRCLIB(trackId)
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

  return (
    <>
      <Tooltip
        title={translate('nowPlaying.searchLyrics', {
          _: 'Search LRCLIB',
        })}
      >
        <IconButton
          className={classes.searchButton}
          disabled={!trackId}
          onClick={toggleSearch}
          size="small"
          aria-label={translate('nowPlaying.searchLyrics', {
            _: 'Search LRCLIB',
          })}
        >
          <SearchIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Collapse in={open}>
        <div className={classes.panel}>
          {loading && (
            <div className={classes.status}>
              <CircularProgress size={22} />
            </div>
          )}
          {!loading && error && (
            <Typography className={`${classes.status} ${classes.error}`}>
              {error}
            </Typography>
          )}
          {!loading && !error && records.length === 0 && (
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
    </>
  )
}

export default LyricsSearch

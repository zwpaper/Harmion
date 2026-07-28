import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ButtonBase,
  Chip,
  IconButton,
  Paper,
  Slider,
  Typography,
} from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import AlbumIcon from '@material-ui/icons/Album'
import EqualizerIcon from '@material-ui/icons/Equalizer'
import PauseRoundedIcon from '@material-ui/icons/PauseRounded'
import PlayArrowRoundedIcon from '@material-ui/icons/PlayArrowRounded'
import SkipNextRoundedIcon from '@material-ui/icons/SkipNextRounded'
import SkipPreviousRoundedIcon from '@material-ui/icons/SkipPreviousRounded'
import { Title, useTranslate } from 'react-admin'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import config from '../config'
import { formatDuration } from '../utils'
import { usePlaybackInstance } from '../audioplayer/playbackInstance'
import LyricsPanel from './LyricsPanel'
import NowPlayingControls from './NowPlayingControls'
import { parseLyrics } from './lyrics'
import { getCurrentPlayingEntry, getNowPlayingCover } from './cover'

const useStyles = makeStyles(
  (theme) => ({
    page: {
      boxSizing: 'border-box',
      height: 'calc(100dvh - 64px)',
      isolation: 'isolate',
      margin: '0 auto',
      maxWidth: 1680,
      overflow: 'hidden',
      padding: theme.spacing(1.5, 3, 2),
      position: 'relative',
      width: '100%',
      [theme.breakpoints.down('sm')]: {
        height: 'auto',
        minHeight: 'calc(100vh - 64px)',
        overflow: 'visible',
        padding: theme.spacing(1),
      },
    },
    layout: {
      alignItems: 'start',
      display: 'grid',
      gap: theme.spacing(3),
      gridTemplateColumns: 'minmax(0, 1.7fr) minmax(320px, 0.8fr)',
      height: '100%',
      minHeight: 0,
      position: 'relative',
      zIndex: 1,
      [theme.breakpoints.down('sm')]: {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: theme.spacing(2),
        height: 'auto',
      },
    },
    surface: {
      backgroundColor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.shape.borderRadius * 2,
      boxShadow: 'none',
    },
    hero: {
      alignItems: 'center',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
      overflow: 'hidden',
      padding: theme.spacing(0, 2),
      [theme.breakpoints.down('xs')]: {
        height: 'auto',
        overflow: 'visible',
        padding: theme.spacing(2),
      },
    },
    eyebrow: {
      color: theme.palette.primary.main,
      fontSize: '0.72rem',
      fontWeight: 700,
      letterSpacing: '0.14em',
      marginBottom: theme.spacing(1),
      textTransform: 'uppercase',
    },
    artworkFrame: {
      alignItems: 'center',
      aspectRatio: '1 / 1',
      backgroundColor: theme.palette.action.hover,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: '50%',
      display: 'flex',
      justifyContent: 'center',
      maxWidth: 680,
      overflow: 'hidden',
      width: (props) =>
        props.hasLyrics
          ? 'min(100%, clamp(140px, calc(100dvh - 680px), 520px))'
          : 'min(100%, clamp(240px, calc(100dvh - 380px), 680px))',
      [theme.breakpoints.down('sm')]: {
        maxWidth: 560,
        width: 'min(78vw, 100%)',
      },
    },
    artwork: {
      animation: '$rotateArtwork 24s linear infinite',
      height: '100%',
      objectFit: 'cover',
      width: '100%',
    },
    artworkPaused: {
      animationPlayState: 'paused',
    },
    artworkIcon: {
      color: theme.palette.text.disabled,
      fontSize: 112,
    },
    heroTitle: {
      fontSize: 'clamp(1.3rem, 2.5vw, 1.85rem)',
      fontWeight: 700,
      lineHeight: 1.2,
      marginTop: theme.spacing(1.5),
      maxWidth: '100%',
      overflow: 'hidden',
      textAlign: 'center',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    heroArtist: {
      color: theme.palette.text.secondary,
      marginBottom: theme.spacing(1),
      marginTop: theme.spacing(0.5),
      textAlign: 'center',
    },
    lyricsWrap: {
      width: '100%',
    },
    progress: {
      borderTop: `1px solid ${theme.palette.divider}`,
      marginTop: theme.spacing(1),
      paddingTop: theme.spacing(1),
      width: '100%',
    },
    slider: {
      color: theme.palette.primary.main,
      padding: theme.spacing(1.5, 0),
    },
    timeRow: {
      color: theme.palette.text.secondary,
      display: 'flex',
      fontSize: '0.76rem',
      justifyContent: 'space-between',
      marginTop: theme.spacing(-0.5),
    },
    controls: {
      alignItems: 'center',
      display: 'flex',
      justifyContent: 'center',
      marginTop: theme.spacing(0.5),
    },
    controlButton: {
      color: theme.palette.text.primary,
      margin: theme.spacing(0, 0.5),
    },
    playButton: {
      backgroundColor: theme.palette.primary.main,
      color: theme.palette.primary.contrastText,
      margin: theme.spacing(0, 1),
      padding: theme.spacing(1.25),
      '&:hover': {
        backgroundColor: theme.palette.primary.dark,
      },
    },
    side: {
      display: 'grid',
      gap: theme.spacing(2),
      gridTemplateRows: 'auto minmax(0, 1fr)',
      height: '100%',
      minWidth: 0,
      minHeight: 0,
      [theme.breakpoints.down('sm')]: {
        height: 'auto',
      },
    },
    details: {
      padding: theme.spacing(2.5),
    },
    sectionHeading: {
      fontSize: '1rem',
      fontWeight: 700,
      marginBottom: theme.spacing(2),
    },
    queueHeading: {
      marginBottom: 0,
    },
    detailGrid: {
      display: 'grid',
      gap: theme.spacing(1.5, 2),
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      [theme.breakpoints.down('xs')]: {
        gridTemplateColumns: 'minmax(0, 1fr)',
      },
    },
    detail: {
      minWidth: 0,
    },
    detailLabel: {
      color: theme.palette.text.secondary,
      fontSize: '0.7rem',
      fontWeight: 700,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    },
    detailValue: {
      color: theme.palette.text.primary,
      display: 'block',
      marginTop: theme.spacing(0.25),
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    detailLink: {
      color: 'inherit',
      textDecoration: 'none',
      '&:hover': {
        color: theme.palette.primary.main,
      },
    },
    quality: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: theme.spacing(0.75),
      marginTop: theme.spacing(2),
    },
    qualityChip: {
      borderColor: theme.palette.divider,
    },
    queue: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      overflow: 'hidden',
      [theme.breakpoints.down('sm')]: {
        minHeight: 280,
      },
    },
    queueHeader: {
      alignItems: 'baseline',
      borderBottom: `1px solid ${theme.palette.divider}`,
      display: 'flex',
      justifyContent: 'space-between',
      padding: theme.spacing(2, 2.5),
    },
    queueCount: {
      color: theme.palette.text.secondary,
      fontSize: '0.78rem',
    },
    queueList: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
      padding: theme.spacing(0.75),
      [theme.breakpoints.down('sm')]: {
        flex: 'none',
        maxHeight: 520,
      },
    },
    queueItem: {
      borderRadius: theme.shape.borderRadius,
      display: 'grid',
      gap: theme.spacing(1.25),
      gridTemplateColumns: '48px minmax(0, 1fr) 28px',
      justifyItems: 'stretch',
      padding: theme.spacing(0.75, 1),
      textAlign: 'left',
      width: '100%',
      '&:hover': {
        backgroundColor: theme.palette.action.hover,
      },
    },
    queueItemActive: {
      backgroundColor: theme.palette.action.selected,
    },
    queueCover: {
      backgroundColor: theme.palette.action.hover,
      borderRadius: theme.shape.borderRadius,
      height: 48,
      objectFit: 'cover',
      width: 48,
    },
    queueCoverFallback: {
      alignItems: 'center',
      color: theme.palette.text.disabled,
      display: 'flex',
      justifyContent: 'center',
    },
    queueText: {
      alignSelf: 'center',
      minWidth: 0,
    },
    queueTitle: {
      display: 'block',
      fontSize: '0.9rem',
      fontWeight: 600,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    queueSubtitle: {
      color: theme.palette.text.secondary,
      display: 'block',
      fontSize: '0.76rem',
      marginTop: 2,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    queueState: {
      alignItems: 'center',
      color: theme.palette.primary.main,
      display: 'flex',
      justifyContent: 'center',
    },
    empty: {
      alignItems: 'center',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      minHeight: 'calc(100vh - 180px)',
      padding: theme.spacing(4),
      textAlign: 'center',
    },
    emptyIcon: {
      color: theme.palette.text.disabled,
      fontSize: 96,
      marginBottom: theme.spacing(2),
    },
    emptyText: {
      color: theme.palette.text.secondary,
      marginTop: theme.spacing(1),
      maxWidth: 420,
    },
    '@keyframes rotateArtwork': {
      from: { transform: 'rotate(0deg)' },
      to: { transform: 'rotate(360deg)' },
    },
    '@media (prefers-reduced-motion: reduce)': {
      artwork: {
        animation: 'none',
      },
    },
  }),
  { name: 'NDNowPlaying' },
)

const usePlaybackClock = (instance, currentEntry) => {
  const [clock, setClock] = useState({
    currentTime: 0,
    duration: currentEntry?.duration || 0,
    muted: false,
    paused: true,
    volume: 1,
  })

  useEffect(() => {
    if (!instance) {
      setClock({
        currentTime: 0,
        duration: currentEntry?.duration || 0,
        muted: false,
        paused: true,
        volume: 1,
      })
      return undefined
    }

    const sync = () =>
      setClock({
        currentTime: Number.isFinite(instance.currentTime)
          ? instance.currentTime
          : 0,
        duration:
          Number.isFinite(instance.duration) && instance.duration > 0
            ? instance.duration
            : currentEntry?.duration || 0,
        muted: instance.muted,
        paused: instance.paused,
        volume: Number.isFinite(instance.volume) ? instance.volume : 1,
      })

    sync()
    const events = [
      'durationchange',
      'ended',
      'loadedmetadata',
      'pause',
      'play',
      'playing',
      'timeupdate',
      'volumechange',
    ]
    events.forEach((event) => instance.addEventListener(event, sync))
    return () =>
      events.forEach((event) => instance.removeEventListener(event, sync))
  }, [instance, currentEntry?.duration, currentEntry?.uuid])

  return clock
}

const Detail = ({ label, children, classes }) => {
  if (children === null || children === undefined || children === '')
    return null
  return (
    <div className={classes.detail}>
      <div className={classes.detailLabel}>{label}</div>
      <div className={classes.detailValue}>{children}</div>
    </div>
  )
}

const NowPlaying = () => {
  const translate = useTranslate()
  const player = useSelector((state) => state.player)
  const instance = usePlaybackInstance()
  const [seekValue, setSeekValue] = useState(null)
  const queue = player.queue || []
  const currentEntry = getCurrentPlayingEntry(player)
  const song = currentEntry?.song
  const hasLyrics = useMemo(
    () =>
      parseLyrics(
        currentEntry?.downloadedLyric ? '' : song?.lyrics,
        currentEntry?.downloadedLyric || currentEntry?.lyric,
      ).length > 0,
    [currentEntry?.downloadedLyric, currentEntry?.lyric, song?.lyrics],
  )
  const classes = useStyles({ hasLyrics })
  const clock = usePlaybackClock(instance, currentEntry)
  const duration = clock.duration || currentEntry?.duration || 0
  const displayedTime = seekValue ?? Math.min(clock.currentTime, duration || 0)
  const isPlaying = Boolean(instance && !clock.paused)
  const title = song?.title || currentEntry?.name || ''
  const subtitle = song?.tags?.subtitle
  const fullTitle = title + (subtitle ? ` (${subtitle})` : '')
  const cover = useMemo(() => getNowPlayingCover(currentEntry), [currentEntry])

  const handleToggle = useCallback(() => {
    if (!instance) return
    if (instance.togglePlay) {
      instance.togglePlay()
    } else if (instance.paused) {
      instance.play()
    } else {
      instance.pause()
    }
  }, [instance])

  const handleSeek = useCallback(
    (_, value) => {
      if (!instance || !duration) return
      instance.currentTime = value
      setSeekValue(null)
    },
    [duration, instance],
  )

  const quality = [
    song?.suffix?.toUpperCase(),
    song?.bitRate ? `${song.bitRate} kbps` : null,
    song?.bitDepth ? `${song.bitDepth}-bit` : null,
    song?.sampleRate
      ? `${Number(song.sampleRate / 1000).toLocaleString()} kHz`
      : null,
  ].filter(Boolean)

  if (!currentEntry || !song) {
    return (
      <main className={classes.page}>
        <Title
          title={`Navidrome - ${translate('nowPlaying.title', {
            _: 'Now Playing',
          })}`}
        />
        <Paper className={clsx(classes.surface, classes.empty)}>
          <AlbumIcon className={classes.emptyIcon} />
          <Typography variant="h5">
            {translate('nowPlaying.empty', { _: 'Nothing playing' })}
          </Typography>
          <Typography className={classes.emptyText}>
            {translate('nowPlaying.emptyHint', {
              _: 'Choose a song to start a play queue.',
            })}
          </Typography>
        </Paper>
      </main>
    )
  }

  return (
    <main className={classes.page}>
      <Title
        title={`Navidrome - ${translate('nowPlaying.title', {
          _: 'Now Playing',
        })}`}
      />
      <div className={classes.layout}>
        <section className={classes.hero}>
          <Typography className={classes.eyebrow}>
            {translate('nowPlaying.title', { _: 'Now Playing' })}
          </Typography>
          <div className={classes.artworkFrame}>
            {cover ? (
              <img
                alt={song.album || fullTitle}
                className={clsx(
                  classes.artwork,
                  (!isPlaying || !config.enableCoverAnimation) &&
                    classes.artworkPaused,
                )}
                draggable={false}
                src={cover}
              />
            ) : (
              <AlbumIcon className={classes.artworkIcon} />
            )}
          </div>
          <Typography className={classes.heroTitle}>{fullTitle}</Typography>
          <Typography className={classes.heroArtist}>{song.artist}</Typography>

          <div className={classes.lyricsWrap}>
            <LyricsPanel
              structuredLyrics={song.lyrics}
              downloadedLyric={currentEntry.downloadedLyric}
              lyric={currentEntry.lyric}
              currentTime={clock.currentTime}
              trackId={currentEntry.trackId}
            />
          </div>

          <div className={classes.progress}>
            <Slider
              className={classes.slider}
              disabled={!duration || currentEntry.isRadio}
              max={duration || 1}
              min={0}
              onChange={(_, value) => setSeekValue(value)}
              onChangeCommitted={handleSeek}
              value={displayedTime}
              aria-label={translate('nowPlaying.progress', {
                _: 'Playback progress',
              })}
            />
            <div className={classes.timeRow}>
              <span>{formatDuration(displayedTime || 0)}</span>
              <span>
                {currentEntry.isRadio
                  ? translate('nowPlaying.live', { _: 'Live' })
                  : formatDuration(duration || 0)}
              </span>
            </div>
            <div className={classes.controls}>
              <IconButton
                className={classes.controlButton}
                disabled={!instance || queue.length < 2}
                onClick={() => instance?.playPrev?.()}
                aria-label={translate('player.previousTrackText', {
                  _: 'Previous track',
                })}
              >
                <SkipPreviousRoundedIcon />
              </IconButton>
              <IconButton
                className={classes.playButton}
                disabled={!instance}
                onClick={handleToggle}
                aria-label={
                  isPlaying
                    ? translate('player.clickToPauseText', { _: 'Pause' })
                    : translate('player.clickToPlayText', { _: 'Play' })
                }
              >
                {isPlaying ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
              </IconButton>
              <IconButton
                className={classes.controlButton}
                disabled={!instance || queue.length < 2}
                onClick={() => instance?.playNext?.()}
                aria-label={translate('player.nextTrackText', {
                  _: 'Next track',
                })}
              >
                <SkipNextRoundedIcon />
              </IconButton>
            </div>
            <NowPlayingControls
              currentEntry={currentEntry}
              instance={instance}
              muted={clock.muted}
              volume={clock.volume}
            />
          </div>
        </section>

        <aside className={classes.side}>
          <Paper
            component="section"
            className={clsx(classes.surface, classes.details)}
          >
            <Typography className={classes.sectionHeading}>
              {translate('nowPlaying.details', { _: 'Playing details' })}
            </Typography>
            <div className={classes.detailGrid}>
              <Detail
                classes={classes}
                label={translate('resources.song.fields.artist')}
              >
                {song.artistId ? (
                  <Link
                    className={classes.detailLink}
                    to={`/artist/${song.artistId}/show`}
                  >
                    {song.artist}
                  </Link>
                ) : (
                  song.artist
                )}
              </Detail>
              <Detail
                classes={classes}
                label={translate('resources.song.fields.album')}
              >
                {song.albumId ? (
                  <Link
                    className={classes.detailLink}
                    to={`/album/${song.albumId}/show`}
                  >
                    {song.album}
                  </Link>
                ) : (
                  song.album
                )}
              </Detail>
              <Detail
                classes={classes}
                label={translate('resources.song.fields.year')}
              >
                {song.year}
              </Detail>
              <Detail
                classes={classes}
                label={translate('resources.song.fields.genre')}
              >
                {song.genre}
              </Detail>
              <Detail
                classes={classes}
                label={translate('resources.song.fields.trackNumber')}
              >
                {song.trackNumber}
              </Detail>
              <Detail
                classes={classes}
                label={translate('resources.song.fields.duration')}
              >
                {currentEntry.isRadio ? null : formatDuration(duration || 0)}
              </Detail>
            </div>
            {quality.length > 0 && (
              <div className={classes.quality}>
                {quality.map((value) => (
                  <Chip
                    className={classes.qualityChip}
                    key={value}
                    label={value}
                    size="small"
                    variant="outlined"
                  />
                ))}
              </div>
            )}
          </Paper>

          <Paper
            component="section"
            className={clsx(classes.surface, classes.queue)}
          >
            <div className={classes.queueHeader}>
              <Typography
                className={clsx(classes.sectionHeading, classes.queueHeading)}
              >
                {translate('nowPlaying.queue', { _: 'Play queue' })}
              </Typography>
              <span className={classes.queueCount}>
                {translate('nowPlaying.queueCount', {
                  _: '%{smart_count} track |||| %{smart_count} tracks',
                  smart_count: queue.length,
                })}
              </span>
            </div>
            <div className={classes.queueList}>
              {queue.map((entry, index) => {
                const entrySong = entry.song || {}
                const active = entry.uuid === currentEntry.uuid
                return (
                  <ButtonBase
                    className={clsx(
                      classes.queueItem,
                      active && classes.queueItemActive,
                    )}
                    key={entry.uuid || `${entry.trackId}-${index}`}
                    onClick={() => instance?.playByIndex?.(index)}
                    aria-current={active ? 'true' : undefined}
                  >
                    {entry.cover ? (
                      <img
                        alt=""
                        className={classes.queueCover}
                        draggable={false}
                        src={entry.cover}
                      />
                    ) : (
                      <div
                        className={clsx(
                          classes.queueCover,
                          classes.queueCoverFallback,
                        )}
                      >
                        <AlbumIcon fontSize="small" />
                      </div>
                    )}
                    <span className={classes.queueText}>
                      <span className={classes.queueTitle}>
                        {entrySong.title || entry.name}
                      </span>
                      <span className={classes.queueSubtitle}>
                        {entrySong.artist || entry.singer}
                        {entrySong.album ? ` · ${entrySong.album}` : ''}
                      </span>
                    </span>
                    <span className={classes.queueState}>
                      {active && <EqualizerIcon fontSize="small" />}
                    </span>
                  </ButtonBase>
                )
              })}
            </div>
          </Paper>
        </aside>
      </div>
    </main>
  )
}

export default NowPlaying

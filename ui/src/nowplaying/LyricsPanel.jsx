import React, { useEffect, useMemo, useRef } from 'react'
import { Typography } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { activeLyricIndex, parseLyrics } from './lyrics'
import LyricsSearch from './LyricsSearch'

const useStyles = makeStyles(
  (theme) => ({
    root: {
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
      overflow: 'hidden',
      padding: theme.spacing(1.5, 1.25, 1),
      position: 'relative',
      width: '100%',
      '& .MuiIconButton-root': {
        color: 'rgba(255,255,255,0.48)',
      },
    },
    heading: {
      alignItems: 'center',
      color: 'rgba(255,255,255,0.42)',
      display: 'flex',
      flexShrink: 0,
      fontSize: '0.67rem',
      fontWeight: 700,
      letterSpacing: '0.16em',
      marginBottom: theme.spacing(0.5),
      textTransform: 'uppercase',
    },
    headingText: {
      flex: 1,
    },
    empty: {
      alignItems: 'center',
      color: 'rgba(255,255,255,0.42)',
      display: 'flex',
      flex: 1,
      justifyContent: 'center',
      padding: theme.spacing(2),
      textAlign: 'center',
    },
    lines: {
      flex: 1,
      maskImage:
        'linear-gradient(to bottom, transparent 0%, #000 11%, #000 89%, transparent 100%)',
      minHeight: 0,
      overflowY: 'auto',
      padding: '42% 0',
      scrollBehavior: 'smooth',
      scrollbarWidth: 'none',
      '&::-webkit-scrollbar': {
        display: 'none',
      },
    },
    line: {
      color: '#fff',
      fontSize: 'clamp(1.02rem, 1.45vw, 1.42rem)',
      fontWeight: 550,
      lineHeight: 1.35,
      minHeight: '1.35em',
      opacity: 0.2,
      padding: theme.spacing(0.8, 0.5, 0.8, 0),
      position: 'relative',
      textAlign: 'left',
      transform: 'translateX(0)',
      transformOrigin: 'left center',
      transition: theme.transitions.create(
        ['color', 'font-size', 'font-weight', 'opacity', 'transform'],
        { duration: 520, easing: theme.transitions.easing.easeOut },
      ),
    },
    nearby: {
      opacity: 0.48,
    },
    distanceTwo: {
      transform: 'translateX(5px)',
    },
    distanceOne: {
      transform: 'translateX(11px)',
    },
    unsynced: {
      opacity: 0.62,
    },
    active: {
      fontSize: 'clamp(1.28rem, 1.95vw, 1.9rem)',
      fontWeight: 720,
      opacity: 1,
      textShadow: '0 7px 24px rgba(0,0,0,0.3)',
      transform: 'translateX(18px)',
    },
    passed: {
      opacity: 0.29,
    },
    '@media (prefers-reduced-motion: reduce)': {
      lines: {
        scrollBehavior: 'auto',
      },
      line: {
        transition: 'none',
      },
    },
  }),
  { name: 'HarmionNowPlayingLyrics' },
)

const LyricsPanel = ({
  structuredLyrics,
  downloadedLyric,
  lyric,
  currentTime,
  trackId,
  trackTitle,
  className,
}) => {
  const classes = useStyles()
  const translate = useTranslate()
  const activeRef = useRef(null)
  const linesRef = useRef(null)
  const lines = useMemo(
    () =>
      downloadedLyric
        ? parseLyrics('', downloadedLyric)
        : parseLyrics(structuredLyrics, lyric),
    [downloadedLyric, structuredLyrics, lyric],
  )
  const activeIndex = activeLyricIndex(lines, currentTime)
  const hasSyncedLines = lines.some((line) => line.time != null)

  useEffect(() => {
    const container = linesRef.current
    const activeLine = activeRef.current
    if (!container || !activeLine) return

    container.scrollTop =
      activeLine.offsetTop -
      container.offsetTop -
      container.clientHeight / 2 +
      activeLine.clientHeight / 2
  }, [activeIndex])

  return (
    <section className={clsx(classes.root, className)} aria-label="lyrics">
      <Typography className={classes.heading} component="div">
        <span className={classes.headingText}>
          {translate('nowPlaying.lyrics', { _: 'Lyrics' })}
        </span>
        <LyricsSearch trackId={trackId} trackName={trackTitle} />
      </Typography>
      {lines.length > 0 ? (
        <div className={classes.lines} ref={linesRef}>
          {lines.map((line, index) => (
            <div
              className={clsx(
                classes.line,
                !hasSyncedLines && classes.unsynced,
                Math.abs(index - activeIndex) <= 2 && classes.nearby,
                Math.abs(index - activeIndex) === 2 && classes.distanceTwo,
                Math.abs(index - activeIndex) === 1 && classes.distanceOne,
                index < activeIndex && classes.passed,
                index === activeIndex && classes.active,
              )}
              key={`${line.time ?? 'line'}-${index}`}
              ref={index === activeIndex ? activeRef : null}
              aria-current={index === activeIndex ? 'true' : undefined}
            >
              {line.text}
            </div>
          ))}
        </div>
      ) : (
        <Typography className={classes.empty}>
          {translate('nowPlaying.noLyrics', { _: 'No lyrics' })}
        </Typography>
      )}
    </section>
  )
}

export default LyricsPanel

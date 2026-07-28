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
      width: '100%',
      borderTop: `1px solid ${theme.palette.divider}`,
      paddingTop: theme.spacing(2),
    },
    heading: {
      alignItems: 'center',
      color: theme.palette.text.secondary,
      display: 'flex',
      fontSize: '0.72rem',
      fontWeight: 700,
      letterSpacing: '0.12em',
      marginBottom: theme.spacing(1),
      textTransform: 'uppercase',
    },
    headingText: {
      flex: 1,
    },
    empty: {
      color: theme.palette.text.secondary,
      padding: theme.spacing(1),
      textAlign: 'center',
    },
    lines: {
      maxHeight: 'clamp(120px, 24dvh, 240px)',
      overflowY: 'auto',
      padding: theme.spacing(1, 0),
      scrollBehavior: 'smooth',
      scrollbarWidth: 'none',
      '&::-webkit-scrollbar': {
        display: 'none',
      },
    },
    line: {
      color: theme.palette.text.secondary,
      fontSize: '0.98rem',
      lineHeight: 1.55,
      minHeight: '1.55em',
      padding: theme.spacing(0.25, 1),
      textAlign: 'center',
      transition: theme.transitions.create(['color', 'font-weight'], {
        duration: theme.transitions.duration.short,
      }),
    },
    active: {
      color: theme.palette.text.primary,
      fontWeight: 700,
    },
    '@media (prefers-reduced-motion: reduce)': {
      lines: {
        scrollBehavior: 'auto',
      },
    },
  }),
  { name: 'NDNowPlayingLyrics' },
)

const LyricsPanel = ({
  structuredLyrics,
  downloadedLyric,
  lyric,
  currentTime,
  trackId,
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
    <section className={classes.root} aria-label="lyrics">
      <Typography className={classes.heading} component="div">
        <span className={classes.headingText}>
          {translate('nowPlaying.lyrics', { _: 'Lyrics' })}
        </span>
        <LyricsSearch trackId={trackId} />
      </Typography>
      {lines.length > 0 ? (
        <div className={classes.lines} ref={linesRef}>
          {lines.map((line, index) => (
            <div
              className={clsx(
                classes.line,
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

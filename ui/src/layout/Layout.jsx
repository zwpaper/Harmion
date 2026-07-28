import React, { useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Layout as RALayout, toggleSidebar } from 'react-admin'
import { fade, makeStyles } from '@material-ui/core/styles'
import { HotKeys } from 'react-hotkeys'
import { useLocation } from 'react-router-dom'
import Menu from './Menu'
import AppBar from './AppBar'
import Notification from './Notification'
import useCurrentTheme from '../themes/useCurrentTheme'
import { useSearchRefocus } from '../common'
import { getCurrentPlayingEntry, getNowPlayingCover } from '../nowplaying/cover'

const useStyles = makeStyles({
  viewport: {
    backgroundColor: (props) => props.surfaceColor,
    minHeight: '100vh',
    position: 'relative',
  },
  backdrop: {
    inset: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
    position: 'fixed',
    zIndex: 0,
  },
  backdropImage: {
    filter: 'blur(43.2px) saturate(1.05)',
    height: '100%',
    objectFit: 'cover',
    opacity: 0.86,
    transform: 'scale(1.12)',
    width: '100%',
  },
  backdropOverlay: {
    background: (props) => `linear-gradient(
      180deg,
      ${fade(props.surfaceColor, 0.7)} 0%,
      ${fade(props.surfaceColor, 0.82)} 100%
    )`,
    inset: 0,
    position: 'absolute',
  },
  root: {
    backgroundColor: (props) =>
      props.showArtworkBackground ? 'transparent' : undefined,
    paddingBottom: (props) => (props.addPadding ? '80px' : 0),
    position: 'relative',
    zIndex: 1,
    '& #main-content': {
      backgroundColor: (props) =>
        props.showArtworkBackground ? 'transparent' : undefined,
    },
    '& .MuiDrawer-paper': {
      backdropFilter: (props) =>
        props.showArtworkBackground ? 'blur(18px)' : undefined,
      backgroundColor: (props) =>
        props.showArtworkBackground
          ? fade(props.surfaceColor, 0.82)
          : undefined,
    },
    '@media (min-width: 960px)': {
      height: (props) => (props.fitViewport ? '100dvh' : undefined),
      overflow: (props) => (props.fitViewport ? 'hidden' : undefined),
    },
  },
})

const Layout = (props) => {
  const theme = useCurrentTheme()
  const player = useSelector((state) => state.player)
  const queue = player?.queue || []
  const nowPlayingBackground = useSelector(
    (state) => state.settings?.nowPlayingBackground !== false,
  )
  const location = useLocation()
  const fitViewport = location.pathname === '/now-playing'
  const currentEntry = getCurrentPlayingEntry(player)
  const surfaceColor =
    theme.palette?.background?.default ||
    (theme.palette?.type === 'dark' ? '#303030' : '#fafafa')
  const backgroundUrl = useMemo(
    () =>
      fitViewport && nowPlayingBackground
        ? getNowPlayingCover(currentEntry)
        : null,
    [currentEntry, fitViewport, nowPlayingBackground],
  )
  const classes = useStyles({
    addPadding: queue.length > 0 && !fitViewport,
    fitViewport,
    showArtworkBackground: Boolean(backgroundUrl),
    surfaceColor,
  })
  const dispatch = useDispatch()
  useSearchRefocus()

  const keyHandlers = {
    TOGGLE_MENU: useCallback(() => dispatch(toggleSidebar()), [dispatch]),
  }

  return (
    <HotKeys handlers={keyHandlers}>
      <div className={classes.viewport}>
        {backgroundUrl && (
          <div className={classes.backdrop} aria-hidden="true">
            <img alt="" className={classes.backdropImage} src={backgroundUrl} />
            <div className={classes.backdropOverlay} />
          </div>
        )}
        <RALayout
          {...props}
          className={classes.root}
          menu={Menu}
          appBar={AppBar}
          theme={theme}
          notification={Notification}
        />
      </div>
    </HotKeys>
  )
}

export default Layout

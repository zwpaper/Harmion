import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Layout as RALayout,
  setSidebarVisibility,
  toggleSidebar,
} from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { HotKeys } from 'react-hotkeys'
import { useLocation } from 'react-router-dom'
import Menu from './Menu'
import AppBar from './AppBar'
import Notification from './Notification'
import useCurrentTheme from '../themes/useCurrentTheme'
import { useSearchRefocus } from '../common'
import { getCurrentPlayingEntry, getNowPlayingCover } from '../nowplaying/cover'
import { useArtworkPalette } from '../nowplaying/palette'

const useStyles = makeStyles((theme) => ({
  viewport: {
    backgroundColor: (props) =>
      props.fitViewport ? '#07070a' : props.surfaceColor,
    minHeight: '100vh',
    position: 'relative',
    transition: 'background-color 500ms ease',
  },
  backdrop: {
    inset: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
    position: 'fixed',
    zIndex: 0,
  },
  ambientBlob: {
    aspectRatio: '1 / 1',
    borderRadius: '50%',
    filter: 'blur(84px) saturate(1.22) brightness(1.16)',
    opacity: 0.54,
    position: 'absolute',
    transition: 'background-color 1200ms ease',
    width: '58vmax',
    willChange: 'transform',
  },
  ambientBlobOne: {
    animation: '$ambientDriftOne 22s ease-in-out infinite alternate',
    left: '-18vmax',
    top: '-24vmax',
  },
  ambientBlobTwo: {
    animation: '$ambientDriftTwo 28s ease-in-out infinite alternate',
    bottom: '-30vmax',
    right: '-17vmax',
  },
  ambientBlobThree: {
    animation: '$ambientDriftThree 32s ease-in-out infinite alternate',
    left: '36%',
    opacity: 0.32,
    top: '30%',
    width: '38vmax',
  },
  backdropImage: {
    filter: 'blur(68px) saturate(1.05) brightness(1.08)',
    height: '100%',
    objectFit: 'cover',
    opacity: 0.18,
    transform: 'scale(1.18)',
    width: '100%',
  },
  backdropOverlay: {
    background:
      'linear-gradient(180deg, rgba(5, 5, 8, 0.16) 0%, rgba(7, 7, 10, 0.4) 58%, rgba(5, 5, 8, 0.68) 100%)',
    inset: 0,
    position: 'absolute',
  },
  root: {
    backgroundColor: (props) =>
      props.showArtworkBackground ? 'transparent' : undefined,
    minHeight: (props) => (props.addPadding ? 'calc(100vh - 80px)' : undefined),
    position: 'relative',
    zIndex: 1,
    '& #main-content': {
      backgroundColor: (props) =>
        props.showArtworkBackground ? 'transparent' : undefined,
      boxSizing: 'border-box',
      paddingBottom: (props) => (props.addPadding ? '80px' : undefined),
    },
    '& #react-admin-title': {
      opacity: (props) => (props.fitViewport ? 0 : 1),
      transition: theme.transitions.create('opacity'),
    },
    '& .MuiAppBar-root': {
      backdropFilter: (props) =>
        props.fitViewport ? 'blur(24px) saturate(1.15)' : undefined,
      backgroundColor: (props) =>
        props.fitViewport ? '#07070a !important' : undefined,
      backgroundImage: (props) => (props.fitViewport ? 'none' : undefined),
      borderBottom: (props) =>
        props.fitViewport ? '1px solid rgba(255,255,255,0.045)' : undefined,
      boxShadow: (props) => (props.fitViewport ? 'none' : undefined),
      color: (props) => (props.fitViewport ? '#fff' : undefined),
    },
    '& .MuiDrawer-paper': {
      backdropFilter: (props) =>
        props.fitViewport ? 'blur(28px) saturate(1.1)' : undefined,
      backgroundColor: (props) =>
        props.fitViewport ? 'rgba(10, 10, 14, 0.82)' : undefined,
      borderRightColor: (props) =>
        props.fitViewport ? 'rgba(255,255,255,0.08)' : undefined,
    },
    '@media (min-width: 960px)': {
      height: (props) => (props.fitViewport ? '100dvh' : undefined),
      overflow: (props) => (props.fitViewport ? 'hidden' : undefined),
    },
  },
  '@keyframes ambientDriftOne': {
    from: { transform: 'translate3d(0, 0, 0) scale(1)' },
    to: { transform: 'translate3d(14vmax, 9vmax, 0) scale(1.12)' },
  },
  '@keyframes ambientDriftTwo': {
    from: { transform: 'translate3d(0, 0, 0) scale(1.08)' },
    to: { transform: 'translate3d(-12vmax, -8vmax, 0) scale(0.94)' },
  },
  '@keyframes ambientDriftThree': {
    from: { transform: 'translate3d(-5vmax, 3vmax, 0)' },
    to: { transform: 'translate3d(8vmax, -7vmax, 0)' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    ambientBlob: {
      animation: 'none',
    },
  },
}))

const Layout = (props) => {
  const theme = useCurrentTheme()
  const player = useSelector((state) => state.player)
  const queue = player?.queue || []
  const nowPlayingBackground = useSelector(
    (state) => state.settings?.nowPlayingBackground !== false,
  )
  const location = useLocation()
  const fitViewport = location.pathname === '/now-playing'
  const sidebarOpen = useSelector((state) => state.admin.ui.sidebarOpen)
  const currentEntry = getCurrentPlayingEntry(player)
  const surfaceColor =
    theme.palette?.background?.default ||
    (theme.palette?.type === 'dark' ? '#303030' : '#fafafa')
  const layoutTheme = useMemo(
    () =>
      fitViewport
        ? {
            ...theme,
            sidebar: {
              ...theme.sidebar,
              closedWidth: 0,
            },
          }
        : theme,
    [fitViewport, theme],
  )
  const backgroundUrl = useMemo(
    () =>
      fitViewport && nowPlayingBackground
        ? getNowPlayingCover(currentEntry)
        : null,
    [currentEntry, fitViewport, nowPlayingBackground],
  )
  const palette = useArtworkPalette(backgroundUrl)
  const ambientPalette = useMemo(
    () =>
      palette.map((color) =>
        color.map((channel) => Math.round(channel + (255 - channel) * 0.14)),
      ),
    [palette],
  )
  const previousFitViewport = useRef(false)
  const sidebarBeforeNowPlaying = useRef(sidebarOpen)
  if (!fitViewport && !previousFitViewport.current) {
    sidebarBeforeNowPlaying.current = sidebarOpen
  }
  const classes = useStyles({
    addPadding: queue.length > 0 && !fitViewport,
    fitViewport,
    showArtworkBackground: fitViewport,
    surfaceColor,
  })
  const dispatch = useDispatch()
  useSearchRefocus()

  useEffect(() => {
    if (fitViewport && !previousFitViewport.current) {
      dispatch(setSidebarVisibility(false))
    } else if (
      !fitViewport &&
      previousFitViewport.current &&
      sidebarBeforeNowPlaying.current
    ) {
      dispatch(setSidebarVisibility(true))
    }
    previousFitViewport.current = fitViewport
  }, [dispatch, fitViewport])

  const keyHandlers = {
    TOGGLE_MENU: useCallback(() => dispatch(toggleSidebar()), [dispatch]),
  }

  return (
    <HotKeys handlers={keyHandlers}>
      <div className={classes.viewport}>
        {fitViewport && nowPlayingBackground && (
          <div className={classes.backdrop} aria-hidden="true">
            <div
              className={`${classes.ambientBlob} ${classes.ambientBlobOne}`}
              style={{
                backgroundColor: `rgb(${ambientPalette[0].join(',')})`,
              }}
            />
            <div
              className={`${classes.ambientBlob} ${classes.ambientBlobTwo}`}
              style={{
                backgroundColor: `rgb(${ambientPalette[1].join(',')})`,
              }}
            />
            <div
              className={`${classes.ambientBlob} ${classes.ambientBlobThree}`}
              style={{
                backgroundColor: `rgb(${ambientPalette[2].join(',')})`,
              }}
            />
            {backgroundUrl && (
              <img
                alt=""
                className={classes.backdropImage}
                src={backgroundUrl}
              />
            )}
            <div className={classes.backdropOverlay} />
          </div>
        )}
        <RALayout
          {...props}
          className={classes.root}
          menu={Menu}
          appBar={AppBar}
          theme={layoutTheme}
          notification={Notification}
        />
      </div>
    </HotKeys>
  )
}

export default Layout

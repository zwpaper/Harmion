import React, {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  ButtonBase,
  IconButton,
  Paper,
  Slider,
  Typography,
} from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import AlbumIcon from '@material-ui/icons/Album'
import EqualizerIcon from '@material-ui/icons/Equalizer'
import KeyboardArrowDownRoundedIcon from '@material-ui/icons/KeyboardArrowDownRounded'
import PauseRoundedIcon from '@material-ui/icons/PauseRounded'
import PlayArrowRoundedIcon from '@material-ui/icons/PlayArrowRounded'
import SkipNextRoundedIcon from '@material-ui/icons/SkipNextRounded'
import SkipPreviousRoundedIcon from '@material-ui/icons/SkipPreviousRounded'
import { Title, useTranslate } from 'react-admin'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { formatDuration } from '../utils'
import { usePlaybackInstance } from '../audioplayer/playbackInstance'
import { history, useNavigationHistory } from '../navigationHistory'
import LyricsPanel from './LyricsPanel'
import NowPlayingControls from './NowPlayingControls'
import { getCurrentPlayingEntry, getNowPlayingCover } from './cover'
import { getAlbumTrackPath } from './navigation'
import { useVinylAudioMotion, VINYL_LIGHT_RAYS } from './vinylAudioMotion'

const useStyles = makeStyles(
  (theme) => ({
    page: {
      animation: '$showNowPlaying 520ms cubic-bezier(0.22, 0.82, 0.26, 1) both',
      boxSizing: 'border-box',
      color: '#fff',
      height: 'calc(100dvh - 64px)',
      isolation: 'isolate',
      overflow: 'hidden',
      padding: 'clamp(16px, 2.5vw, 34px)',
      position: 'relative',
      width: '100%',
      [theme.breakpoints.down('sm')]: {
        height: 'auto',
        minHeight: 'calc(100vh - 56px)',
        overflow: 'visible',
        padding: theme.spacing(2),
      },
      [theme.breakpoints.down('xs')]: {
        padding: theme.spacing(1.5),
      },
    },
    pageClosing: {
      animation:
        '$hideNowPlaying 420ms cubic-bezier(0.62, 0.05, 0.86, 0.38) both',
      pointerEvents: 'none',
    },
    dismissButton: {
      backdropFilter: 'blur(18px)',
      backgroundColor: 'rgba(255,255,255,0.065)',
      color: 'rgba(255,255,255,0.72)',
      height: 38,
      position: 'absolute',
      right: 'clamp(4px, 1vw, 14px)',
      top: 6,
      transition: theme.transitions.create(
        ['background-color', 'color', 'transform'],
        { duration: 180 },
      ),
      width: 46,
      zIndex: 10,
      '&:hover': {
        backgroundColor: 'rgba(255,255,255,0.12)',
        color: '#fff',
        transform: 'translateY(3px)',
      },
      '& svg': {
        fontSize: 29,
      },
    },
    layout: {
      alignItems: 'stretch',
      display: 'grid',
      gap: 'clamp(24px, 3.4vw, 58px)',
      gridTemplateColumns: 'minmax(430px, 1.42fr) minmax(330px, 0.78fr)',
      height: '100%',
      margin: '0 auto',
      maxWidth: 1680,
      minHeight: 0,
      position: 'relative',
      zIndex: 1,
      [theme.breakpoints.down('md')]: {
        gap: theme.spacing(3),
        gridTemplateColumns: 'minmax(390px, 1.15fr) minmax(320px, 0.85fr)',
      },
      [theme.breakpoints.down('sm')]: {
        gridTemplateColumns: 'minmax(0, 1fr)',
        height: 'auto',
      },
    },
    stage: {
      alignItems: 'center',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      justifyContent: 'center',
      minHeight: 0,
      minWidth: 0,
      position: 'relative',
    },
    eyebrow: {
      color: 'rgba(255,255,255,0.56)',
      fontSize: '0.68rem',
      fontWeight: 700,
      letterSpacing: '0.18em',
      marginBottom: theme.spacing(1.5),
      textTransform: 'uppercase',
    },
    recordScene: {
      aspectRatio: '1 / 1',
      flex: '0 1 auto',
      maxHeight: 'calc(100dvh - 390px)',
      maxWidth: 690,
      minHeight: 300,
      minWidth: 300,
      position: 'relative',
      width: 'min(48vw, 680px)',
      '--aura-opacity': 0,
      '--aura-scale': 1,
      '--bass-wave-opacity': 0,
      '--mid-wave-opacity': 0,
      '--orbit-angle': '0deg',
      '--reflection-opacity': 0.48,
      '--reflection-shift': '0px',
      '--trail-opacity': 0,
      [theme.breakpoints.down('md')]: {
        maxHeight: 'calc(100dvh - 420px)',
      },
      [theme.breakpoints.down('sm')]: {
        height: 'min(74vw, 540px)',
        marginTop: theme.spacing(1),
        maxHeight: 'none',
        minHeight: 0,
        minWidth: 0,
        width: 'min(74vw, 540px)',
      },
      [theme.breakpoints.down('xs')]: {
        height: 'min(82vw, 430px)',
        width: 'min(82vw, 430px)',
      },
    },
    rayField: {
      borderRadius: '50%',
      inset: '-20%',
      opacity: 0,
      pointerEvents: 'none',
      position: 'absolute',
      transition: 'opacity 460ms ease',
      transform: 'rotate(var(--orbit-angle))',
      willChange: 'opacity, transform',
      zIndex: 0,
    },
    rayFieldPlaying: {
      opacity: 1,
    },
    edgeAura: {
      border: '1px solid rgba(255,255,255,0.34)',
      borderRadius: '50%',
      boxShadow:
        '0 0 14px rgba(255,255,255,0.12), 0 0 44px rgba(255,255,255,0.07), inset 0 0 22px rgba(255,255,255,0.035)',
      inset: '14.3%',
      opacity: 'var(--aura-opacity)',
      position: 'absolute',
      transform: 'scale(var(--aura-scale))',
      transition: 'opacity 90ms linear',
      willChange: 'opacity, transform',
    },
    orbitTrail: {
      background:
        'conic-gradient(from 12deg, transparent 0 9%, rgba(255,255,255,0.38) 13%, transparent 18% 41%, rgba(255,255,255,0.2) 47%, transparent 53% 76%, rgba(255,255,255,0.5) 81%, transparent 88%)',
      borderRadius: '50%',
      inset: '12.6%',
      maskImage:
        'radial-gradient(circle, transparent 0 91%, #000 94%, #000 96%, transparent 99%)',
      opacity: 'var(--trail-opacity)',
      position: 'absolute',
      willChange: 'opacity',
    },
    lightRay: {
      background:
        'linear-gradient(90deg, transparent 0 69%, rgba(255,255,255,0.025) 72%, rgba(255,255,255,0.64) 79%, rgba(255,255,255,0.14) 88%, transparent 100%)',
      filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.32)) blur(0.25px)',
      height: 1,
      left: '50%',
      mixBlendMode: 'screen',
      opacity: 'var(--ray-opacity, 0)',
      position: 'absolute',
      top: '50%',
      transform:
        'rotate(var(--ray-angle)) scaleX(var(--ray-scale, 0.74)) scaleY(var(--ray-thickness, 0.7))',
      transformOrigin: '0 50%',
      width: '50%',
      willChange: 'opacity, transform',
      '&:after': {
        background:
          'radial-gradient(circle, rgba(255,255,255,0.9), rgba(255,255,255,0.18) 42%, transparent 72%)',
        borderRadius: '50%',
        content: '""',
        height: 4,
        opacity: 'var(--ray-level, 0)',
        position: 'absolute',
        right: '8%',
        top: '50%',
        transform: 'translateY(-50%) scale(var(--spark-scale, 0.45))',
        width: 4,
        willChange: 'opacity, transform',
      },
    },
    recordShadow: {
      background:
        'radial-gradient(ellipse at center, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.22) 46%, transparent 72%)',
      bottom: '-9%',
      filter: 'blur(14px)',
      height: '22%',
      left: '7%',
      position: 'absolute',
      right: '7%',
      transform: 'rotate(-2deg)',
    },
    vinylRecord: {
      background:
        'radial-gradient(circle at 50% 50%, transparent 0 7.5%, rgba(255,255,255,0.035) 7.7% 8.2%, transparent 8.5% 31%, rgba(255,255,255,0.04) 31.3% 31.8%, transparent 32.1%), repeating-radial-gradient(circle at center, #121216 0, #121216 2px, #1b1b20 3px, #0b0b0e 5px)',
      border: '1px solid rgba(255,255,255,0.13)',
      borderRadius: '50%',
      boxShadow:
        '0 34px 80px rgba(0,0,0,0.5), 0 8px 22px rgba(0,0,0,0.44), inset 0 0 0 2px rgba(255,255,255,0.03), inset -18px -22px 36px rgba(0,0,0,0.65)',
      height: '100%',
      overflow: 'hidden',
      position: 'relative',
      transform: 'rotate(0deg)',
      width: '100%',
      willChange: 'transform',
      '&:before': {
        background:
          'conic-gradient(from 18deg, transparent 0deg, rgba(255,255,255,0.13) 22deg, transparent 54deg, transparent 174deg, rgba(255,255,255,0.06) 204deg, transparent 234deg)',
        borderRadius: 'inherit',
        content: '""',
        inset: 0,
        mixBlendMode: 'screen',
        opacity: 0.75,
        pointerEvents: 'none',
        position: 'absolute',
        zIndex: 3,
      },
      '&:after': {
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 'inherit',
        boxShadow:
          'inset 10px 10px 22px rgba(255,255,255,0.035), inset -9px -12px 24px rgba(0,0,0,0.8)',
        content: '""',
        inset: 5,
        pointerEvents: 'none',
        position: 'absolute',
        zIndex: 4,
      },
    },
    surfaceWave: {
      borderRadius: '50%',
      inset: '2.5%',
      mixBlendMode: 'screen',
      pointerEvents: 'none',
      position: 'absolute',
      zIndex: 1,
    },
    bassSurfaceWave: {
      background:
        'repeating-radial-gradient(circle at center, transparent 0 10.8%, rgba(255,255,255,0.1) 11%, transparent 11.35% 17.5%)',
      opacity: 'var(--bass-wave-opacity)',
      transform: 'scale(var(--aura-scale))',
      willChange: 'opacity, transform',
    },
    midSurfaceWave: {
      background:
        'conic-gradient(from 28deg, transparent 0 12%, rgba(255,255,255,0.1) 19%, transparent 28% 57%, rgba(255,255,255,0.075) 65%, transparent 74%)',
      maskImage:
        'radial-gradient(circle at center, transparent 0 35%, #000 52% 91%, transparent 98%)',
      opacity: 'var(--mid-wave-opacity)',
      willChange: 'opacity',
    },
    vinylLabel: {
      background:
        'radial-gradient(circle at 36% 28%, rgba(255,255,255,0.15), transparent 42%), #222',
      border: '1px solid rgba(255,255,255,0.14)',
      borderRadius: '50%',
      boxShadow:
        '0 0 0 8px rgba(0,0,0,0.4), 0 0 30px rgba(0,0,0,0.62), inset 0 0 18px rgba(0,0,0,0.28)',
      inset: '18%',
      overflow: 'hidden',
      position: 'absolute',
      zIndex: 2,
    },
    artwork: {
      height: '100%',
      objectFit: 'cover',
      userSelect: 'none',
      width: '100%',
    },
    artworkFallback: {
      alignItems: 'center',
      display: 'flex',
      height: '100%',
      justifyContent: 'center',
      width: '100%',
    },
    artworkIcon: {
      color: 'rgba(255,255,255,0.34)',
      fontSize: 96,
    },
    vinylReflection: {
      background:
        'linear-gradient(128deg, transparent 16%, rgba(255,255,255,0.12) 29%, rgba(255,255,255,0.015) 38%, transparent 50%)',
      borderRadius: '50%',
      inset: 0,
      maskImage:
        'radial-gradient(circle at center, transparent 0 17%, #000 34% 100%)',
      opacity: 'var(--reflection-opacity)',
      pointerEvents: 'none',
      position: 'absolute',
      transform: 'translate3d(var(--reflection-shift), 0, 0)',
      willChange: 'opacity, transform',
      zIndex: 6,
    },
    identity: {
      alignItems: 'center',
      display: 'flex',
      flexDirection: 'column',
      marginTop: 'clamp(18px, 2.3vh, 28px)',
      maxWidth: 760,
      minWidth: 0,
      textAlign: 'center',
      width: '100%',
    },
    heroTitle: {
      color: '#fff',
      fontSize: 'clamp(1.9rem, 3.5vw, 3.35rem)',
      fontWeight: 750,
      letterSpacing: '-0.045em',
      lineHeight: 1.04,
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      textShadow: '0 8px 28px rgba(0,0,0,0.34)',
      whiteSpace: 'nowrap',
    },
    heroTitleLink: {
      color: 'inherit',
      textDecoration: 'none',
      transition: theme.transitions.create(['color', 'text-decoration-color']),
      '&:hover': {
        color: 'rgba(255,255,255,0.82)',
        textDecoration: 'underline',
        textDecorationThickness: '0.06em',
        textUnderlineOffset: '0.12em',
      },
      '&:focus-visible': {
        borderRadius: 4,
        outline: '2px solid rgba(255,255,255,0.72)',
        outlineOffset: 4,
      },
    },
    heroArtist: {
      color: 'rgba(255,255,255,0.76)',
      fontSize: 'clamp(1rem, 1.6vw, 1.25rem)',
      fontWeight: 500,
      marginTop: theme.spacing(0.75),
    },
    identityLink: {
      color: 'inherit',
      textDecoration: 'none',
      transition: theme.transitions.create('color'),
      '&:hover': {
        color: '#fff',
      },
    },
    metadata: {
      color: 'rgba(255,255,255,0.44)',
      fontSize: '0.8rem',
      marginTop: theme.spacing(0.75),
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    metadataDivider: {
      margin: theme.spacing(0, 0.75),
      opacity: 0.56,
    },
    technical: {
      color: 'rgba(255,255,255,0.28)',
      fontSize: '0.66rem',
      fontWeight: 600,
      letterSpacing: '0.055em',
      marginTop: theme.spacing(0.65),
      textTransform: 'uppercase',
    },
    transport: {
      marginTop: 'clamp(15px, 2vh, 24px)',
      maxWidth: 650,
      width: 'min(92%, 650px)',
    },
    slider: {
      color: '#fff',
      height: 3,
      padding: theme.spacing(1.25, 0),
      '& .MuiSlider-rail': {
        backgroundColor: 'rgba(255,255,255,0.2)',
        height: 3,
        opacity: 1,
      },
      '& .MuiSlider-track': {
        borderRadius: 3,
        height: 3,
      },
      '& .MuiSlider-thumb': {
        height: 11,
        marginLeft: -5,
        marginTop: -4,
        transition: theme.transitions.create(['height', 'width', 'margin']),
        width: 11,
      },
      '&:hover .MuiSlider-thumb': {
        height: 15,
        marginLeft: -7,
        marginTop: -6,
        width: 15,
      },
    },
    timeRow: {
      color: 'rgba(255,255,255,0.42)',
      display: 'flex',
      fontSize: '0.7rem',
      fontVariantNumeric: 'tabular-nums',
      justifyContent: 'space-between',
      marginTop: theme.spacing(-0.25),
    },
    controls: {
      alignItems: 'center',
      display: 'flex',
      gap: theme.spacing(1.5),
      justifyContent: 'center',
      marginTop: theme.spacing(0.5),
    },
    controlButton: {
      color: 'rgba(255,255,255,0.82)',
      height: 50,
      transition: theme.transitions.create(['background-color', 'transform']),
      width: 50,
      '& svg': {
        fontSize: 32,
      },
      '&:hover': {
        backgroundColor: 'rgba(255,255,255,0.1)',
        transform: 'scale(1.06)',
      },
      '&.Mui-disabled': {
        color: 'rgba(255,255,255,0.22)',
      },
    },
    playButton: {
      backgroundColor: '#fff',
      boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
      color: '#09090c',
      height: 64,
      transition: theme.transitions.create(
        ['background-color', 'box-shadow', 'transform'],
        { duration: 220 },
      ),
      width: 64,
      '& svg': {
        fontSize: 37,
      },
      '&:hover': {
        backgroundColor: '#fff',
        boxShadow: '0 14px 34px rgba(0,0,0,0.36)',
        transform: 'scale(1.055)',
      },
      '&.Mui-disabled': {
        backgroundColor: 'rgba(255,255,255,0.28)',
      },
    },
    side: {
      display: 'grid',
      gap: theme.spacing(2.25),
      gridTemplateRows: 'minmax(290px, 1.16fr) minmax(220px, 0.84fr)',
      height: '100%',
      minHeight: 0,
      minWidth: 0,
      [theme.breakpoints.down('sm')]: {
        gridTemplateRows: 'minmax(440px, auto) minmax(340px, auto)',
        height: 'auto',
        marginTop: theme.spacing(2),
      },
    },
    queue: {
      color: '#fff',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      overflow: 'hidden',
    },
    queueHeader: {
      alignItems: 'flex-end',
      display: 'flex',
      justifyContent: 'space-between',
      padding: theme.spacing(1.5, 1.25, 1),
    },
    queueHeading: {
      color: '#fff',
      fontSize: '1.05rem',
      fontWeight: 700,
      letterSpacing: '-0.015em',
    },
    queueSubheading: {
      color: 'rgba(255,255,255,0.38)',
      fontSize: '0.7rem',
      marginTop: 2,
    },
    queueCount: {
      color: 'rgba(255,255,255,0.4)',
      fontSize: '0.72rem',
      paddingBottom: 2,
    },
    queueList: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
      padding: theme.spacing(0.5, 0, 1),
      scrollbarColor: 'rgba(255,255,255,0.16) transparent',
      scrollbarWidth: 'thin',
      [theme.breakpoints.down('sm')]: {
        maxHeight: 520,
      },
    },
    queueItem: {
      borderRadius: 16,
      color: '#fff',
      display: 'grid',
      gap: theme.spacing(1.25),
      gridTemplateColumns: '50px minmax(0, 1fr) 30px',
      justifyItems: 'stretch',
      marginBottom: 3,
      padding: theme.spacing(0.75, 1),
      textAlign: 'left',
      transition: theme.transitions.create(['background-color', 'transform'], {
        duration: 180,
      }),
      width: '100%',
      '&:hover': {
        backgroundColor: 'rgba(255,255,255,0.075)',
        transform: 'translateX(2px)',
      },
    },
    queueItemActive: {
      backgroundColor: 'rgba(255,255,255,0.12)',
      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.04)',
    },
    queueCover: {
      backgroundColor: 'rgba(255,255,255,0.08)',
      borderRadius: 11,
      boxShadow: '0 5px 16px rgba(0,0,0,0.25)',
      height: 50,
      objectFit: 'cover',
      width: 50,
    },
    queueCoverFallback: {
      alignItems: 'center',
      color: 'rgba(255,255,255,0.3)',
      display: 'flex',
      justifyContent: 'center',
    },
    queueText: {
      alignSelf: 'center',
      minWidth: 0,
    },
    queueTitle: {
      display: 'block',
      fontSize: '0.86rem',
      fontWeight: 650,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    queueSubtitle: {
      color: 'rgba(255,255,255,0.44)',
      display: 'block',
      fontSize: '0.72rem',
      marginTop: 3,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    queueState: {
      alignItems: 'center',
      color: 'rgba(255,255,255,0.84)',
      display: 'flex',
      justifyContent: 'center',
    },
    empty: {
      alignItems: 'center',
      backdropFilter: 'blur(28px)',
      backgroundColor: 'rgba(14,14,19,0.44)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 32,
      color: '#fff',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      margin: '8vh auto 0',
      minHeight: 'min(62vh, 560px)',
      padding: theme.spacing(5),
      textAlign: 'center',
    },
    emptyIcon: {
      color: 'rgba(255,255,255,0.22)',
      fontSize: 110,
      marginBottom: theme.spacing(2),
    },
    emptyText: {
      color: 'rgba(255,255,255,0.5)',
      marginTop: theme.spacing(1),
      maxWidth: 420,
    },
    '@keyframes showNowPlaying': {
      from: {
        opacity: 0,
        transform: 'translate3d(0, min(28vh, 220px), 0) scale(0.985)',
      },
      to: {
        opacity: 1,
        transform: 'translate3d(0, 0, 0) scale(1)',
      },
    },
    '@keyframes hideNowPlaying': {
      from: {
        opacity: 1,
        transform: 'translate3d(0, 0, 0) scale(1)',
      },
      to: {
        opacity: 0,
        transform: 'translate3d(0, min(34vh, 280px), 0) scale(0.98)',
      },
    },
    '@media (prefers-reduced-motion: reduce)': {
      page: {
        animation: 'none',
      },
      pageClosing: {
        animation: 'none',
      },
      rayField: {
        display: 'none',
      },
      queueItem: {
        transition: 'none',
      },
    },
  }),
  { name: 'HarmionNowPlaying' },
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

const useVinylRotation = (recordRef, rotationKey, shouldRotate) => {
  const angleRef = useRef(0)
  const speedRef = useRef(0)
  const keyRef = useRef(rotationKey)

  useEffect(() => {
    const record = recordRef.current
    if (!record) return undefined

    if (keyRef.current !== rotationKey) {
      keyRef.current = rotationKey
      angleRef.current = 0
      speedRef.current = 0
      record.style.transform = 'rotate(0deg)'
    }

    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
    const targetSpeed = shouldRotate && !prefersReducedMotion ? 360 / 24000 : 0
    let frameId
    let previousTime = performance.now()

    const step = (now) => {
      const elapsed = Math.min(now - previousTime, 64)
      previousTime = now
      const accelerationTime = targetSpeed > speedRef.current ? 280 : 420
      const blend = 1 - Math.exp(-elapsed / accelerationTime)
      speedRef.current += (targetSpeed - speedRef.current) * blend

      if (Math.abs(targetSpeed - speedRef.current) < 0.0005) {
        speedRef.current = targetSpeed
      }

      angleRef.current = (angleRef.current + speedRef.current * elapsed) % 360
      record.style.transform = `rotate(${angleRef.current}deg)`

      if (targetSpeed > 0 || speedRef.current > 0) {
        frameId = window.requestAnimationFrame(step)
      }
    }

    frameId = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(frameId)
    }
  }, [recordRef, rotationKey, shouldRotate])
}

const IdentityMetadata = ({ classes, song }) => {
  const values = [
    song.album
      ? {
          label: song.album,
          to: song.albumId ? `/album/${song.albumId}/show` : null,
        }
      : null,
    song.year ? { label: song.year } : null,
    song.genre ? { label: song.genre } : null,
  ].filter(Boolean)

  if (!values.length) return null

  return (
    <div className={classes.metadata}>
      {values.map((value, index) => (
        <Fragment key={`${value.label}-${index}`}>
          {index > 0 && <span className={classes.metadataDivider}>·</span>}
          {value.to ? (
            <Link className={classes.identityLink} to={value.to}>
              {value.label}
            </Link>
          ) : (
            <span>{value.label}</span>
          )}
        </Fragment>
      ))}
    </div>
  )
}

const NowPlaying = () => {
  const translate = useTranslate()
  const appName = translate('app.name', { _: 'Harmion' })
  const { canGoBack, goBack } = useNavigationHistory()
  const player = useSelector((state) => state.player)
  const instance = usePlaybackInstance()
  const recordRef = useRef(null)
  const sceneRef = useRef(null)
  const rayRefs = useRef([])
  const dismissTimerRef = useRef(null)
  const dismissedRef = useRef(false)
  const [isClosing, setIsClosing] = useState(false)
  const [seekValue, setSeekValue] = useState(null)
  const queue = player.queue || []
  const currentEntry = getCurrentPlayingEntry(player)
  const song = currentEntry?.song
  const classes = useStyles()
  const clock = usePlaybackClock(instance, currentEntry)
  const duration = clock.duration || currentEntry?.duration || 0
  const displayedTime = seekValue ?? Math.min(clock.currentTime, duration || 0)
  const isPlaying = Boolean(instance && !clock.paused)
  const title = song?.title || currentEntry?.name || ''
  const subtitle = song?.tags?.subtitle
  const fullTitle = title + (subtitle ? ` (${subtitle})` : '')
  const albumTrackPath = getAlbumTrackPath(song, currentEntry)
  const cover = useMemo(() => getNowPlayingCover(currentEntry), [currentEntry])
  useVinylRotation(recordRef, currentEntry?.uuid, isPlaying)
  useVinylAudioMotion({ instance, isPlaying, rayRefs, sceneRef })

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

  const finishDismiss = useCallback(() => {
    if (dismissedRef.current) return
    dismissedRef.current = true
    if (canGoBack) {
      goBack()
    } else {
      history.push('/album')
    }
  }, [canGoBack, goBack])

  const handleDismiss = useCallback(() => {
    if (isClosing) return
    setIsClosing(true)
    dismissTimerRef.current = window.setTimeout(finishDismiss, 460)
  }, [finishDismiss, isClosing])

  useEffect(
    () => () => {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current)
      }
    },
    [],
  )

  const handlePageAnimationEnd = useCallback(
    (event) => {
      if (isClosing && event.target === event.currentTarget) {
        finishDismiss()
      }
    },
    [finishDismiss, isClosing],
  )

  const technicalDetails = [
    song?.trackNumber ? `Track ${song.trackNumber}` : null,
    song?.suffix?.toUpperCase(),
    song?.bitRate ? `${song.bitRate} kbps` : null,
    song?.bitDepth ? `${song.bitDepth}-bit` : null,
    song?.sampleRate
      ? `${Number(song.sampleRate / 1000).toLocaleString()} kHz`
      : null,
  ].filter(Boolean)

  const dismissButton = (
    <IconButton
      aria-label={translate('nowPlaying.hide', {
        _: 'Hide Now Playing',
      })}
      className={classes.dismissButton}
      disabled={isClosing}
      onClick={handleDismiss}
    >
      <KeyboardArrowDownRoundedIcon />
    </IconButton>
  )

  if (!currentEntry || !song) {
    return (
      <main
        className={clsx(classes.page, isClosing && classes.pageClosing)}
        onAnimationEnd={handlePageAnimationEnd}
      >
        <Title
          title={`${appName} - ${translate('nowPlaying.title', {
            _: 'Now Playing',
          })}`}
        />
        {dismissButton}
        <Paper className={classes.empty}>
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
    <main
      className={clsx(classes.page, isClosing && classes.pageClosing)}
      onAnimationEnd={handlePageAnimationEnd}
    >
      <Title
        title={`${appName} - ${translate('nowPlaying.title', {
          _: 'Now Playing',
        })}`}
      />
      {dismissButton}
      <div className={classes.layout}>
        <section className={classes.stage}>
          <Typography className={classes.eyebrow}>
            {translate('nowPlaying.title', { _: 'Now Playing' })}
          </Typography>

          <div className={classes.recordScene} ref={sceneRef}>
            <div
              aria-hidden="true"
              className={clsx(
                classes.rayField,
                isPlaying && classes.rayFieldPlaying,
              )}
            >
              <span className={classes.edgeAura} />
              <span className={classes.orbitTrail} />
              {VINYL_LIGHT_RAYS.map((ray, index) => (
                <span
                  className={classes.lightRay}
                  data-frequency-band={ray.band}
                  key={ray.angle}
                  ref={(element) => {
                    rayRefs.current[index] = element
                  }}
                  style={{
                    '--ray-angle': `${ray.angle}deg`,
                  }}
                />
              ))}
            </div>
            <div className={classes.recordShadow} aria-hidden="true" />
            <div className={classes.vinylRecord} ref={recordRef}>
              <span
                className={clsx(classes.surfaceWave, classes.bassSurfaceWave)}
                aria-hidden="true"
              />
              <span
                className={clsx(classes.surfaceWave, classes.midSurfaceWave)}
                aria-hidden="true"
              />
              <div className={classes.vinylLabel}>
                {cover ? (
                  <img
                    alt={song.album || fullTitle}
                    className={classes.artwork}
                    draggable={false}
                    src={cover}
                  />
                ) : (
                  <div className={classes.artworkFallback}>
                    <AlbumIcon className={classes.artworkIcon} />
                  </div>
                )}
              </div>
            </div>
            <div className={classes.vinylReflection} aria-hidden="true" />
          </div>

          <div className={classes.identity}>
            <Typography className={classes.heroTitle} component="h1">
              {albumTrackPath ? (
                <Link
                  aria-label={translate('nowPlaying.openAlbumTrack', {
                    _: 'Open this track in its album',
                  })}
                  className={classes.heroTitleLink}
                  to={albumTrackPath}
                >
                  {fullTitle}
                </Link>
              ) : (
                fullTitle
              )}
            </Typography>
            <Typography className={classes.heroArtist}>
              {song.artistId ? (
                <Link
                  className={classes.identityLink}
                  to={`/artist/${song.artistId}/show`}
                >
                  {song.artist}
                </Link>
              ) : (
                song.artist
              )}
            </Typography>
            <IdentityMetadata classes={classes} song={song} />
            {technicalDetails.length > 0 && (
              <div className={classes.technical}>
                {technicalDetails.join(' · ')}
              </div>
            )}
          </div>

          <div className={classes.transport}>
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
          <LyricsPanel
            structuredLyrics={song.lyrics}
            downloadedLyric={currentEntry.downloadedLyric}
            lyric={currentEntry.lyric}
            currentTime={clock.currentTime}
            trackId={currentEntry.trackId}
            trackTitle={title}
          />

          <section className={classes.queue}>
            <div className={classes.queueHeader}>
              <div>
                <Typography className={classes.queueHeading}>
                  {translate('nowPlaying.queue', { _: 'Play queue' })}
                </Typography>
                <div className={classes.queueSubheading}>
                  {translate('nowPlaying.upNext', { _: 'Up next' })}
                </div>
              </div>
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
                const entryCover = getNowPlayingCover(entry, 112)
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
                    {entryCover ? (
                      <img
                        alt=""
                        className={classes.queueCover}
                        draggable={false}
                        loading="lazy"
                        src={entryCover}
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
          </section>
        </aside>
      </div>
    </main>
  )
}

export default NowPlaying

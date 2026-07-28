import React, { useCallback } from 'react'
import { IconButton, Slider, Tooltip } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import QueueMusicRoundedIcon from '@material-ui/icons/QueueMusicRounded'
import RepeatRoundedIcon from '@material-ui/icons/RepeatRounded'
import RepeatOneRoundedIcon from '@material-ui/icons/RepeatOneRounded'
import ReplayRoundedIcon from '@material-ui/icons/ReplayRounded'
import ShuffleRoundedIcon from '@material-ui/icons/ShuffleRounded'
import VolumeOffRoundedIcon from '@material-ui/icons/VolumeOffRounded'
import VolumeUpRoundedIcon from '@material-ui/icons/VolumeUpRounded'
import { RiInfinityLine, RiSaveLine } from 'react-icons/ri'
import { useGetOne, useTranslate } from 'react-admin'
import { useDispatch, useSelector } from 'react-redux'
import { openSaveQueueDialog, setEndless, setPlayMode } from '../actions'
import { LoveButton } from '../common'

const PLAY_MODES = ['order', 'orderLoop', 'singleLoop', 'shufflePlay']

const useStyles = makeStyles(
  (theme) => ({
    root: {
      alignItems: 'center',
      borderTop: `1px solid ${theme.palette.divider}`,
      display: 'flex',
      flexWrap: 'wrap',
      gap: theme.spacing(0.5),
      justifyContent: 'center',
      marginTop: theme.spacing(1.5),
      paddingTop: theme.spacing(1.5),
      width: '100%',
    },
    button: {
      color: theme.palette.text.secondary,
      height: 40,
      width: 40,
      '&:hover': {
        backgroundColor: theme.palette.action.hover,
        color: theme.palette.text.primary,
      },
    },
    activeButton: {
      color: theme.palette.primary.main,
    },
    icon: {
      fontSize: 21,
    },
    volume: {
      alignItems: 'center',
      display: 'flex',
      marginLeft: theme.spacing(1),
      minWidth: 148,
      [theme.breakpoints.down('xs')]: {
        flexBasis: '100%',
        justifyContent: 'center',
        marginLeft: 0,
        marginTop: theme.spacing(0.5),
      },
    },
    volumeSlider: {
      color: theme.palette.primary.main,
      marginLeft: theme.spacing(0.75),
      padding: theme.spacing(1.5, 0),
      width: 96,
    },
  }),
  { name: 'NDNowPlayingControls' },
)

const modeIcon = (mode) => {
  switch (mode) {
    case 'orderLoop':
      return <RepeatRoundedIcon />
    case 'singleLoop':
      return <RepeatOneRoundedIcon />
    case 'shufflePlay':
      return <ShuffleRoundedIcon />
    default:
      return <QueueMusicRoundedIcon />
  }
}

const NowPlayingControls = ({ currentEntry, instance, muted, volume }) => {
  const classes = useStyles()
  const dispatch = useDispatch()
  const translate = useTranslate()
  const endless = useSelector((state) => state.player.endless)
  const savedMode = useSelector((state) => state.player.mode) || 'order'
  const effectiveMode =
    endless && savedMode === 'order' ? 'orderLoop' : savedMode
  const isRadio = Boolean(currentEntry?.isRadio)
  const trackId = currentEntry?.trackId
  const { data: song, loading } = useGetOne('song', trackId, {
    enabled: Boolean(trackId) && !isRadio,
  })

  const restartLabel = translate('player.reloadText', { _: 'Restart' })
  const saveLabel = translate('resources.playlist.actions.saveQueue', {
    _: 'Save queue to playlist',
  })
  const endlessLabel = endless
    ? translate('nowPlaying.disableEndless', { _: 'Disable endless play' })
    : translate('nowPlaying.enableEndless', { _: 'Enable endless play' })
  const loveLabel = song?.starred
    ? translate('nowPlaying.removeFavourite', {
        _: 'Remove from favourites',
      })
    : translate('help.hotkeys.toggle_love', {
        _: 'Add this track to favourites',
      })
  const volumeLabel = translate('player.volumeText', { _: 'Volume' })
  const modeLabel = translate(`player.playModeText.${effectiveMode}`)

  const handleRestart = useCallback(() => {
    if (!instance) return
    instance.currentTime = 0
    instance.play()
  }, [instance])

  const handleModeChange = useCallback(() => {
    const currentIndex = PLAY_MODES.indexOf(effectiveMode)
    const nextMode = PLAY_MODES[(currentIndex + 1) % PLAY_MODES.length]
    dispatch(setPlayMode(nextMode))
  }, [dispatch, effectiveMode])

  const handleVolumeChange = useCallback(
    (_, nextVolume) => {
      if (!instance) return
      instance.muted = false
      instance.volume = nextVolume
    },
    [instance],
  )

  const handleMute = useCallback(() => {
    if (!instance) return
    instance.muted = !instance.muted
  }, [instance])

  return (
    <div
      className={classes.root}
      aria-label={translate('nowPlaying.moreControls', {
        _: 'More playback controls',
      })}
    >
      <Tooltip title={restartLabel}>
        <span>
          <IconButton
            aria-label={restartLabel}
            className={classes.button}
            disabled={!instance || isRadio}
            onClick={handleRestart}
          >
            <ReplayRoundedIcon />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={modeLabel}>
        <span>
          <IconButton
            aria-label={modeLabel}
            className={classes.button}
            disabled={!instance || isRadio}
            onClick={handleModeChange}
          >
            {modeIcon(effectiveMode)}
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={saveLabel}>
        <span>
          <IconButton
            aria-label={saveLabel}
            className={classes.button}
            disabled={isRadio}
            onClick={() => dispatch(openSaveQueueDialog())}
          >
            <RiSaveLine className={classes.icon} />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={endlessLabel}>
        <IconButton
          aria-label={endlessLabel}
          className={`${classes.button} ${endless ? classes.activeButton : ''}`}
          onClick={() => dispatch(setEndless(!endless))}
        >
          <RiInfinityLine className={classes.icon} />
        </IconButton>
      </Tooltip>
      <Tooltip title={loveLabel}>
        <span>
          <LoveButton
            aria-label={loveLabel}
            className={classes.button}
            disabled={loading || !trackId || isRadio}
            record={song}
            resource="song"
          />
        </span>
      </Tooltip>
      <div className={classes.volume}>
        <Tooltip title={volumeLabel}>
          <span>
            <IconButton
              aria-label={volumeLabel}
              className={classes.button}
              disabled={!instance}
              onClick={handleMute}
            >
              {muted || volume === 0 ? (
                <VolumeOffRoundedIcon />
              ) : (
                <VolumeUpRoundedIcon />
              )}
            </IconButton>
          </span>
        </Tooltip>
        <Slider
          aria-label={volumeLabel}
          className={classes.volumeSlider}
          disabled={!instance}
          max={1}
          min={0}
          onChange={handleVolumeChange}
          step={0.01}
          value={muted ? 0 : volume}
        />
      </div>
    </div>
  )
}

export default NowPlayingControls

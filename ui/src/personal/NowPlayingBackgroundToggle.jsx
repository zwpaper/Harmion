import React from 'react'
import {
  FormControl,
  FormControlLabel,
  FormHelperText,
  Switch,
} from '@material-ui/core'
import { useTranslate } from 'react-admin'
import { useDispatch, useSelector } from 'react-redux'
import { setNowPlayingBackground } from '../actions'

export const NowPlayingBackgroundToggle = () => {
  const dispatch = useDispatch()
  const translate = useTranslate()
  const enabled = useSelector(
    (state) => state.settings.nowPlayingBackground !== false,
  )

  return (
    <FormControl>
      <FormControlLabel
        control={
          <Switch
            checked={enabled}
            color="primary"
            id="now-playing-background"
            onChange={(event) =>
              dispatch(setNowPlayingBackground(event.target.checked))
            }
          />
        }
        label={translate('menu.personal.options.nowPlayingBackground', {
          _: 'Use album artwork as the Now Playing background',
        })}
      />
      <FormHelperText>
        {translate('menu.personal.options.nowPlayingBackgroundHelp', {
          _: 'Fills the Now Playing view with a softly blurred version of the current album cover.',
        })}
      </FormHelperText>
    </FormControl>
  )
}

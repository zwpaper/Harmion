import React from 'react'
import {
  FormControl,
  FormControlLabel,
  FormHelperText,
  Switch,
} from '@material-ui/core'
import { useTranslate } from 'react-admin'
import { useDispatch, useSelector } from 'react-redux'
import { setDownloadLyrics } from '../actions'

export const DownloadLyricsToggle = () => {
  const dispatch = useDispatch()
  const translate = useTranslate()
  const enabled = useSelector(
    (state) => state.settings.downloadLyrics !== false,
  )

  return (
    <FormControl>
      <FormControlLabel
        control={
          <Switch
            checked={enabled}
            color="primary"
            id="download-lyrics"
            onChange={(event) =>
              dispatch(setDownloadLyrics(event.target.checked))
            }
          />
        }
        label={translate('menu.personal.options.downloadLyrics', {
          _: 'Automatically download lyrics',
        })}
      />
      <FormHelperText>
        {translate('menu.personal.options.downloadLyricsHelp', {
          _: 'Searches LRCLIB when a new song starts and saves the selected lyrics beside the audio file.',
        })}
      </FormHelperText>
    </FormControl>
  )
}

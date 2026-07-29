import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  TextField,
} from '@material-ui/core'
import {
  useDataProvider,
  useNotify,
  useRefresh,
  useTranslate,
} from 'react-admin'

const textFields = [
  'title',
  'artist',
  'album',
  'albumArtist',
  'genre',
  'date',
  'originalDate',
  'releaseDate',
  'discSubtitle',
  'catalogNum',
]

const numericFields = [
  'year',
  'originalYear',
  'releaseYear',
  'trackNumber',
  'discNumber',
  'bpm',
]

const fieldFallbacks = {
  title: 'Title',
  artist: 'Artist',
  album: 'Album',
  albumArtist: 'Album Artist',
  genre: 'Genre',
  year: 'Year',
  date: 'Recording Date',
  originalYear: 'Original Year',
  originalDate: 'Original Date',
  releaseYear: 'Release Year',
  releaseDate: 'Release Date',
  trackNumber: 'Track Number',
  discNumber: 'Disc Number',
  discSubtitle: 'Disc Subtitle',
  compilation: 'Compilation',
  comment: 'Comment',
  bpm: 'BPM',
  catalogNum: 'Catalog Number',
}

const metadataFromRecord = (record = {}) => ({
  title: record.title || '',
  artist: record.artist || '',
  album: record.album || '',
  albumArtist: record.albumArtist || '',
  genre: record.genre || '',
  year: record.year || '',
  date: record.date || '',
  originalYear: record.originalYear || '',
  originalDate: record.originalDate || '',
  releaseYear: record.releaseYear || '',
  releaseDate: record.releaseDate || '',
  trackNumber: record.trackNumber || '',
  discNumber: record.discNumber || '',
  discSubtitle: record.discSubtitle || '',
  compilation: Boolean(record.compilation),
  comment: record.comment || '',
  bpm: record.bpm || '',
  catalogNum: record.catalogNum || '',
})

const numberOrZero = (value) => (value === '' ? 0 : Number(value))

export const SongEditDialog = ({ open, onClose, record }) => {
  const translate = useTranslate()
  const dataProvider = useDataProvider()
  const notify = useNotify()
  const refresh = useRefresh()
  const [metadata, setMetadata] = useState(() => metadataFromRecord(record))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setMetadata(metadataFromRecord(record))
    }
  }, [open, record])

  const setValue = (field) => (event) => {
    setMetadata((current) => ({
      ...current,
      [field]:
        field === 'compilation' ? event.target.checked : event.target.value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!metadata.title.trim() || saving) return

    const id = record.mediaFileId || record.id
    const data = {
      ...metadata,
      title: metadata.title.trim(),
      year: numberOrZero(metadata.year),
      originalYear: numberOrZero(metadata.originalYear),
      releaseYear: numberOrZero(metadata.releaseYear),
      trackNumber: numberOrZero(metadata.trackNumber),
      discNumber: numberOrZero(metadata.discNumber),
      bpm: metadata.bpm === '' ? null : Number(metadata.bpm),
    }

    setSaving(true)
    try {
      await dataProvider.updateSongMetadata(id, data)
      notify('resources.song.notifications.updated', {
        type: 'success',
        messageArgs: { _: 'Track information updated' },
      })
      refresh()
      onClose()
    } catch (error) {
      notify(error.message || 'ra.notification.http_error', {
        type: 'warning',
        multiLine: true,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      fullWidth
      maxWidth="md"
      open={open}
      onClick={(event) => event.stopPropagation()}
      onClose={saving ? undefined : onClose}
      aria-labelledby="edit-song-title"
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle id="edit-song-title">
          {translate('resources.song.actions.edit', {
            _: 'Edit track information',
          })}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            {textFields.map((field) => (
              <Grid item xs={12} sm={field === 'title' ? 12 : 6} key={field}>
                <TextField
                  autoFocus={field === 'title'}
                  disabled={saving}
                  fullWidth
                  label={translate(`resources.song.fields.${field}`, {
                    _: fieldFallbacks[field],
                  })}
                  onChange={setValue(field)}
                  required={field === 'title'}
                  value={metadata[field]}
                  variant="outlined"
                />
              </Grid>
            ))}
            {numericFields.map((field) => (
              <Grid item xs={6} sm={4} key={field}>
                <TextField
                  disabled={saving}
                  fullWidth
                  inputProps={{ min: 0 }}
                  label={translate(`resources.song.fields.${field}`, {
                    _: fieldFallbacks[field],
                  })}
                  onChange={setValue(field)}
                  type="number"
                  value={metadata[field]}
                  variant="outlined"
                />
              </Grid>
            ))}
            <Grid item xs={12}>
              <TextField
                disabled={saving}
                fullWidth
                label={translate('resources.song.fields.comment', {
                  _: fieldFallbacks.comment,
                })}
                minRows={3}
                multiline
                onChange={setValue('comment')}
                value={metadata.comment}
                variant="outlined"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={metadata.compilation}
                    disabled={saving}
                    onChange={setValue('compilation')}
                    color="primary"
                  />
                }
                label={translate('resources.song.fields.compilation', {
                  _: fieldFallbacks.compilation,
                })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button disabled={saving} onClick={onClose}>
            {translate('ra.action.cancel')}
          </Button>
          <Button
            color="primary"
            disabled={saving || !metadata.title.trim()}
            type="submit"
            variant="contained"
          >
            {translate('ra.action.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

SongEditDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  record: PropTypes.object.isRequired,
}

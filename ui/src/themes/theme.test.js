import themes from './index'
import { describe, it, expect } from 'vitest'

describe('HarmionPlaylistDetails styles', () => {
  const themeEntries = Object.entries(themes)

  it.each(themeEntries)(
    '%s should not set minWidth on details',
    (themeName, theme) => {
      const details = theme.overrides?.HarmionPlaylistDetails?.details
      expect(details?.minWidth).toBeUndefined()
    },
  )
})

import { describe, expect, it } from 'vitest'
import { frequencyEnergy } from './vinylAudioMotion'

describe('vinyl audio motion', () => {
  it('returns no energy for a silent frequency range', () => {
    const data = new Uint8Array(256)

    expect(frequencyEnergy(data, 48000, 512, 38, 210)).toBe(0)
  })

  it('calculates RMS energy from the requested frequency band', () => {
    const data = new Uint8Array(256)
    data[1] = 255

    expect(frequencyEnergy(data, 48000, 512, 38, 210)).toBeCloseTo(
      Math.sqrt(1 / 3),
      5,
    )
  })
})

import { useEffect, useState } from 'react'

export const DEFAULT_ARTWORK_PALETTE = [
  [102, 76, 156],
  [177, 72, 116],
  [53, 99, 126],
]

const paletteCache = new Map()

const colorDistance = (a, b) =>
  Math.sqrt(
    Math.pow(a[0] - b[0], 2) +
      Math.pow(a[1] - b[1], 2) +
      Math.pow(a[2] - b[2], 2),
  )

const saturation = ([red, green, blue]) => {
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  return max === 0 ? 0 : (max - min) / max
}

const luminance = ([red, green, blue]) =>
  (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255

export const extractArtworkPalette = (image) => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return DEFAULT_ARTWORK_PALETTE

  canvas.width = 48
  canvas.height = 48
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const buckets = new Map()

  for (let index = 0; index < pixels.length; index += 16) {
    if (pixels[index + 3] < 180) continue

    const color = [pixels[index], pixels[index + 1], pixels[index + 2]]
    const lightness = luminance(color)
    if (lightness < 0.055 || lightness > 0.94) continue

    const key = color.map((channel) => Math.round(channel / 24)).join('-')
    const existing = buckets.get(key) || {
      count: 0,
      red: 0,
      green: 0,
      blue: 0,
    }
    existing.count += 1
    existing.red += color[0]
    existing.green += color[1]
    existing.blue += color[2]
    buckets.set(key, existing)
  }

  const candidates = Array.from(buckets.values())
    .map((bucket) => {
      const color = [
        Math.round(bucket.red / bucket.count),
        Math.round(bucket.green / bucket.count),
        Math.round(bucket.blue / bucket.count),
      ]
      const colorfulness = saturation(color)
      const lightness = luminance(color)
      return {
        color,
        score:
          bucket.count *
          (0.65 + colorfulness * 1.5) *
          (0.75 + Math.min(lightness, 0.72)),
      }
    })
    .sort((a, b) => b.score - a.score)

  const palette = []
  candidates.forEach(({ color }) => {
    if (
      palette.length < 3 &&
      palette.every((selected) => colorDistance(selected, color) > 64)
    ) {
      palette.push(color)
    }
  })

  const seed = palette[0]
  if (seed && palette.length < 3) {
    const variants = [
      [seed[2], seed[0], seed[1]],
      seed.map((channel) => Math.min(255, Math.round(channel * 1.28))),
    ]
    variants.forEach((color) => {
      if (palette.length < 3) palette.push(color)
    })
  }

  return palette.length === 3 ? palette : DEFAULT_ARTWORK_PALETTE
}

export const useArtworkPalette = (url) => {
  const [palette, setPalette] = useState(DEFAULT_ARTWORK_PALETTE)

  useEffect(() => {
    if (!url) {
      setPalette(DEFAULT_ARTWORK_PALETTE)
      return undefined
    }

    if (paletteCache.has(url)) {
      setPalette(paletteCache.get(url))
      return undefined
    }

    let cancelled = false
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      if (cancelled) return
      try {
        const extracted = extractArtworkPalette(image)
        paletteCache.set(url, extracted)
        setPalette(extracted)
      } catch {
        setPalette(DEFAULT_ARTWORK_PALETTE)
      }
    }
    image.onerror = () => {
      if (!cancelled) setPalette(DEFAULT_ARTWORK_PALETTE)
    }
    image.src = url

    return () => {
      cancelled = true
    }
  }, [url])

  return palette
}

import { useEffect, useRef } from 'react'
import { usePlaybackAnalyser } from '../audioplayer/playbackInstance'

export const VINYL_LIGHT_RAYS = [
  { angle: -78, band: 'high', frequency: 9200 },
  { angle: -52, band: 'mid', frequency: 720 },
  { angle: -27, band: 'bass', frequency: 82 },
  { angle: -4, band: 'high', frequency: 5200 },
  { angle: 22, band: 'mid', frequency: 1350 },
  { angle: 48, band: 'bass', frequency: 128 },
  { angle: 76, band: 'high', frequency: 11800 },
  { angle: 105, band: 'mid', frequency: 390 },
  { angle: 134, band: 'bass', frequency: 58 },
  { angle: 164, band: 'high', frequency: 3600 },
  { angle: 194, band: 'mid', frequency: 2100 },
  { angle: 224, band: 'bass', frequency: 176 },
  { angle: 254, band: 'high', frequency: 7200 },
  { angle: 286, band: 'mid', frequency: 980 },
  { angle: 318, band: 'high', frequency: 4400 },
  { angle: 344, band: 'mid', frequency: 560 },
]

const clamp = (value, minimum = 0, maximum = 1) =>
  Math.min(maximum, Math.max(minimum, value))

const smooth = (current, target, elapsed, attack, release) => {
  const duration = target > current ? attack : release
  return current + (target - current) * (1 - Math.exp(-elapsed / duration))
}

const frequencyIndex = (frequency, sampleRate, fftSize, dataLength) =>
  Math.min(
    dataLength - 1,
    Math.max(0, Math.round((frequency * fftSize) / sampleRate)),
  )

export const frequencyEnergy = (
  data,
  sampleRate,
  fftSize,
  lowerFrequency,
  upperFrequency,
) => {
  if (!data?.length || !sampleRate || !fftSize) return 0

  const start = frequencyIndex(lowerFrequency, sampleRate, fftSize, data.length)
  const end = Math.max(
    start,
    frequencyIndex(upperFrequency, sampleRate, fftSize, data.length),
  )
  let total = 0

  for (let index = start; index <= end; index += 1) {
    const normalized = data[index] / 255
    total += normalized * normalized
  }

  return Math.sqrt(total / (end - start + 1))
}

const normalizeEnergy = (value) => clamp((value - 0.07) / 0.66)

const setProperty = (element, name, value) => {
  element?.style.setProperty(name, value)
}

const captureAudio = (instance) => {
  if (!instance) return null
  if (typeof instance.captureStream === 'function') {
    return instance.captureStream()
  }
  if (typeof instance.mozCaptureStream === 'function') {
    return instance.mozCaptureStream()
  }
  return null
}

export const useVinylAudioMotion = ({
  instance,
  isPlaying,
  rayRefs,
  sceneRef,
}) => {
  const sharedAnalysis = usePlaybackAnalyser()
  const playingRef = useRef(isPlaying)
  playingRef.current = isPlaying

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return undefined

    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
    if (prefersReducedMotion) return undefined

    let analyser = sharedAnalysis?.analyser || null
    let audioContext = sharedAnalysis?.context || null
    let ownedContext = null
    let capturedStream = null
    let capturedSource = null
    let frequencyData = analyser
      ? new Uint8Array(analyser.frequencyBinCount)
      : null
    let frameId
    let previousTime = performance.now()
    let orbit = 0
    let bass = 0
    let mids = 0
    let highs = 0
    let bassAverage = 0.12
    let previousBassTarget = 0
    let beat = 0
    let lastBeatAt = 0
    const rayLevels = VINYL_LIGHT_RAYS.map(() => 0)

    const prepareCapturedAnalysis = () => {
      if (analyser || ownedContext || !instance) return

      try {
        if (!capturedStream) {
          capturedStream = captureAudio(instance)
          capturedStream?.addEventListener?.(
            'addtrack',
            prepareCapturedAnalysis,
          )
        }
        if (!capturedStream?.getAudioTracks().length) return

        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext
        if (!AudioContextClass) return

        ownedContext = new AudioContextClass()
        capturedSource = ownedContext.createMediaStreamSource(capturedStream)
        analyser = ownedContext.createAnalyser()
        analyser.fftSize = 512
        analyser.minDecibels = -88
        analyser.maxDecibels = -18
        analyser.smoothingTimeConstant = 0.82
        capturedSource.connect(analyser)
        audioContext = ownedContext
        frequencyData = new Uint8Array(analyser.frequencyBinCount)
      } catch {
        ownedContext?.close().catch(() => {})
        ownedContext = null
        capturedSource = null
        analyser = null
        audioContext = null
        frequencyData = null
      }
    }

    const resumeAnalysis = () => {
      prepareCapturedAnalysis()
      if (audioContext?.state === 'suspended') {
        audioContext.resume().catch(() => {})
      }
    }

    prepareCapturedAnalysis()
    if (playingRef.current) resumeAnalysis()
    instance?.addEventListener('loadedmetadata', prepareCapturedAnalysis)
    instance?.addEventListener('playing', resumeAnalysis)

    const animate = (now) => {
      const elapsed = Math.min(now - previousTime, 64)
      previousTime = now
      const playing = playingRef.current
      let bassTarget = 0
      let midsTarget = 0
      let highsTarget = 0

      if (playing && analyser && frequencyData) {
        analyser.getByteFrequencyData(frequencyData)
        const sampleRate = audioContext?.sampleRate || 44100
        bassTarget = normalizeEnergy(
          frequencyEnergy(frequencyData, sampleRate, analyser.fftSize, 38, 210),
        )
        midsTarget = normalizeEnergy(
          frequencyEnergy(
            frequencyData,
            sampleRate,
            analyser.fftSize,
            210,
            2800,
          ),
        )
        highsTarget = normalizeEnergy(
          frequencyEnergy(
            frequencyData,
            sampleRate,
            analyser.fftSize,
            2800,
            Math.min(14000, sampleRate / 2),
          ),
        )
      } else if (playing) {
        const time = now / 1000
        bassTarget = 0.075 + Math.sin(time * 1.15) * 0.018
        midsTarget = 0.1 + Math.sin(time * 0.82 + 1.4) * 0.026
        highsTarget = 0.055 + Math.sin(time * 1.74 + 0.6) * 0.014
      }

      bass = smooth(bass, bassTarget, elapsed, 115, 430)
      mids = smooth(mids, midsTarget, elapsed, 82, 310)
      highs = smooth(highs, highsTarget, elapsed, 48, 210)
      bassAverage = smooth(bassAverage, bassTarget, elapsed, 950, 950)

      if (
        analyser &&
        playing &&
        now - lastBeatAt > 270 &&
        bassTarget > 0.22 &&
        bassTarget > bassAverage * 1.28 &&
        bassTarget - previousBassTarget > 0.035
      ) {
        beat = 1
        lastBeatAt = now
      } else {
        beat *= Math.exp(-elapsed / 245)
      }
      previousBassTarget = bassTarget

      const energy = bass * 0.42 + mids * 0.38 + highs * 0.2
      if (playing) {
        orbit = (orbit + (elapsed / 1000) * (2.4 + mids * 8.5)) % 360
      }

      setProperty(scene, '--orbit-angle', `${orbit.toFixed(3)}deg`)
      setProperty(
        scene,
        '--aura-scale',
        (1 + bass * 0.026 + beat * 0.048).toFixed(4),
      )
      setProperty(
        scene,
        '--aura-opacity',
        clamp(0.08 + energy * 0.58 + beat * 0.13).toFixed(3),
      )
      setProperty(
        scene,
        '--trail-opacity',
        clamp(0.06 + mids * 0.55 + highs * 0.2).toFixed(3),
      )
      setProperty(
        scene,
        '--bass-wave-opacity',
        clamp(bass * 0.34 + beat * 0.16).toFixed(3),
      )
      setProperty(scene, '--mid-wave-opacity', clamp(mids * 0.24).toFixed(3))
      setProperty(
        scene,
        '--reflection-opacity',
        clamp(0.48 + mids * 0.2 + highs * 0.08).toFixed(3),
      )
      setProperty(
        scene,
        '--reflection-shift',
        `${((mids - highs) * 5).toFixed(2)}px`,
      )

      VINYL_LIGHT_RAYS.forEach((ray, index) => {
        const bandLevel =
          ray.band === 'bass' ? bass : ray.band === 'mid' ? mids : highs
        let frequencyLevel = bandLevel

        if (analyser && frequencyData) {
          const sampleRate = audioContext?.sampleRate || 44100
          const bin = frequencyIndex(
            ray.frequency,
            sampleRate,
            analyser.fftSize,
            frequencyData.length,
          )
          frequencyLevel = normalizeEnergy(frequencyData[bin] / 255)
        }

        const organicMotion = 0.94 + Math.sin(now / 620 + index * 1.73) * 0.06
        let target =
          playing && (analyser || bandLevel > 0)
            ? clamp((bandLevel * 0.62 + frequencyLevel * 0.38) * organicMotion)
            : 0

        if (ray.band === 'bass') target = clamp(target + beat * 0.28)
        const attack = ray.band === 'high' ? 52 : ray.band === 'mid' ? 86 : 125
        const release =
          ray.band === 'high' ? 190 : ray.band === 'mid' ? 290 : 430
        rayLevels[index] = smooth(
          rayLevels[index],
          target,
          elapsed,
          attack,
          release,
        )

        const rayElement = rayRefs.current[index]
        setProperty(rayElement, '--ray-level', rayLevels[index].toFixed(3))
        setProperty(
          rayElement,
          '--ray-opacity',
          clamp(0.035 + rayLevels[index] * 0.78).toFixed(3),
        )
        setProperty(
          rayElement,
          '--ray-scale',
          (
            0.74 +
            rayLevels[index] * 0.34 +
            (ray.band === 'bass' ? beat * 0.07 : 0)
          ).toFixed(3),
        )
        setProperty(
          rayElement,
          '--ray-thickness',
          (0.7 + rayLevels[index] * 1.05).toFixed(3),
        )
        setProperty(
          rayElement,
          '--spark-scale',
          (0.45 + rayLevels[index] * 1.05).toFixed(3),
        )
      })

      frameId = window.requestAnimationFrame(animate)
    }

    frameId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(frameId)
      instance?.removeEventListener('loadedmetadata', prepareCapturedAnalysis)
      instance?.removeEventListener('playing', resumeAnalysis)
      capturedStream?.removeEventListener?.('addtrack', prepareCapturedAnalysis)
      capturedSource?.disconnect()
      ownedContext?.close().catch(() => {})
    }
  }, [instance, rayRefs, sceneRef, sharedAnalysis])
}

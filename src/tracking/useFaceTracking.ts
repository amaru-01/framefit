import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { startCamera, stopStream } from './camera'
import { createLandmarker as defaultCreate, type Landmarker } from './landmarker'
import type { Facing, FaceFrame, TrackingStatus } from './types'

export interface TrackingDeps {
  createLandmarker: () => Promise<Landmarker>
  startCamera: (f: Facing) => Promise<MediaStream>
}
const defaultDeps: TrackingDeps = { createLandmarker: () => defaultCreate(), startCamera }

export function useFaceTracking(videoRef: RefObject<HTMLVideoElement | null>, deps: TrackingDeps = defaultDeps) {
  const [frame, setFrame] = useState<FaceFrame | null>(null)
  const [status, setStatus] = useState<TrackingStatus>('idle')
  const [facing, setFacing] = useState<Facing>('user')
  const [attempt, setAttempt] = useState(0)
  const depsRef = useRef(deps)

  useEffect(() => {
    let cancelled = false
    let raf = 0
    let stream: MediaStream | null = null
    let landmarker: Landmarker | null = null
    setStatus('loading')

    const loop = () => {
      const video = videoRef.current
      if (video && landmarker) {
        const f = landmarker.detect(video, performance.now())
        setFrame((prev) => (f === null && prev === null ? prev : f))
      }
      raf = requestAnimationFrame(loop)
    }

    ;(async () => {
      try {
        stream = await depsRef.current.startCamera(facing)
        if (cancelled) return stopStream(stream)
        landmarker = await depsRef.current.createLandmarker()
        if (cancelled) return
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => undefined)
        }
        setStatus('ready')
        loop()
      } catch (e) {
        if (cancelled) return
        const name = (e as { name?: string })?.name
        setStatus(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error')
      }
    })()

    const onVisibility = () => {
      if (document.hidden) setFrame(null)
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
      stopStream(stream)
      landmarker?.close()
    }
  }, [facing, attempt, videoRef])

  const flip = useCallback(() => setFacing((f) => (f === 'user' ? 'environment' : 'user')), [])
  const retry = useCallback(() => setAttempt((a) => a + 1), [])
  return { frame, status, flip, retry, facing }
}

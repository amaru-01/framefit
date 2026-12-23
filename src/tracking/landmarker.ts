import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import { OneEuroFilter } from './oneEuro'
import type { FaceFrame } from './types'

export interface Landmarker {
  detect(video: HTMLVideoElement, ts: number): FaceFrame | null
  close(): void
}

/** Detection below this presence score is treated as "no face" (low light, partial face). */
const MIN_PRESENCE = 0.5

export async function createLandmarker(base = '/mediapipe'): Promise<Landmarker> {
  const fileset = await FilesetResolver.forVisionTasks(`${base}/wasm`)
  const lm = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: `${base}/face_landmarker.task`, delegate: 'GPU' },
    runningMode: 'VIDEO',
    numFaces: 1,
    minFacePresenceConfidence: MIN_PRESENCE,
    outputFacialTransformationMatrixes: true,
  })
  const filters = Array.from({ length: 16 }, () => new OneEuroFilter({ minCutoff: 1.2, beta: 0.05 }))
  let lastVideoTime = -1

  return {
    detect(video, ts) {
      if (video.readyState < 2 || video.currentTime === lastVideoTime) return null
      lastVideoTime = video.currentTime
      const res = lm.detectForVideo(video, ts)
      const landmarks = res.faceLandmarks[0]
      const raw = res.facialTransformationMatrixes?.[0]?.data
      if (!landmarks || !raw) return null
      const matrix = Array.from(raw, (v, i) => filters[i].filter(v, ts))
      return {
        timestamp: ts,
        landmarks: landmarks.map(({ x, y, z }) => ({ x, y, z })),
        matrix,
        videoSize: { w: video.videoWidth, h: video.videoHeight },
      }
    },
    close: () => lm.close(),
  }
}

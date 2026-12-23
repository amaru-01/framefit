// Dev-only: run MediaPipe on a still image and expose landmarks + matrix for diagnosis.
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

;(window as unknown as { run: () => Promise<unknown> }).run = async () => {
  const fs = await FilesetResolver.forVisionTasks('/mediapipe/wasm')
  const lm = await FaceLandmarker.createFromOptions(fs, {
    baseOptions: { modelAssetPath: '/mediapipe/face_landmarker.task', delegate: 'CPU' },
    runningMode: 'IMAGE', numFaces: 1, outputFacialTransformationMatrixes: true,
  })
  const img = document.getElementById('im') as HTMLImageElement
  await img.decode()
  const r = lm.detect(img)
  return { w: img.naturalWidth, h: img.naturalHeight, lm: r.faceLandmarks[0].map(({ x, y, z }) => [x, y, z]), matrix: Array.from(r.facialTransformationMatrixes[0].data) }
}

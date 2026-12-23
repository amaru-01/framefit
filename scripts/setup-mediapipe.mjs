// Copies MediaPipe WASM from node_modules and downloads the face model into public/mediapipe/.
import { cp, mkdir, writeFile, access } from 'node:fs/promises'

const out = 'public/mediapipe'
const model = `${out}/face_landmarker.task`
await mkdir(out, { recursive: true })
await cp('node_modules/@mediapipe/tasks-vision/wasm', `${out}/wasm`, { recursive: true })
try {
  await access(model)
} catch {
  const url = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
  const res = await fetch(url)
  if (!res.ok) throw new Error(`model download failed: ${res.status}`)
  await writeFile(model, Buffer.from(await res.arrayBuffer()))
}
console.log('mediapipe assets ready')

// Dev-only: renders a frame on a synthetic face so the look can be checked without a camera.
// /preview.html?frame=round-01&yaw=40&pitch=0&roll=0&preset=metal&colour=%231f3a5f&head=1
import { createRoot } from 'react-dom/client'
import { Euler, Quaternion, Vector3 } from 'three'
import { FrameCanvas } from '../render/FrameCanvas'
import { PRESETS } from '../render/materials'
import type { FaceFrame, Landmark } from '../tracking/types'

const q = new URLSearchParams(location.search)
const deg = (k: string) => (Number(q.get(k) ?? 0) * Math.PI) / 180
const W = 1280, H = 720
const s = 2.5 // px per mm
const rot = new Quaternion().setFromEuler(new Euler(deg('pitch'), deg('yaw'), deg('roll'), 'YXZ'))
const lm: Landmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
const BY = 0.46 // bridge height in the image
const put = (i: number, mm: [number, number, number]) => {
  const v = new Vector3(...mm).applyQuaternion(rot)
  lm[i] = { x: 0.5 + (v.x * s) / W, y: BY - (v.y * s) / H, z: -(v.z * s) / W }
}
put(234, [-70, 0, 0]); put(454, [70, 0, 0]); put(10, [0, 90, 0]); put(152, [0, -90, 0])
put(168, [0, 0, 0]); put(6, [0, -12, 0])
put(468, [-31.5, 0, 0]); put(473, [31.5, 0, 0])
for (const [c, a, b, t, d] of [[-31.5, 469, 471, 470, 472], [31.5, 474, 476, 475, 477]] as const) {
  put(a, [c - 5.85, 0, 0]); put(b, [c + 5.85, 0, 0]); put(t, [c, 5.85, 0]); put(d, [c, -5.85, 0])
}
const face: FaceFrame = { timestamp: 1000, landmarks: lm, matrix: new Array(16).fill(0), videoSize: { w: W, h: H } }
const preset = PRESETS.find((p) => p.id === q.get('preset')) ?? PRESETS[0]

createRoot(document.getElementById('root')!).render(
  <div style={{ position: 'relative', width: W, height: H, background: '#cfcfcf' }}>
    <FrameCanvas face={face} frameUrl={`/frames/${q.get('frame') ?? 'round-01'}.glb`} preset={preset} colour={q.get('colour') ?? '#1f3a5f'} debugHead={q.get('head') === '1'} />
  </div>,
)

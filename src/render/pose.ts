import { Matrix4, Quaternion, Vector3 } from 'three'
import type { FaceFrame } from '../tracking/types'
import { OneEuroFilter } from '../tracking/oneEuro'

export const IRIS_MM = 11.7
/** Assumed diagonal field of view of the camera (typical laptop / phone front cameras: 70-80 degrees). */
export const DIAG_FOV_DEG = 75

/** Focal length in pixels for a video of w x h, from the assumed diagonal field of view. */
export const focalPx = (w: number, h: number, diagDeg = DIAG_FOV_DEG) => Math.hypot(w, h) / 2 / Math.tan((diagDeg * Math.PI) / 360)

/** Typical bizygomatic (cheekbone) width, used to sanity-check the iris-based scale. */
export const CHEEK_MM = 140
const MAX_DISAGREE = 0.25

export type Pose = {
  /** Centred, y-up pixels of the video frame (origin = frame centre). */
  position: [number, number, number]
  quaternion: [number, number, number, number]
  /** Pixels per millimetre. */
  scale: number
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }, w: number, h: number) =>
  Math.hypot((a.x - b.x) * w, (a.y - b.y) * h)

/**
 * Where the frame goes and how big it is.
 * Scale: iris diameter (11.7 mm) or, when the maker/staff supplies it, the pupil distance.
 * If the iris-based scale disagrees with the cheek-width estimate by >25 %, trust the cheeks.
 */
export function poseFromFrame(f: FaceFrame, ipdMm?: number): Pose {
  const { landmarks: lm, videoSize } = f
  const { w, h } = videoSize

  const irisPx = Math.max(
    dist(lm[469], lm[471], w, h),
    dist(lm[470], lm[472], w, h),
    dist(lm[474], lm[476], w, h),
    dist(lm[475], lm[477], w, h),
  )
  const cheekScale = dist(lm[234], lm[454], w, h) / CHEEK_MM
  let scale: number
  if (ipdMm && ipdMm > 0) {
    scale = dist(lm[468], lm[473], w, h) / ipdMm
  } else {
    scale = irisPx / IRIS_MM
    if (cheekScale > 0 && Math.abs(scale - cheekScale) / cheekScale > MAX_DISAGREE) scale = cheekScale
  }

  // Frame origin = lens-centre height = pupil level, on the face's midline.
  const bx = (lm[468].x + lm[473].x) / 2
  const by = (lm[468].y + lm[473].y) / 2
  const position: Pose['position'] = [(bx - 0.5) * w, -(by - 0.5) * h, 0]

  const q = headRotation(f)
  return { position, quaternion: [q.x, q.y, q.z, q.w], scale }
}

/**
 * Head rotation from the landmarks themselves (cheek-to-cheek = right, chin-to-forehead = up,
 * right x up = toward the camera). This avoids relying on the facial-transformation matrix's
 * axis conventions, which were easy to get subtly wrong. Valid up to roughly +-80 degrees of yaw.
 */
export function headRotation(f: FaceFrame): Quaternion {
  const { landmarks: lm, videoSize } = f
  const P = (i: number) => new Vector3((lm[i].x - 0.5) * videoSize.w, -(lm[i].y - 0.5) * videoSize.h, -lm[i].z * videoSize.w)
  const right = P(454).sub(P(234))
  if (right.x < 0) right.negate()
  const upRaw = P(10).sub(P(152))
  right.normalize()
  const forward = new Vector3().crossVectors(right, upRaw).normalize()
  const up = new Vector3().crossVectors(forward, right).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, forward))
}

/** Extra smoothing for the values derived from landmarks (the matrix is already filtered). */
export class PoseSmoother {
  private fx = new OneEuroFilter({ minCutoff: 1.5, beta: 0.1 })
  private fy = new OneEuroFilter({ minCutoff: 1.5, beta: 0.1 })
  private fs = new OneEuroFilter({ minCutoff: 0.8, beta: 0.01 })
  private fq = [0, 1, 2, 3].map(() => new OneEuroFilter({ minCutoff: 1.5, beta: 0.2 }))
  private prevQ: Quaternion | null = null
  smooth(p: Pose, ts: number): Pose {
    const q = new Quaternion(...p.quaternion)
    if (this.prevQ && q.dot(this.prevQ) < 0) q.set(-q.x, -q.y, -q.z, -q.w) // same rotation, keep the filters continuous
    const out = new Quaternion(this.fq[0].filter(q.x, ts), this.fq[1].filter(q.y, ts), this.fq[2].filter(q.z, ts), this.fq[3].filter(q.w, ts)).normalize()
    this.prevQ = out
    return {
      position: [this.fx.filter(p.position[0], ts), this.fy.filter(p.position[1], ts), 0],
      quaternion: [out.x, out.y, out.z, out.w],
      scale: this.fs.filter(p.scale, ts),
    }
  }
}

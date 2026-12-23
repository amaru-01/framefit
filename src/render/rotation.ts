import { Euler, Matrix4, Quaternion } from 'three'
import type { FaceFrame } from '../tracking/types'
import { headRotation } from './pose'

/** Votes on whether MediaPipe's matrix agrees in sign with what the landmarks show. */
class SignVote {
  private sum = 0
  add(matrixAngle: number, landmarkAngle: number, minAbsRad: number): void {
    if (Math.abs(landmarkAngle) < minAbsRad) return
    this.sum = this.sum * 0.995 + Math.sign(matrixAngle * landmarkAngle) * Math.min(Math.abs(landmarkAngle), 0.5)
  }
  get confident(): boolean { return Math.abs(this.sum) > 0.6 }
  /** +1 = matrix sign is right, -1 = it is mirrored. */
  get sign(): 1 | -1 { return this.sum < 0 ? -1 : 1 }
}

const eulerOf = (q: Quaternion) => new Euler().setFromQuaternion(q, 'YXZ') // x = pitch, y = yaw, z = roll
const isZero = (m: number[]) => m.every((v) => v === 0)

/**
 * Head rotation = MediaPipe's facial transformation matrix (stable: fitted to all 478 points),
 * with each axis' sign checked against the landmarks. The landmark estimate alone is noisy in
 * pitch, but its sign is reliable once the head is turned a little, so it arbitrates conventions
 * we could not otherwise confirm (e.g. mirrored yaw/roll). Until a vote is confident the
 * landmark-based yaw/roll are used.
 */
export class RotationEstimator {
  private yaw = new SignVote()
  private pitch = new SignVote()
  private roll = new SignVote()

  resolve(f: FaceFrame): Quaternion {
    const land = headRotation(f)
    if (isZero(f.matrix)) return land
    const m = eulerOf(new Quaternion().setFromRotationMatrix(new Matrix4().fromArray(f.matrix)))
    const l = eulerOf(land)
    const lm = f.landmarks
    const dx = (lm[473].x - lm[468].x) * f.videoSize.w
    const dy = -(lm[473].y - lm[468].y) * f.videoSize.h
    const eyeRoll = Math.atan2(dx < 0 ? -dy : dy, Math.abs(dx)) // 2D roll from the line between the pupils

    this.yaw.add(m.y, l.y, 0.14)
    this.pitch.add(m.x, l.x, 0.14)
    this.roll.add(m.z, eyeRoll, 0.1)

    const yaw = this.yaw.confident ? this.yaw.sign * m.y : l.y
    const pitch = this.pitch.confident ? this.pitch.sign * m.x : m.x
    const roll = this.roll.confident ? this.roll.sign * m.z : eyeRoll
    return new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
  }
}

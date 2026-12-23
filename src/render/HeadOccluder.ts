import { Mesh, MeshBasicMaterial, SphereGeometry } from 'three'

/**
 * Invisible head-shaped mesh that only writes depth, so temples vanish behind the face and head.
 * Units are millimetres in head space (+Z toward the camera, origin at the nose-bridge point).
 * A superellipsoid (exponent N): boxy enough that the temples stay hidden when the head is nodded
 * and the far-side arm is hidden by the face instead of floating in front of it.
 * It is wide enough to hide both temple arms in a front view; the app lets the *near* arm ignore
 * it once the head is turned (see FrameCanvas), so a side view still shows the arm to the ear.
 */
export const HEAD = { halfWidth: 80, halfHeight: 105, halfDepth: 100, frontZ: 6, centerY: -10, exponent: 6 }

export function createHeadOccluder(halfWidthMm: number = HEAD.halfWidth): Mesh {
  const g = new SphereGeometry(1, 40, 28)
  const pos = g.attributes.position
  const n = HEAD.exponent
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    // unit sphere -> superellipsoid |x|^n + |y|^n + |z|^n = 1 (boxier skull: wide at the temples, flat-ish sides and top)
    const k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n)
    pos.setXYZ(i, x * k, y * k, z * k)
  }
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshBasicMaterial({ colorWrite: false }))
  m.scale.set(halfWidthMm, HEAD.halfHeight, HEAD.halfDepth)
  m.position.set(0, HEAD.centerY, HEAD.frontZ - HEAD.halfDepth)
  m.renderOrder = -1 // draw first so its depth hides what comes after
  return m
}

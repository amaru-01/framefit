import { useEffect, useRef, type RefObject } from 'react'
import {
  AmbientLight, DirectionalLight, Group, MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { FaceFrame } from '../tracking/types'
import { loadFrame, type LoadedFrame } from './loadFrame'
import { applyMaterial, type MaterialPreset } from './materials'
import { createHeadOccluder } from './HeadOccluder'
import { PoseSmoother, focalPx, poseFromFrame } from './pose'
import { RotationEstimator } from './rotation'

/** Frame origin sits this far in front of the pupil plane (mm): ~12 mm vertex distance plus the rim depth. */
const FRAME_FORWARD_MM = 14
const HOLD_MS = 300
/** When the ear anchors differ in depth by more than this (mm), the nearer temple arm is drawn unoccluded. */
const NEAR_TEMPLE_MM = 30

/** Lets the UI grab the current 3D layer (re-rendered first, because a WebGL canvas reads blank once presented). */
export type CanvasHandle = { capture(): HTMLCanvasElement | null }

type Props = {
  handleRef?: RefObject<CanvasHandle | null>
  face: FaceFrame | null
  frameUrl: string | null
  preset: MaterialPreset
  colour: string
  ipdMm?: number
  /** Dev: draw the head-shaped occluder in skin colour so its fit can be judged. */
  debugHead?: boolean
  onError?: (message: string | null) => void
}

type Ctx = { occluder: Mesh; renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; head: Group; smoother: PoseSmoother; rotation: RotationEstimator }

export function FrameCanvas({ handleRef, face, frameUrl, preset, colour, ipdMm, debugHead, onError }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctx = useRef<Ctx | null>(null)
  const loaded = useRef<LoadedFrame | null>(null)
  const hideTimer = useRef<number>(0)
  const latest = useRef({ preset, colour })
  latest.current = { preset, colour }

  // one-time renderer / scene
  useEffect(() => {
    const canvas = canvasRef.current!
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    const scene = new Scene()
    const pmrem = new PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.add(new AmbientLight(0xffffff, 0.4))
    const key = new DirectionalLight(0xffffff, 1.2)
    key.position.set(0.3, 0.8, 1)
    scene.add(key)
    const camera = new PerspectiveCamera(45, 1, 10, 20000)
    const head = new Group()
    const occluder = createHeadOccluder()
    head.add(occluder)
    head.visible = false
    scene.add(head)
    ctx.current = { occluder, renderer, scene, camera, head, smoother: new PoseSmoother(), rotation: new RotationEstimator() }
    return () => {
      loaded.current?.dispose()
      loaded.current = null
      pmrem.dispose()
      renderer.dispose()
      ctx.current = null
    }
  }, [])

  useEffect(() => {
    if (!handleRef) return
    handleRef.current = {
      capture: () => {
        const c = ctx.current
        if (!c) return null
        c.renderer.render(c.scene, c.camera)
        return canvasRef.current
      },
    }
    return () => { handleRef.current = null }
  }, [handleRef])

  // load / swap the frame model
  useEffect(() => {
    const c = ctx.current
    if (!c) return
    const abort = new AbortController()
    if (loaded.current) {
      c.head.remove(loaded.current.root)
      loaded.current.dispose()
      loaded.current = null
    }
    if (!frameUrl) return
    loadFrame(frameUrl, abort.signal)
      .then(async (f) => {
        if (abort.signal.aborted) return f.dispose()
        f.root.position.set(0, 0, FRAME_FORWARD_MM)
        c.head.add(f.root)
        loaded.current = f
        const { preset: p, colour: col } = latest.current
        await applyMaterial(f, 'frame', p, col)
        onError?.(null)
        applyTempleOcclusion(c.head, f)
        c.renderer.render(c.scene, c.camera)
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name === 'AbortError') return
        onError?.(e instanceof Error ? e.message : String(e))
      })
    return () => abort.abort()
  }, [frameUrl, onError])

  // material / colour changes
  useEffect(() => {
    const f = loaded.current
    const c = ctx.current
    if (f && c) applyMaterial(f, 'frame', preset, colour).then(() => c.renderer.render(c.scene, c.camera)).catch((e) => onError?.(String(e)))
  }, [preset, colour, frameUrl, onError])

  useEffect(() => {
    const c = ctx.current
    if (!c) return
    ;(c.occluder.material as MeshBasicMaterial).colorWrite = !!debugHead
    ;(c.occluder.material as MeshBasicMaterial).color.set('#d9a98a')
    c.renderer.render(c.scene, c.camera)
  }, [debugHead])

  // follow the face
  useEffect(() => {
    const c = ctx.current
    const canvas = canvasRef.current
    if (!c || !canvas) return
    window.clearTimeout(hideTimer.current)
    if (face) {
      const { w, h } = face.videoSize
      if (canvas.width !== Math.round(w * c.renderer.getPixelRatio())) {
        c.renderer.setSize(w, h, false)
        c.camera.aspect = w / h
        c.camera.fov = MathUtils.radToDeg(2 * Math.atan(h / 2 / focalPx(w, h)))
        c.camera.updateProjectionMatrix()
      }
      const raw = poseFromFrame(face, ipdMm)
      const rq = c.rotation.resolve(face)
      raw.quaternion = [rq.x, rq.y, rq.z, rq.w]
      const p = c.smoother.smooth(raw, face.timestamp)
      // Scene unit = 1 mm. Camera at the origin looking down -Z; px/mm tells us how far away the face is.
      const f = focalPx(w, h)
      c.head.position.set(p.position[0] / p.scale, p.position[1] / p.scale, -f / p.scale)
      c.head.quaternion.set(...p.quaternion)
      c.head.scale.setScalar(1)
      c.head.visible = true
      applyTempleOcclusion(c.head, loaded.current)
      canvas.style.opacity = '1'
      c.renderer.render(c.scene, c.camera)
    } else {
      hideTimer.current = window.setTimeout(() => {
        canvas.style.opacity = '0'
        window.setTimeout(() => { c.head.visible = false; c.renderer.render(c.scene, c.camera) }, 220)
      }, HOLD_MS)
    }
    return () => window.clearTimeout(hideTimer.current)
  }, [face, ipdMm])

  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', pointerEvents: 'none', transition: 'opacity 200ms' }} />
}

const setOrder = (o: Object3D | null, order: number) => o?.traverse((m) => { if (m instanceof Mesh) m.renderOrder = order })

/** Near arm drawn before the head occluder writes depth (so it stays visible); far arm after (so the head hides it). */
function applyTempleOcclusion(head: Group, f: LoadedFrame | null): void {
  if (!f) return
  head.updateMatrixWorld(true)
  const zL = f.anchors.earL.getWorldPosition(new Vector3()).z
  const zR = f.anchors.earR.getWorldPosition(new Vector3()).z // camera looks down -Z: larger z = nearer
  const dz = zR - zL
  const near = Math.abs(dz) < NEAR_TEMPLE_MM ? null : dz > 0 ? 'R' : 'L'
  setOrder(f.temples.L, near === 'L' ? -2 : 0)
  setOrder(f.temples.R, near === 'R' ? -2 : 0)
}

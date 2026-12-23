import { useImperativeHandle, type Ref, type RefObject } from 'react'
import { FrameCanvas, type CanvasHandle } from '../render/FrameCanvas'
import type { MaterialPreset } from '../render/materials'
import type { FaceFrame, Facing, TrackingStatus } from '../tracking/types'
import { composeSnapshot } from './snapshot'

export type StageHandle = { capture(): string | null }

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  glRef: RefObject<CanvasHandle | null>
  handleRef?: Ref<StageHandle>
  face: FaceFrame | null
  status: TrackingStatus
  facing: Facing
  retry(): void
  frameUrl: string | null
  preset: MaterialPreset
  colour: string
  onFrameError(message: string | null): void
}

/** The live camera with the 3D frame on top. Always mounted; screens overlay it. */
export function CameraStage({ videoRef, glRef, handleRef, face, status, facing, retry, frameUrl, preset, colour, onFrameError }: Props) {
  const mirror = facing === 'user'
  useImperativeHandle(handleRef, () => ({
    capture: () => (videoRef.current ? composeSnapshot(videoRef.current, glRef.current?.capture() ?? null, mirror) : null),
  }), [videoRef, glRef, mirror])

  return (
    <div className="stage">
      <video ref={videoRef} playsInline muted style={{ transform: mirror ? 'scaleX(-1)' : 'none' }} />
      <FrameCanvas handleRef={glRef} face={face} frameUrl={frameUrl} preset={preset} colour={colour} onError={onFrameError} />
      {status === 'loading' && <p className="cam-msg" role="status">Starting camera…</p>}
      {status === 'denied' && (
        <div className="cam-msg" role="alert">
          <p>Camera access was blocked. Allow the camera for this site, then retry.</p>
          <button className="chip primary" onClick={retry}>Retry</button>
        </div>
      )}
      {status === 'error' && (
        <div className="cam-msg" role="alert">
          <p>The camera or face tracker could not start.</p>
          <button className="chip primary" onClick={retry}>Retry</button>
        </div>
      )}
    </div>
  )
}

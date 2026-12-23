export type Landmark = { x: number; y: number; z: number }

export type FaceFrame = {
  timestamp: number
  /** 478 normalised landmarks (x,y in 0..1 of the video, z relative depth). */
  landmarks: Landmark[]
  /** 16 numbers, column-major 4x4 facial transformation matrix (smoothed). */
  matrix: number[]
  videoSize: { w: number; h: number }
}

export type TrackingStatus = 'idle' | 'loading' | 'ready' | 'denied' | 'error'
export type Facing = 'user' | 'environment'

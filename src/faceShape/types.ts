/**
 * Face-shape types shared by the catalog, session and UI.
 * Plan 3 (classifier) must produce `ScanResult` and re-export `FaceShape` from here.
 */
export const FACE_SHAPES = ['oval', 'round', 'square', 'heart', 'oblong', 'diamond'] as const
export type FaceShape = (typeof FACE_SHAPES)[number]

export type ScanResult = {
  /** Scores per shape, summing to about 1. */
  scores: Record<FaceShape, number>
  top: FaceShape
  /** True when the top two scores are within 0.10: show both, never a single false certainty. */
  ambiguous: boolean
}

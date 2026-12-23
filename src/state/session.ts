import { create } from 'zustand'
import type { FaceShape, ScanResult } from '../faceShape/types'

export const MAX_SNAPSHOTS = 3

export type Snapshot = { image: string; frameId: string; preset: string; colour: string }
export type MaterialChoice = { preset: string; colour: string }

const DEFAULT_MATERIAL: MaterialChoice = { preset: 'acetate', colour: '#7b4a2d' }

type State = {
  faceShape: ScanResult | null
  override: FaceShape | null
  selectedFrameId: string | null
  materialChoice: MaterialChoice
  snapshots: Snapshot[]
  notes: string
}
type Actions = {
  setScan(r: ScanResult | null): void
  setOverride(s: FaceShape | null): void
  selectFrame(id: string | null): void
  setMaterial(preset: string): void
  setColour(hex: string): void
  addSnapshot(s: Snapshot): void
  setNotes(t: string): void
  /** Between customers: clears scan, selections, snapshots and notes. */
  reset(): void
}

const initial = (): State => ({
  faceShape: null,
  override: null,
  selectedFrameId: null,
  materialChoice: { ...DEFAULT_MATERIAL },
  snapshots: [],
  notes: '',
})

export const useSession = create<State & Actions>((set) => ({
  ...initial(),
  setScan: (faceShape) => set({ faceShape }),
  setOverride: (override) => set({ override }),
  selectFrame: (selectedFrameId) => set({ selectedFrameId }),
  setMaterial: (preset) => set((s) => ({ materialChoice: { ...s.materialChoice, preset } })),
  setColour: (colour) => set((s) => ({ materialChoice: { ...s.materialChoice, colour } })),
  addSnapshot: (snap) => set((s) => ({ snapshots: [...s.snapshots, snap].slice(-MAX_SNAPSHOTS) })),
  setNotes: (notes) => set({ notes }),
  reset: () => set(initial()),
}))

/** The shape the app acts on: the staff override if set, otherwise the detected top shape. */
export const effectiveFaceShape = (s: Pick<State, 'faceShape' | 'override'>): FaceShape | null => s.override ?? s.faceShape?.top ?? null

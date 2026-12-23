import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { useFaceTracking } from './useFaceTracking'

const stream = { getTracks: () => [] } as unknown as MediaStream
const video = { readyState: 4, currentTime: 1, play: async () => undefined } as unknown as HTMLVideoElement
const ref = { current: video }

describe('useFaceTracking', () => {
  it('status goes loading -> ready', async () => {
    const deps = {
      startCamera: vi.fn().mockResolvedValue(stream),
      createLandmarker: vi.fn().mockResolvedValue({ detect: () => null, close: () => undefined }),
    }
    const { result } = renderHook(() => useFaceTracking(ref, deps))
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('ready'))
  })

  it('denied permission yields status "denied"', async () => {
    const deps = {
      startCamera: vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'NotAllowedError' })),
      createLandmarker: vi.fn(),
    }
    const { result } = renderHook(() => useFaceTracking(ref, deps))
    await waitFor(() => expect(result.current.status).toBe('denied'))
  })

  it('no face yields frame null', async () => {
    const deps = {
      startCamera: vi.fn().mockResolvedValue(stream),
      createLandmarker: vi.fn().mockResolvedValue({ detect: () => null, close: () => undefined }),
    }
    const { result } = renderHook(() => useFaceTracking(ref, deps))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.frame).toBeNull()
  })
})

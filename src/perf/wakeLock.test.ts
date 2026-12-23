import { describe, expect, it, vi } from 'vitest'
import { WakeLockHolder } from './wakeLock'

const fakeLock = () => {
  const l = { released: false, release: vi.fn(async () => { l.released = true }) }
  return l
}

describe('WakeLockHolder', () => {
  it('requests a screen lock when started and releases it when stopped', async () => {
    const lock = fakeLock()
    const request = vi.fn(async () => lock)
    const h = new WakeLockHolder({ request })
    await h.start()
    expect(request).toHaveBeenCalledWith('screen')
    await h.stop()
    expect(lock.release).toHaveBeenCalled()
  })
  it('asks again when the page comes back to the foreground (the browser drops the lock when hidden)', async () => {
    const locks0 = fakeLock()
    const locks = [locks0, fakeLock()]
    const request = vi.fn(async () => locks.shift()!)
    const h = new WakeLockHolder({ request })
    await h.start()
    locks0.released = true // the browser released it when the page was hidden
    await h.reacquire()
    expect(request).toHaveBeenCalledTimes(2)
  })
  it('does not stack locks if it is already held', async () => {
    const request = vi.fn(async () => fakeLock())
    const h = new WakeLockHolder({ request })
    await h.start(); await h.start(); await h.reacquire()
    expect(request).toHaveBeenCalledTimes(1)
  })
  it('does nothing without browser support, and never throws if the request is refused', async () => {
    await expect(new WakeLockHolder(undefined).start()).resolves.toBeUndefined()
    const h = new WakeLockHolder({ request: async () => { throw new Error('NotAllowedError') } })
    await expect(h.start()).resolves.toBeUndefined()
  })
  it('does not reacquire after it was stopped', async () => {
    const request = vi.fn(async () => fakeLock())
    const h = new WakeLockHolder({ request })
    await h.start(); await h.stop(); await h.reacquire()
    expect(request).toHaveBeenCalledTimes(1)
  })
})

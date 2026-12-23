import { useEffect } from 'react'

type Sentinel = { released: boolean; release(): Promise<void> }
type Api = { request(type: 'screen'): Promise<Sentinel> }

/** Keeps the tablet screen awake. The browser drops the lock whenever the page is hidden, so it must be re-requested. */
export class WakeLockHolder {
  private lock: Sentinel | null = null
  private wanted = false
  constructor(private readonly api: Api | undefined) {}

  async start(): Promise<void> {
    this.wanted = true
    await this.acquire()
  }

  async reacquire(): Promise<void> {
    if (this.wanted) await this.acquire()
  }

  async stop(): Promise<void> {
    this.wanted = false
    const l = this.lock
    this.lock = null
    try { await l?.release() } catch { /* already released */ }
  }

  private async acquire(): Promise<void> {
    if (!this.api || (this.lock && !this.lock.released)) return
    try { this.lock = await this.api.request('screen') } catch { this.lock = null /* refused (e.g. low battery): the session still works */ }
  }
}

/** Holds a screen wake lock while `active`. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return
    const holder = new WakeLockHolder((navigator as unknown as { wakeLock?: Api }).wakeLock)
    void holder.start()
    const onVisible = () => { if (document.visibilityState === 'visible') void holder.reacquire() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { document.removeEventListener('visibilitychange', onVisible); void holder.stop() }
  }, [active])
}

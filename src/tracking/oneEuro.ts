export interface OneEuroOptions {
  minCutoff: number
  beta: number
  dCutoff?: number
}

const alpha = (cutoff: number, dtSec: number) => {
  const tau = 1 / (2 * Math.PI * cutoff)
  return 1 / (1 + tau / dtSec)
}

/** One Euro filter (Casiez et al. 2012): low jitter when slow, low lag when fast. */
export class OneEuroFilter {
  private prev: number | null = null
  private dPrev = 0
  private lastTs = 0

  constructor(private readonly opts: OneEuroOptions) {}

  filter(value: number, timestampMs: number): number {
    if (this.prev === null) {
      this.prev = value
      this.lastTs = timestampMs
      return value
    }
    const dt = Math.max((timestampMs - this.lastTs) / 1000, 1e-3)
    this.lastTs = timestampMs
    const dCutoff = this.opts.dCutoff ?? 1
    const dRaw = (value - this.prev) / dt
    const dHat = this.dPrev + alpha(dCutoff, dt) * (dRaw - this.dPrev)
    this.dPrev = dHat
    const cutoff = this.opts.minCutoff + this.opts.beta * Math.abs(dHat)
    const out = this.prev + alpha(cutoff, dt) * (value - this.prev)
    this.prev = out
    return out
  }
}

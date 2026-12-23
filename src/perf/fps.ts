/** Rolling frames-per-second over the last `window` frames. */
export class FpsMeter {
  private times: number[] = []
  constructor(private readonly window = 60) {}

  tick(ts: number): void {
    const last = this.times[this.times.length - 1]
    if (last !== undefined && ts <= last) { this.times = [ts]; return }
    this.times.push(ts)
    if (this.times.length > this.window) this.times.shift()
  }

  average(): number {
    if (this.times.length < 2) return 0
    const span = this.times[this.times.length - 1] - this.times[0]
    return span > 0 ? ((this.times.length - 1) * 1000) / span : 0
  }
}

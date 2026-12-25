/**
 * Period detection from the simulated displacement trace, representing a
 * photogate placed at the equilibrium position. A "gate event" is a downward
 * zero crossing (x goes from positive to non-positive). The crossing time is
 * interpolated linearly between the last two simulation samples, so the
 * quantisation of the sampling (1/120 s) does not limit the period estimate.
 */
export class PeriodTimer {
  private prev: { t: number; x: number } | null = null;
  private lastCrossing: number | null = null;

  /** Feed one sample. Returns a full period (s) when a crossing completes one, else null. */
  update(simTime: number, x: number): number | null {
    let period: number | null = null;
    if (this.prev && this.prev.x > 0 && x <= 0) {
      const fraction = this.prev.x / (this.prev.x - x);
      const tc = this.prev.t + fraction * (simTime - this.prev.t);
      if (this.lastCrossing !== null) period = tc - this.lastCrossing;
      this.lastCrossing = tc;
    }
    this.prev = { t: simTime, x };
    return period;
  }

  reset(): void {
    this.prev = null;
    this.lastCrossing = null;
  }
}

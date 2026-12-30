/** 手応えのための時間の操り。止める、ゆっくりにする、少しあとに起こす */
export class Clock {
  private freeze = 0;
  private slowed = 0;
  private later: { t: number; run: () => void }[] = [];
  /** 当たった瞬間に、ほとんど止める */
  stop(t: number) { this.freeze = Math.max(this.freeze, t); }
  slow(t: number) { this.slowed = Math.max(this.slowed, t); }
  /** 少しあとに起きること。止まっている間は進まない */
  after(t: number, run: () => void) { this.later.push({ t, run }); }
  clear() { this.later = []; }

  /** このコマの時間の進み方 */
  scale(dt: number): number {
    if (this.freeze > 0) {
      this.freeze -= dt;
      return 0.03;
    }
    if (this.slowed > 0) {
      this.slowed -= dt;
      return 0.35;
    }
    return 1;
  }
  run(dt: number) {
    for (const k of this.later) k.t -= dt;
    const due = this.later.filter((k) => k.t <= 0);
    this.later = this.later.filter((k) => k.t > 0);
    due.forEach((k) => k.run());
  }
}

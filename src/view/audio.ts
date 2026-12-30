/** 効果音。音声ファイルを使わず、ノイズと発振器だけで鳴らす */
export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;

  /** ブラウザの決まりで、最初の操作のあとにしか始められない */
  start() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return;
    }
    const c = this.ctx;
    const comp = c.createDynamicsCompressor();
    this.out = c.createGain();
    this.out.gain.value = this.muted ? 0 : 0.5;
    this.out.connect(comp).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  toggle(): boolean {
    this.muted = !this.muted;
    if (this.ctx) this.out.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  private env(vol: number, len: number, attack = 0.002) {
    const c = this.ctx!;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(this.out);
    return g;
  }

  private hiss(vol: number, len: number, from: number, to: number, type: BiquadFilterType = 'lowpass', q = 0.8) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(to, c.currentTime + len);
    s.connect(f).connect(this.env(vol, len));
    s.start(c.currentTime, Math.random() * 0.8);
    s.stop(c.currentTime + len);
  }

  private tone(vol: number, len: number, from: number, to: number, type: OscillatorType = 'sine') {
    if (!this.ctx || this.muted) return;
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(to, c.currentTime + len);
    o.connect(this.env(vol, len));
    o.start();
    o.stop(c.currentTime + len);
  }

  rifle() { this.hiss(0.32, 0.09, 3800, 500); this.tone(0.25, 0.07, 190, 60, 'square'); }
  cannon() { this.hiss(0.8, 0.45, 2600, 90); this.tone(0.9, 0.4, 150, 34); }
  hit() { this.hiss(0.16, 0.05, 5200, 2600, 'bandpass', 5); }
  heavyHit() { this.hiss(0.5, 0.22, 2400, 300); this.tone(0.3, 0.25, 460, 180, 'triangle'); }
  shed() { this.tone(0.22, 0.3, 720, 310, 'square'); this.hiss(0.35, 0.2, 4200, 900, 'bandpass', 3); }
  breakOff() {
    this.hiss(1.1, 1.1, 4200, 50);
    this.tone(1.1, 0.9, 120, 24);
    this.tone(0.3, 0.75, 930, 140, 'sawtooth');
    this.tone(0.2, 1.1, 1370, 610, 'triangle');
  }
  explode() { this.hiss(1.3, 2.1, 2800, 35); this.tone(1.3, 1.6, 95, 18); }
  thud(heavy: boolean) { this.tone(heavy ? 0.6 : 0.2, 0.22, heavy ? 95 : 240, 38); this.hiss(heavy ? 0.4 : 0.15, 0.25, 1600, 150); }
  /** 術の音。系統ごとに変える */
  art(school: string) {
    if (school === '引') { this.tone(0.3, 0.7, 700, 90, 'triangle'); this.hiss(0.3, 0.6, 300, 3800, 'bandpass', 2); }
    else if (school === '浮') { this.tone(0.3, 0.8, 220, 880); this.tone(0.16, 0.9, 331, 1320, 'triangle'); }
    else if (school === '重') { this.tone(0.8, 0.7, 180, 26); this.hiss(0.3, 0.5, 1200, 80); }
    else { this.hiss(0.5, 0.25, 1800, 7200, 'bandpass', 1.5); this.tone(0.2, 0.2, 900, 2200, 'triangle'); }
  }
  reflect() { this.tone(0.22, 0.18, 1900, 900, 'triangle'); }
  levelUp() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(0.24, 0.5, f, f, 'triangle'), i * 90)); }
  /** 浮揚器が落ちる、うなりが下がる音 */
  liftOff() { this.tone(0.55, 0.9, 420, 28, 'sawtooth'); this.hiss(0.5, 0.7, 3000, 70); }
  liftOn() { this.tone(0.3, 0.7, 60, 520); this.tone(0.14, 0.8, 120, 1040, 'triangle'); }
  heavyStep() { this.tone(0.85, 0.34, 66, 20); this.hiss(0.32, 0.3, 900, 60); this.tone(0.07, 0.2, 310, 170, 'sawtooth'); }
  slam() { this.tone(1.3, 0.8, 80, 16); this.hiss(1, 0.9, 1800, 40); }
  scrape() { this.hiss(0.16, 0.12, 2600, 1300, 'bandpass', 3); }
  step() { this.tone(0.28, 0.13, 78, 34); this.hiss(0.07, 0.08, 900, 200); }
  dash() { this.hiss(0.65, 0.4, 5200, 260, 'bandpass', 0.7); this.tone(0.3, 0.25, 210, 50); }
  land(p: number) { this.tone(0.45 + p * 0.7, 0.32, 85, 24); this.hiss(0.2 + p * 0.5, 0.35, 1300, 100); }
  tick() { this.tone(0.12, 0.05, 1500, 1200, 'square'); }
  alert() { this.tone(0.2, 0.28, 330, 660, 'square'); }
  hurt() { this.hiss(0.7, 0.4, 1500, 80); this.tone(0.6, 0.35, 170, 45, 'sawtooth'); }
  incoming() { this.hiss(0.5, 0.5, 1900, 120); this.tone(0.5, 0.35, 115, 40); }
  charge() { this.tone(0.45, 1.2, 70, 420, 'sawtooth'); }
  stomp(k: number) { this.tone(0.9 * k, 0.4, 60, 20); this.hiss(0.4 * k, 0.4, 700, 60); }
  pick(kind: 'junk' | 'part' | 'chip') {
    if (kind === 'junk') this.tone(0.12, 0.07, 880, 1250, 'triangle');
    else {
      this.tone(0.35, 0.5, 520, 1050, 'triangle');
      this.tone(0.25, 0.9, kind === 'chip' ? 1560 : 780, kind === 'chip' ? 3100 : 1560, 'sine');
    }
  }
  travel() { this.hiss(0.4, 0.9, 400, 4200, 'bandpass', 1.2); this.tone(0.25, 0.9, 180, 720, 'sine'); }
  deny() { this.tone(0.2, 0.18, 220, 150, 'square'); }
  bank() { this.tone(0.3, 0.35, 392, 784, 'triangle'); }
  blast(k: number) { this.hiss(0.7 * k, 0.8, 2200, 50); this.tone(0.6 * k, 0.6, 90, 24); }
  jam(on: boolean) { this.hiss(0.3, 0.5, on ? 6000 : 900, on ? 700 : 5000, 'bandpass', 2); }
  missile() { this.hiss(0.25, 0.35, 1400, 4200, 'bandpass', 1.5); }
}

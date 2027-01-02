import type { ArtId } from '../core/arts';
import type { Vec3 } from '../core/math';
import cfg from '../data/music.json';
import { Band, type Mood } from '../sound/band';
import { Bank } from '../sound/bank';
import { RATE, resample } from '../sound/dsp';
import { gainOf, type Part } from '../sound/volume';
import { RECIPES, SOUND_IDS, type SoundId } from '../sound/recipes';

interface Play {
  gain?: number;
  /** 鳴った場所。省くと耳元で鳴る */
  at?: Vec3;
  rate?: number;
  /** 音の速さの分だけ遅らせる。遠くの爆発に使う */
  late?: boolean;
  /** 高さを毎回少しずらすのをやめる。続けて打つ音や、節のある音に使う */
  steady?: boolean;
  /** 鳴らすのを遅らせる秒数 */
  wait?: number;
}
/** 同じ音を重ねすぎないための、最短の間隔（秒） */
const GAP = 0.028;
const VOICES = 34;

/** 効果音。音声ファイルは使わず、波形を計算して作る。術や画面の音だけは発振器で鳴らす */
export class Sound {
  /** 設定で選んだ大きさ。試聴のページでは、いつも1倍にする */
  dial: (p: Part) => number = gainOf;
  private readonly parts: Partial<Record<Part, GainNode>> = {};
  private get muted() {
    return this.dial('sfx') === 0;
  }
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;

  private readonly bank_ = new Bank();
  private readonly bufs: Partial<Record<SoundId, AudioBuffer[]>> = {};
  private readonly last: Partial<Record<SoundId, number>> = {};
  private voices = 0;
  /** 全体の高さ。聴き比べのページで動かす */
  pitch = 1;
  /** 最後に出ていく音。検査に使う */
  master: AudioNode | null = null;
  private echo: ConvolverNode | null = null;
  private room: ConvolverNode | null = null;
  /** 反響だけが通る所。聴き比べのページで入れ切りする */
  private wet: GainNode | null = null;
  private wetOn = true;
  private readonly ear = { x: 0, y: 0, z: 0, yaw: 0 };
  private readonly loops: Partial<Record<SoundId, { vol: GainNode; tone: BiquadFilterNode; src: AudioBufferSourceNode }>> = {};

  private band: Band | null = null;
  /** 直前のコマで、BGMを流す場所にいたか */
  private field = false;

  /** 敵のいる場所のBGM。毎コマ呼ぶ */
  music(mood: Mood) {
    const on = mood.on && this.dial('music') > 0 && !document.hidden;
    if (!this.band || (on && (this.ctx!.state !== 'running' || !this.band.ready))) return;
    // 場所が変わったときはゆっくり、設定やタブの切り替えには素早く応える
    const moved = mood.on !== this.field;
    this.field = mood.on;
    this.band.update({ ...mood, on }, !moved ? cfg.fade.cut : mood.on ? cfg.fade.in : cfg.fade.out);
  }

  /** 聞く人の位置と向き */
  listen(p: Vec3, yaw: number) {
    Object.assign(this.ear, p, { yaw });
  }

  play(id: SoundId, { gain = 1, at, rate = 1, late = false, steady = false, wait: hold = 0 }: Play = {}) {
    const c = this.ctx;
    const waves = this.bank_.waves[id];
    if (!c || this.muted || !waves?.length || this.voices >= VOICES) return;
    const now = c.currentTime;
    if (now - (this.last[id] ?? -1) < GAP) return;
    this.last[id] = now;
    const src = c.createBufferSource();
    src.buffer = this.buffer(id, Math.floor(Math.random() * waves.length));
    src.playbackRate.value = rate * this.pitch * (steady ? 1 : 0.965 + Math.random() * 0.07);
    const vol = c.createGain();
    let node: AudioNode = src;
    let near = 1;
    let wait = hold;
    if (at) {
      const x = at.x - this.ear.x;
      const z = at.z - this.ear.z;
      const d = Math.hypot(x, at.y - this.ear.y, z);
      near = 1 / (1 + (d / 34) ** 1.35);
      if (near * gain < 0.015) return;
      if (late && d > 25) wait += Math.min(0.4, d / 340);
      if (d > 14) {
        // 遠いほど、空気に高い音を削られる
        const air = c.createBiquadFilter();
        air.type = 'lowpass';
        air.frequency.value = 17000 * Math.exp(-d / 62) + 420;
        node = node.connect(air);
      }
      const pan = c.createStereoPanner();
      const side = -(x * Math.cos(this.ear.yaw) - z * Math.sin(this.ear.yaw)) / Math.max(12, d);
      pan.pan.value = Math.max(-0.85, Math.min(0.85, side));
      node = node.connect(pan);
    }
    vol.gain.value = gain * near;
    node.connect(vol).connect(this.out);
    if (this.room) vol.connect(this.room);
    if (this.echo && RECIPES[id].echo > 0) {
      const send = c.createGain();
      // 遠い音ほど、直接の音より反響が目立つ
      send.gain.value = gain * RECIPES[id].echo * Math.sqrt(near) * 0.9;
      node.connect(send).connect(this.echo);
    }
    this.voices++;
    src.onended = () => this.voices--;
    src.start(now + wait);
  }

  private buffer(id: SoundId, i: number): AudioBuffer {
    const list = (this.bufs[id] ??= []);
    if (!list[i]) {
      const w = this.bank_.waves[id]![i];
      list[i] = this.ctx!.createBuffer(1, w.length, RATE);
      list[i].copyToChannel(w as Float32Array<ArrayBuffer>, 0);
    }
    return list[i];
  }

  /** 鳴り続けている音をすべて止める。別の画面や話の場面に入るとき */
  still() {
    for (const id of Object.keys(this.loops) as SoundId[]) this.hold(id, 0);
  }

  /** 鳴り続ける音。power は 0〜1 の勢いで、強いほど高く明るく鳴る。止めるときは余韻を残す */
  hold(id: SoundId, gain: number, power = 1) {
    const c = this.ctx;
    if (!c || !this.bank_.waves[id]?.length) return;
    let k = this.loops[id];
    if (!k) {
      if (gain <= 0) return;
      const vol = c.createGain();
      const tone = c.createBiquadFilter();
      const src = c.createBufferSource();
      vol.gain.value = 0;
      tone.type = 'lowpass';
      tone.frequency.value = 300;
      src.buffer = this.buffer(id, 0);
      src.loop = true;
      src.connect(tone).connect(vol).connect(this.out);
      if (this.room) vol.connect(this.room);
      src.start();
      k = this.loops[id] = { vol, tone, src };
    }
    const t = c.currentTime;
    const lag = gain > 0 ? 0.06 : 0.2;
    k.vol.gain.setTargetAtTime(gain, t, lag);
    k.tone.frequency.setTargetAtTime(gain > 0 ? 700 + 7000 * power * power : 260, t, lag * 1.4);
    k.src.playbackRate.setTargetAtTime(gain > 0 ? 0.82 + 0.26 * power : 0.7, t, lag * 2);
  }

  private setEcho() {
    const e = this.bank_.echo;
    if (!e || !this.ctx || this.echo) return;
    const c = this.ctx;
    // 反響が作れなくても、ほかの音とゲームは続ける。起きたことは js_error に残す
    try {
      const wet = c.createGain();
      wet.gain.value = this.wetOn ? 1 : 0;
      const space = (ir: [Float32Array, Float32Array], normalize: boolean) => {
        // ConvolverNode は、AudioContext と同じサンプルレートのバッファしか受け付けない。点が増えた分だけ大きくなるので、その分を割る
        const list = ir.map((w) => resample(w, c.sampleRate).map((v) => (v * RATE) / c.sampleRate));
        const b = c.createBuffer(2, list[0].length, c.sampleRate);
        list.forEach((w, i) => b.copyToChannel(w, i));
        const n = c.createConvolver();
        n.normalize = normalize;
        n.buffer = b;
        n.connect(wet);
        return n;
      };
      const [echo, room] = [space(e, true), space(this.bank_.room!, false)];
      wet.connect(this.out);
      Object.assign(this, { wet, echo, room });
    } catch (err) {
      // 古いブラウザには reportError が無い
      if (typeof reportError === 'function') reportError(err);
      else setTimeout(() => { throw err; });
    }
  }

  /** 反響を入れる、切る。聴き比べのページで使う */
  reverb(on: boolean) {
    this.wetOn = on;
    if (this.wet) this.wet.gain.setTargetAtTime(on ? 1 : 0, this.ctx!.currentTime, 0.02);
  }

  /** この端末のサンプルレート。始まる前は 0 */
  get rate() {
    return this.ctx?.sampleRate ?? 0;
  }

  /** 波形を差し替える。聴き比べのページで、候補を聴くときに使う */
  swap(id: SoundId, waves: Float32Array[]) {
    this.bank_.waves[id] = waves;
    delete this.bufs[id];
  }

  /** 用意できている音の種類。試聴のページで使う */
  get ready() {
    return SOUND_IDS.filter((id) => this.bank_.waves[id]?.length);
  }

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
    // 近い爆発で他の音が少し沈む、映画のような詰まり方にする
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.16;
    this.out = c.createGain();
    this.out.gain.value = 0.75;
    // 詰めきれなかった頭を丸め、耳障りな音割れを防ぐ
    const soft = c.createWaveShaper();
    soft.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.95 * Math.tanh((i / 512 - 1) * 1.25));
    const down = c.createGain();
    down.gain.value = 0.62;
    // 設定の大きさは圧縮のあとに掛ける。前に掛けると、下げても小さく聞こえにくい
    const parts = { sfx: c.createGain(), music: c.createGain() };
    Object.assign(this.parts, parts);
    this.tune();
    parts.music.connect(down);
    this.out.connect(comp).connect(parts.sfx).connect(down).connect(soft).connect(c.destination);
    this.master = soft;
    // BGMは圧縮のあとに混ぜる。効果音を押し下げず、銃声のたびに拍がうねることもない
    this.band = new Band(c, parts.music, this.bank_.hits);
    // 隠れたタブではコマが進まないので、ここで止める。戻ると次のコマから流れる
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.band!.stop(cfg.fade.cut);
    });
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.bank_.onEcho = () => this.setEcho();
    this.setEcho();
  }

  /** 設定の大きさを、鳴っている音にすぐ掛ける */
  tune() {
    for (const p of ['sfx', 'music'] as const) this.parts[p]?.gain.setTargetAtTime(this.dial(p), this.ctx!.currentTime, 0.03);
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

  /** 奪った砲ほど重く鳴る */
  gun(item: string) {
    if (/wand|conduit/i.test(item)) this.play('orb', { gain: item === 'wand' || item === 'jamWand' ? 0.4 : 0.7, rate: item === 'wand' || item === 'jamWand' ? 1.15 : 0.8 });
    else if (item === 'waterCutter') this.play('waterGun', { gain: 0.5 });
    else if (item === 'smg') this.play('smg', { gain: 0.5 });
    else if (item === 'hornetGun') this.play('smg', { gain: 0.34, rate: 1.35 });
    else if (item === 'howitzerArm') this.play('howitzer', { gain: 0.85, rate: 1.18 });
    else if (item === 'colossusArm') this.play('howitzer', { gain: 1.15, rate: 0.86 });
    else if (item === 'mortarArm') this.play('mortarShot', { gain: 0.9 });
    else if (item === 'scatterArm') this.play('wardenShot', { gain: 0.8, rate: 1.08 });
    else if (item === 'longRifle') this.play('sniperShot', { gain: 0.85, rate: 1 });
    else if (item === 'boomRifle') this.play('sniperShot', { gain: 0.9, rate: 0.94 });
    else if (item === 'cannon') this.play('cannon', { gain: 0.85 });
    else if (item === 'rayArm') this.play('zap', { gain: 0.9, rate: 0.62 });
    else this.play('rifle', { gain: 0.55 });
  }
  hit(at: Vec3) { this.play('hit', { gain: 0.6, at }); }
  /** 案内が1つ進んだ */
  guide(last: boolean) { this.play(last ? 'jackpot' : 'glint', { gain: last ? 0.8 : 0.7, rate: last ? 1 : 1.15 }); }
  hammer() { this.play('hammer', { gain: 0.9, steady: true }); }
  /** 強化の結果 */
  forge(how: 'up' | 'stay' | 'down') { this.play(({ up: 'forgeUp', stay: 'forgeStay', down: 'forgeDown' } as const)[how], { gain: 1, steady: true }); }
  /** いまの装備より良い物が落ちた */
  better() { this.play('better', { gain: 1, steady: true }); }
  /** 狙っていた装備が落ちた */
  wanted() {
    this.play('jackpot', { gain: 1.1 });
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => this.tone(0.26, 0.6, f, f, 'triangle'), 120 + i * 95));
  }
  /** k は威力。合図は小さなクリティカルでも必ず鳴らし、重い一発だけ、奥が裂ける音を足す */
  crit(at: Vec3, k: number) {
    const now = performance.now();
    if (now - this.critAt > 70) {
      this.critAt = now;
      this.play('critSnap', { gain: 0.5 + 0.35 * k, rate: 1.12 - 0.22 * k, at });
    }
    if (k > 0.3) this.play('crit', { gain: 0.2 + 0.6 * k, rate: 1.3 - 0.35 * k, at });
  }
  private critAt = 0;
  heavyHit(at?: Vec3) { this.play('heavyHit', { gain: 0.9, at }); }
  shed(at?: Vec3) { this.play('tear', { gain: 0.75, at }); }
  breakOff(at?: Vec3) { this.play('breakOff', { gain: 1, at }); }
  explode(at?: Vec3, big = true) { this.play(big ? 'explode' : 'pop', { gain: big ? 1.2 : 0.95, at, late: true }); }
  thud(heavy: boolean, at?: Vec3) { this.play('thud', { gain: heavy ? 0.7 : 0.25, rate: heavy ? 0.85 : 1.12, at }); }
  /** スキルを使った。どれも機体の芯が唸る音を下に敷き、その上に技ごとの音を重ねる */
  art(id: ArtId, at: Vec3) {
    const rate: Partial<Record<ArtId, number>> = { press: 0.8, drop: 0.78, pull: 0.86, lift: 0.92, bolt: 1.12, chain: 1.12, rush: 1.15, feather: 1.18 };
    this.play('engage', { gain: 0.75, rate: rate[id] ?? 1 });
    if (id === 'pull' || id === 'lift' || id === 'press') this.play(id, { gain: 1, at });
    else if (id === 'rush' || id === 'blaze') this.play('dash', { gain: 0.8, rate: 1.05 });
    else if (id === 'drop') this.play('ignite', { gain: 0.9, rate: 0.75 });
    else if (id === 'shards') this.play('lift', { gain: 0.55, rate: 1.25 });
    else if (id === 'storm') this.play('zap', { gain: 0.9, rate: 0.6 });
    else if (id === 'blink') this.play('liftOff', { gain: 0.8, rate: 1.3 });
    else if (id === 'bind') this.play('zap', { gain: 1.1, rate: 0.72, at });
    else if (id === 'chain' || id === 'surge') this.play('zap', { gain: 0.6 });
    else if (id === 'fireEnchant') this.play('flame', { gain: 0.6, rate: 1.2 });
    else if (id === 'iceEnchant') { this.play('frost', { gain: 0.45, rate: 1.1 }); this.play('iceCrack', { gain: 0.6 }); }
    else if (id === 'ward' || id === 'brace' || id === 'dome') this.play('brace', { gain: 0.95, rate: id === 'dome' ? 0.86 : id === 'ward' ? 1.12 : 1 });
    else if (id === 'onrush') { this.play('dash', { gain: 0.85, rate: 0.85 }); this.play('brace', { gain: 0.6, rate: 1.1 }); }
    else if (id === 'volley' || id === 'scan' || id === 'strip' || id === 'snare') this.play('tinker', { gain: 0.9, rate: { volley: 1.12, scan: 1.25, strip: 0.95, snare: 0.82 }[id] });
    else if (id === 'chainRush') this.play('kanadeDart', { gain: 1, rate: 0.95 + Math.random() * 0.12 });
    else if (id === 'rondo') this.play('kanadeWheel', { gain: 1 });
    else if (id === 'salvo') this.play('kanadeVolley', { gain: 0.9 });
    else if (id === 'feather') this.play('liftOn', { gain: 0.8, rate: 1.15 });
  }
  /** スキルや付与が当たった。量が多いほど大きく、低く鳴る */
  artHit(attr: string, amount: number, at: Vec3) {
    const id = ({ gravity: 'crushHit', thunder: 'jolt', fire: 'scorch', ice: 'iceHit' } as Record<string, SoundId>)[attr];
    if (!id) return;
    const k = Math.min(1, amount / 500);
    // 吹雪のスキルでは、風が吹きつけてから氷が砕ける
    const gust = id === 'iceHit' && !!this.ctx && this.ctx.currentTime - (this.last.frost ?? -9) < 0.05;
    this.play(id, { gain: 0.3 + 0.75 * k, rate: 1.16 - 0.24 * k, at, wait: gust ? 0.3 : 0 });
  }
  /** 溜めた力を返した */
  release(at: Vec3, k: number) { this.play('release', { gain: 0.7 + 0.45 * k, rate: 1.14 - 0.2 * k, at }); }
  fissure(at: Vec3) { this.play('press', { gain: 0.75, rate: 1.15, at }); this.play('collapse', { gain: 0.35, rate: 1.5, at }); }
  /** 稲妻 */
  arc(how: 'sky' | 'hop' | 'surge' | 'storm', at: Vec3) {
    // 轟雷は1回ごとにまとめて鳴らす
    if (how === 'storm') return;
    if (how === 'sky') this.play('bolt', { gain: 1.15, at });
    else this.play('zap', { gain: how === 'surge' ? 1 : 0.8, rate: how === 'surge' ? 0.8 : 1.1 + Math.random() * 0.2, at });
  }
  /** 迅雷で抜けた。遠くの雷のような低い音を薄く重ねる */
  blink() { this.play('zap', { gain: 1, rate: 1.25 }); this.play('dash', { gain: 1, rate: 1.3 }); this.play('bolt', { gain: 0.4, rate: 1.4 }); }
  storm(at: Vec3, last: boolean) {
    this.play('bolt', { gain: last ? 1.3 : 0.85, rate: last ? 0.84 : 1.12 + Math.random() * 0.12, at });
    if (last) this.play('blast', { gain: 0.7, rate: 0.75, at });
  }
  temper(attr: 'fire' | 'ice', how: 'burst' | 'tick' | 'sweep', at: Vec3) {
    if (attr === 'fire') this.play('flame', { gain: how === 'tick' ? 0.3 : 1, rate: how === 'burst' ? 0.9 : 1.15, at });
    else if (how === 'tick') this.play('iceCrack', { gain: 0.5, at });
    else this.play('frost', { gain: 1.15, at });
  }
  shock(at: Vec3) { this.play('shatter', { gain: 0.95, at }); }
  misfire(at: Vec3) { this.play('pop', { gain: 1.1, rate: 1.15, at }); }
  /** 盾で受けた */
  guard(beam: boolean, damage: number) {
    const gain = Math.min(1, 0.45 + damage / 500);
    if (beam) this.play('zap', { gain: gain * 0.8, rate: 0.75 });
    else this.play('parry', { gain, rate: 1.2 });
  }
  reflect() { this.play('crushHit', { gain: 0.4, rate: 1.35 }); }
  levelUp() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(0.24, 0.5, f, f, 'triangle'), i * 90)); }
  /** 浮揚器が落ちる、うなりが下がる音 */
  liftOff() { this.play('liftOff', { gain: 0.9 }); }
  liftOn() { this.play('liftOn', { gain: 0.6 }); }
  heavyStep(hard: boolean) { this.play(hard ? 'stepHard' : 'step', { gain: 1.45, rate: 0.72 }); }
  slam(at?: Vec3) { this.play('slam', { gain: 1.1, at }); }
  scrape() { this.play('tear', { gain: 0.16, rate: 1.1 }); }
  /** 機体を降りて、自分の足で歩く */
  /** span は橋の上。下が空いているぶん、低く詰まる */
  walk(hard: boolean, span = false) { this.play(hard ? 'shoeHard' : 'shoe', { gain: 0.19, rate: (span ? 0.8 : 0.94) + Math.random() * 0.12 }); }
  step(hard = false, span = false) { this.play(hard ? 'stepHard' : 'step', { gain: 0.74, rate: (span ? 0.78 : 0.9) + Math.random() * 0.1 }); }
  dash() { this.play('dash', { gain: 0.85 }); }
  ignite() { this.play('ignite', { gain: 0.5 }); }
  /** 溜めた分が弾ける */
  burst(at: Vec3, k: number) { this.play('burst', { gain: 0.6 + 0.7 * k, rate: 1.15 - 0.25 * k, at }); }
  /** 近接武器を振り抜く */
  swing(heavy: boolean, hit: boolean, ground: boolean) {
    this.play('swing', { gain: heavy ? 1 : 0.7, rate: heavy ? 0.72 : 1.1 });
    if (hit) this.play(heavy ? 'chopHit' : 'clash', { gain: heavy ? 1.15 : 0.95 });
    else if (heavy && ground) this.play('thud', { gain: 0.9, rate: 0.8 });
  }
  /** 大剣。加速器に火が入り、振り抜いて、当たる。重さに負けたときは、関節がきしむ */
  greatWind() { this.play('greatBurn', { gain: 0.85 }); }
  greatSwing(hit: boolean, last: boolean) {
    this.play('swing', { gain: 1.2, rate: 0.6 });
    if (hit) { this.play('chopHit', { gain: 1.2, rate: 0.84 }); this.play('slam', { gain: last ? 0.7 : 0.4, rate: 1.1 }); }
    else if (last) this.play('slam', { gain: 0.8, rate: 1.05 });
  }
  strain(start: boolean) { this.play('strain', { gain: start ? 0.6 : 0.9, rate: start ? 1.1 : 0.9 }); if (!start) this.play('thud', { gain: 1, rate: 0.7 }); }
  /** 斬って倒し、機体が2つに分かれた */
  cleave(at: Vec3, big: boolean) { this.play('cleave', { gain: big ? 1.25 : 0.85, rate: big ? 0.94 : 1.06, at }); }
  /** 槌や盾で叩いて当たった、潰して倒した */
  bash(shield: boolean) { this.play('swing', { gain: 1, rate: 0.66 }); this.play(shield ? 'wardenShove' : 'kilnHammer', { gain: 1.1, rate: shield ? 1 : 1.12 }); }
  crush(at: Vec3, big: boolean, flat: boolean) {
    this.play('kilnHammer', { gain: big ? 1.3 : 0.95, rate: big ? 0.92 : 1.15, at });
    this.play('breakOff', { gain: big ? 0.9 : 0.6, rate: flat ? 0.7 : 0.85, at });
  }
  slash(at: Vec3) {
    this.play('slash', { gain: 0.7, at });
    this.play('clash', { gain: 0.6, rate: 0.92, at });
  }
  land(p: number) { this.play('step', { gain: 0.6 + p * 0.6, rate: 0.8 }); if (p > 0.45) this.play('slam', { gain: p * 0.45, rate: 1.3 }); }
  tick() { this.play('pick', { gain: 0.35, rate: 1.3 }); }
  alert() { this.tone(0.2, 0.28, 330, 660, 'square'); }
  hurt(damage: number) { this.play('hurt', { gain: Math.min(1.15, 0.45 + damage / 220), rate: damage > 200 ? 0.85 : 1.05 }); }
  /** 敵の砲撃。scale が大きいほど重い砲 */
  incoming(at: Vec3, size: string) { this.play(size === 'large' ? 'howitzer' : size === 'medium' ? 'cannon' : 'rifle', { gain: 1, rate: size === 'large' || size === 'medium' ? 1 : 0.78, at }); }
  charge(at?: Vec3) { this.play('charge', { gain: 1.1, at }); }
  stomp(k: number, at: Vec3) { this.play('step', { gain: 1.4 * k, rate: 0.55, at }); }
  pick(kind: 'mat' | 'part' | 'chip' | 'supply') {
    if (kind === 'mat' || kind === 'supply') this.play('pick', { gain: 0.45 });
    else if (kind === 'part') this.play('pickPart', { gain: 0.75 });
    else this.play('jackpot', { gain: 0.5, rate: 1.12 });
  }
  /** 地面に落ちた瞬間。めったに出ない物ほど派手に鳴る */
  drop(kind: 'part' | 'chip', at: Vec3) {
    if (kind === 'chip') this.play('jackpot', { gain: 1 });
    else this.play('glint', { gain: 0.6, at });
  }
  travel() { this.play('liftOn', { gain: 0.5 }); }
  deny() { this.tone(0.2, 0.18, 220, 150, 'square'); }
  /** 消耗品を使った */
  supply(heal: boolean) {
    this.play(heal ? 'latch' : 'liftOn', { gain: 0.7 });
  }
  bank() { this.play('latch', { gain: 0.6 }); }
  /** 建物が崩れる。大きいほど低く長い */
  /** 箱に当たった、箱が壊れた */
  crateHit(at: Vec3) { this.play('crushHit', { gain: 0.35, rate: 1.7, at }); }
  crateBreak(at: Vec3) { this.play('shatter', { gain: 0.7, rate: 0.7, at }); this.play('collapse', { gain: 0.35, rate: 1.8, at }); }
  collapse(at: Vec3, size: number) { this.play('collapse', { gain: 0.8 + 0.4 * size, rate: 1.2 - 0.3 * size, at, late: true }); }
  blast(at: Vec3) { this.play('blast', { gain: 1, at, late: true }); }
  jam(on: boolean) { this.hiss(0.3, 0.5, on ? 6000 : 900, on ? 700 : 5000, 'bandpass', 2); }
  missile(at?: Vec3) { this.play('missile', { gain: 0.7, at }); }
  drone() { this.play('drone', { gain: 0.8 }); }
}

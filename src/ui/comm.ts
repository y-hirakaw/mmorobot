import './comm.css';
import data from '../data/comms.json';
import type { OnAir, VoiceId } from '../core/comms';
import { COMM_H as H, COMM_W as W, type CommFaces } from '../view/commFace';

/** 絵を切り替える間隔（ミリ秒）。届きの悪い通信らしく、ゲームのコマより粗くする */
const TICK = 84;
/** 像が結ぶまでと、乱れて消えるまで（ミリ秒） */
const OPEN = 420;
const CLOSE = 260;
/** ふだんから少しだけ混ざる乱れの強さ */
const IDLE = 0.1;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** 暗い砂嵐の1粒の明るさ。明るい粒はほとんど混ぜない */
const grit = () => Math.random() ** 2.4 * 70 + 8;

/**
 * 通信の窓。機体に乗っている人が話す間だけ開く。像の届かない相手（murk）は、暗い砂嵐だけになる。
 * 置き場所と大きさは comm.css。触っても、下の操作へ通す。明るさは全体では変えず、強い明滅を作らない
 */
export class CommWindow {
  readonly root = document.createElement('div');
  /** 像の乱れ（0〜1）。機体を外されていく時など、場面の側から渡す */
  rough = 0;
  /** 機体の傷による乱れ（0〜1）。ふだんは hud.ts が入れる */
  worn = 0;
  /** 乱れて消え終わった */
  onClosed = () => {};
  private readonly cv = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  private readonly img: ImageData;
  private timer = 0;
  private air: OnAir | null = null;
  private tuned: VoiceId | null = null;
  /** 口を動かし続ける時刻、開いた時刻、閉じ始めた時刻 */
  private talking = 0;
  private opened = 0;
  private closing = 0;
  private mouth = 0;
  /** 次にまばたきする時刻と、つぶったままの残りの枚数 */
  private blink = 0;
  private lids = 0;
  /** 一時の乱れの強さと、起きた時刻 */
  private shock = { k: 0, at: 0 };
  private n = 0;

  constructor(private readonly faces: CommFaces) {
    this.root.className = 'comm';
    this.root.hidden = true;
    this.root.setAttribute('aria-hidden', 'true');
    this.cv.width = W;
    this.cv.height = H;
    this.root.append(this.cv);
    this.g = this.cv.getContext('2d')!;
    this.img = this.g.createImageData(W, H);
  }

  /** これから話す人の絵を、先に描き始める */
  tune(voice: VoiceId | null) {
    if (voice === this.tuned) return;
    this.tuned = voice;
    if (voice) this.faces.ready(voice);
    this.run();
  }

  /** 窓を開いて、その表情にする。null なら、乱れて閉じる */
  show(air: OnAir | null) {
    const now = performance.now();
    if (!air) {
      if (this.air && !this.closing) this.closing = now;
      if (calm) this.shut();
      return;
    }
    // 続けて話す間は、開き直さない
    if (!this.air || this.closing || this.air.voice !== air.voice) this.opened = now;
    this.closing = 0;
    this.air = air;
    if (air.voice !== this.tuned) this.tune(air.voice);
    this.root.hidden = false;
    this.root.dataset.voice = air.voice;
    this.root.style.setProperty('--voice', data.voices[air.voice].color);
    this.fit();
    this.blink = now + rnd(900, 2600);
    this.draw();
    this.run();
  }

  /** ms の間、口を動かす。0 で止める */
  talk(ms: number) {
    this.talking = ms && performance.now() + ms;
  }

  /** 攻撃を受けた時などの、一時の乱れ（0〜1）。0.7秒ほどで収まる */
  jar(k: number) {
    this.shock = { k: Math.max(k, this.shaken()), at: performance.now() };
  }
  private shaken() {
    return this.shock.k * Math.max(0, 1 - (performance.now() - this.shock.at) / 700);
  }

  /** 粒の大きさを、画面の点のちょうど整数倍にする。大きさの目安は comm.css の --want */
  private fit() {
    const want = parseFloat(getComputedStyle(this.root).getPropertyValue('--want')) || 98;
    const dpr = devicePixelRatio || 1;
    this.root.style.setProperty('--dot', `${Math.max(1, Math.round((want * dpr) / W)) / dpr}px`);
  }

  private shut() {
    this.air = null;
    this.closing = 0;
    this.root.hidden = true;
    this.onClosed();
  }

  private run() {
    this.timer ||= window.setInterval(() => {
      const work = this.faces.work();
      if (this.closing && performance.now() - this.closing > CLOSE) this.shut();
      if (this.air) this.draw();
      else if (!work) {
        clearInterval(this.timer);
        this.timer = 0;
      }
    }, TICK);
  }

  /** 開く途中と閉じる途中の、砂嵐の勝つ強さ（0〜1） */
  private edge(now: number) {
    if (calm) return 0;
    const open = Math.max(0, 1 - (now - this.opened) / OPEN);
    return Math.max(open, this.closing ? Math.min(1, (now - this.closing) / CLOSE) : 0);
  }
  /** 像の乱れ（0〜1）。続く間も、4枚に1枚は落ち着かせて、表情を読ませる */
  private noise() {
    if (calm) return 0;
    const k = Math.min(1, IDLE + this.worn + this.rough * 0.9 + this.shaken() * 0.8);
    return this.n % 4 ? k : Math.min(k, 0.2);
  }

  private face(now: number, on: boolean) {
    const { air } = this;
    if (air!.voice === 'murk') return null;
    const was = this.mouth;
    // 続けて同じ形にしない。閉じた形は、息継ぎに少しだけ混ぜる
    this.mouth = !on ? 0 : was === 1 ? (Math.random() < 0.55 ? 2 : 0) : was === 2 ? (Math.random() < 0.7 ? 1 : 0) : 1;
    // 強がっている時は、黙っていても口元が震える
    if (!on && air!.face === 'brave' && !calm) this.mouth = this.n % 6 < 3 ? 0 : 2;
    if (calm) this.mouth = 0;
    if (!calm && now > this.blink) {
      this.lids = 2;
      this.blink = now + rnd(1600, 4200);
    }
    const shut = this.lids-- > 0;
    return this.faces.get(air!.voice, air!.face, this.mouth, shut);
  }

  private draw() {
    const { img: { data: d } } = this;
    const now = performance.now();
    const on = !calm && now < this.talking && !this.closing;
    this.n++;
    const face = this.face(now, on);
    const k = this.noise();
    const edge = this.edge(now);
    const wild = Math.max(k, edge);
    /** 横の帯。像をずらすか、gone なら砂に埋める。ふだんは、ときどき1本だけ小さくずれる */
    const bands = Array.from({ length: calm ? 0 : face ? (Math.random() < 0.12 ? 1 : 0) + Math.round(wild * wild * 6) : on ? 3 : 1 }, () => ({ y: rnd(-2, H), h: rnd(2, 4 + wild * 5), x: Math.round(rnd(-1, 1) * (3 + wild * 13)), gone: Math.random() < wild * 0.4 }));
    const bob = calm || !face ? 0 : Math.round(Math.sin(now / 1100) * 0.7);
    /** ゆっくり下りる薄い帯と、砂嵐を時々通る明るい筋 */
    const veil = (now / 42) % (H * 1.6);
    const streak = !calm && this.n % 9 < 3 ? Math.round(veil * 7) % H : -1;
    for (let y = 0; y < H; y++) {
      const band = bands.find((b) => y >= b.y && y < b.y + b.h);
      // 走査線は、1粒おきの行を少し沈めるだけ
      const line = (y % 2 ? 0.87 : 1) * (!calm && y > veil - 7 && y < veil ? 0.9 : 1);
      const row = rnd(0.75, 1.15);
      /** この行が砂に埋まる割合 */
      const lost = Math.min(1, edge ** 2 * 0.9 + edge * Math.random() * 0.4 + (band?.gone ? 0.85 : 0) + Math.max(0, k - 0.3) * 0.05);
      let hold = 0;
      let g = 0;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (hold-- <= 0) {
          hold = Math.random() * 2.2;
          g = grit() * row;
        }
        d[i + 3] = 255;
        if (!face) {
          const v = (y === streak ? g * 1.3 + 40 : band ? g * 1.5 + 6 : g) * (on ? 1.15 : 0.9) * line;
          [d[i], d[i + 1], d[i + 2]] = [v * 0.94, v, v * 0.98];
          continue;
        }
        const at = (Math.min(H - 1, Math.max(0, y + bob)) * W + ((x + (band?.x ?? 0) + W) % W)) * 3;
        const sand = Math.random() < lost;
        // 細かい粒。像の上に、明るさのむらとしてのせる
        const fleck = calm ? 0 : (Math.random() - 0.5) * (16 + k * 34);
        for (let c = 0; c < 3; c++) d[i + c] = (sand ? g * 1.25 : face[at + c] + fleck) * line;
      }
    }
    this.g.putImageData(this.img, 0, 0);
  }
}

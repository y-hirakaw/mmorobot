import type * as THREE from 'three';
import { Painter } from './painter';

/**
 * 画面の細かさを、端末の速さに合わせる（memo/phone.md）。
 * ドットの絵は短い辺を250マスに割るので、1マスに2画素あれば足りる。スマホは初めからその細かさで描く
 */
export type Wish = 'auto' | 'fine' | 'light';
interface Level { /** 画素の細かさ。1マス2画素に対する割合。0 なら端末のまま */ dots: number; /** 背景の縁をなめらかにする回数 */ samples: number; /** 影を何コマに1回描き直すか */ shadow: number }
const LEVELS: Level[] = [
  { dots: 0, samples: 4, shadow: 1 },
  { dots: 1, samples: 2, shadow: 2 },
  { dots: 1, samples: 0, shadow: 3 },
  { dots: 0.75, samples: 0, shadow: 4 },
];
const CELLS = 250;
/** これより遅い状態が続いたら1段軽くする。軽くしても GAIN 倍より速くならなければ、描く量のせいではないので戻す */
const SLOW = 48;
const GAIN = 1.08;
const SPAN = 1.6;
const KEY = 'mmorobot.quality';

export class Quality {
  wish: Wish = 'auto';
  /** 速さの数字を画面に出すか */
  meter = false;
  fps = 60;
  level: number;
  private readonly start: number;
  private t = 0;
  private n = 0;
  private settle = 3;
  /** 1段軽くする前の速さ。比べ終わるまで覚えておく */
  private before = 0;
  private held = 0;
  private readonly tag = document.createElement('div');

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly painter: Painter, app: HTMLElement, touch: boolean, private readonly fixed: boolean) {
    this.start = touch ? 1 : 0;
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      if (['auto', 'fine', 'light'].includes(s.wish)) this.wish = s.wish;
      this.meter = s.meter === true;
    } catch {
      // 読めなければ、おまかせのまま
    }
    this.level = this.first();
    this.tag.className = 'fps';
    this.tag.setAttribute('translate', 'no');
    this.tag.hidden = !this.meter;
    app.append(this.tag);
  }

  private first = () => (this.wish === 'fine' ? 0 : this.wish === 'light' ? LEVELS.length - 1 : this.start);

  set(c: { wish?: Wish; meter?: boolean }) {
    Object.assign(this, c);
    try {
      localStorage.setItem(KEY, JSON.stringify({ wish: this.wish, meter: this.meter }));
    } catch {
      // 保存できなくても、この回は効く
    }
    this.tag.hidden = !this.meter;
    if (c.wish) this.go(this.first());
  }

  /** 速さの数字を出す。設定には残さない */
  show() {
    this.meter = true;
    this.tag.hidden = false;
  }
  /** もうこれ以上軽くできないか。最後の段を比べている間は、まだ決めない */
  get spent() {
    return this.level === LEVELS.length - 1 && !this.before;
  }

  private go(level: number) {
    this.level = level;
    this.settle = 1;
    this.t = this.n = 0;
    this.fit();
  }

  /** 画面の大きさが変わったとき、段が変わったとき */
  fit() {
    const { dots, samples, shadow } = LEVELS[this.level];
    const full = Math.min(devicePixelRatio, 2);
    const ratio = dots ? Math.min(full, Math.max(0.75, (CELLS * 2 * dots) / Math.min(innerWidth, innerHeight))) : full;
    this.painter.smoothness(samples);
    this.painter.shadowEvery = shadow;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(innerWidth, innerHeight);
  }

  /** 1コマごとに、前のコマからの秒数を渡す */
  tick(dt: number) {
    // 別のタブへ行っていた間や、土地の読み込みは数えない
    if (dt > 0.25 || dt <= 0) return void (this.settle = Math.max(this.settle, 1));
    if (this.settle > 0) return void (this.settle -= dt);
    this.t += dt;
    this.n++;
    this.held -= dt;
    if (this.t < SPAN) return;
    this.fps = this.n / this.t;
    this.t = this.n = 0;
    if (this.meter) this.tag.textContent = `${Math.round(this.fps)} fps　${this.renderer.domElement.width}×${this.renderer.domElement.height}　軽さ${this.level}`;
    if (this.fixed || this.wish !== 'auto') return;
    if (this.before) {
      const gained = this.fps > this.before * GAIN;
      this.before = 0;
      if (!gained) {
        this.held = 40;
        return this.go(this.level - 1);
      }
    }
    if (this.fps < SLOW && this.held <= 0 && this.level < LEVELS.length - 1) {
      this.before = this.fps;
      this.go(this.level + 1);
    }
  }
}

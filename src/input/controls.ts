import cfg from '../data/player.json';
import { clamp } from '../core/math';
import { emptyInput, type Input } from '../core/input';

const LOOK = 0.0042;
/** 部位を切り替えるフリックの長さ（px） */
const FLICK = 34;
/** 隣の敵へ移る、速く長いはらい。長さ（px）と、かかる時間（ミリ秒） */
const SWEEP = { far: 96, time: 190 };
/** 触って選んだとみなす、指の動き（px）と時間（ミリ秒） */
const TAP = { move: 12, time: 260 };
/** ホイールで部位が1つ進む量と、次に進めるまでの時間（ミリ秒） */
const WHEEL = { step: 30, wait: 110 };
/** スティックをこれだけ下へ倒していると、後ろへ下がっているとみなす */
const BACK = 0.4;

/** なぞっている途中。x0、y0、t は触れ始めた所と時刻 */
interface Drag { x: number; y: number; x0: number; y0: number; t: number; done: boolean }
const grab = (e: PointerEvent): Drag => ({ x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, done: false });

/**
 * 移動しながらでも、画面のボタンを押せるようにする。
 * ブラウザは、2本目からの指で押したボタンには click を出さないので、指を離したときに代わりに出す
 */
function secondFinger(app: HTMLElement) {
  const downs = new Map<number, HTMLButtonElement>();
  let made: { b: HTMLElement; t: number } | null = null;
  const button = (e: Event) => (e.target as HTMLElement).closest?.('button') ?? null;
  app.addEventListener('pointerdown', (e) => {
    const b = button(e);
    if (b && !e.isPrimary && e.pointerType !== 'mouse') downs.set(e.pointerId, b);
  }, true);
  app.addEventListener('pointerup', (e) => {
    const b = downs.get(e.pointerId);
    downs.delete(e.pointerId);
    const r = b?.getBoundingClientRect();
    if (!b || !r || b.disabled || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    made = { b, t: e.timeStamp };
    b.click();
  }, true);
  app.addEventListener('pointercancel', (e) => void downs.delete(e.pointerId), true);
  // 2本目の指にも click を出すブラウザがあっても、二重に押したことにしない
  app.addEventListener('click', (e) => {
    if (e.isTrusted && made && button(e) === made.b && e.timeStamp - made.t < 500) e.stopImmediatePropagation();
  }, true);
}

/** キーボード、マウス、タッチを1つの Input にまとめる */
export class Controls {
  onView = () => {};
  onDrone = () => {};
  /** 画面に触れた所。slack は、外れていても拾う幅（px） */
  onTap = (_x: number, _y: number, _slack: number) => {};
  onMenu = (_page: 'bag' | 'gear' | 'arts' | 'atlas' | 'body' | 'pilots') => {};
  /** 開いている画面を閉じる */
  onEscape = () => {};
  /** Tab。メニューを開け閉めしたら true。それ以外の画面では、ふつうの Tab として働かせる */
  onTab = () => false;
  onAction = () => {};
  /** 街で、できることが並んでいるときに上下の矢印で選ぶ。選べたら true */
  onChoose = (_d: number): boolean => false;
  onStyle = () => {};
  onSettings = () => {};
  onHelp = () => {};
  /** メニューを開いている間は操作を受け取らない */
  paused = false;
  onFirstInput = () => {};
  /** ロック中は、なぞる操作を視点ではなく部位の切り替えに使う */
  locked = false;
  private readonly keys = new Set<string>();
  private readonly input = emptyInput();
  private stick: { id: number; x: number; y: number } | null = null;
  private look: ({ id: number } & Drag) | null = null;
  /** 触れ始めた所と時刻。指ごと */
  private readonly taps = new Map<number, { x: number; y: number; t: number }>();
  private rolled = { sum: 0, t: 0 };
  private stickX = 0;
  private stickY = 0;
  private readonly held = { boost: false, rise: false, fire: false };
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly root: HTMLElement;

  constructor(app: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'touch';
    this.root.innerHTML = `
      <div class="stick"><i></i></div>
      <button class="pad fire" data-k="fire">攻撃</button>
      <button class="pad boost" data-k="boost">ブースト</button>
      <button class="pad rise" data-k="rise">上昇</button>`;
    app.append(this.root);
    this.base = this.root.querySelector('.stick')!;
    this.knob = this.base.querySelector('i')!;
    this.bindTouch(app);
    this.bindKeys();
    addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => this.release());
  }

  release() {
    this.keys.clear();
    this.held.boost = this.held.rise = this.held.fire = false;
    this.stick = this.look = null;
    this.stickX = this.stickY = 0;
    this.base.classList.remove('on');
    this.root.querySelectorAll('.pad').forEach((b) => b.classList.remove('on'));
  }

  private bindTouch(app: HTMLElement) {
    app.addEventListener('contextmenu', (e) => e.preventDefault());
    app.addEventListener('pointerdown', (e) => {
      this.onFirstInput();
      document.body.classList.toggle('uses-touch', e.pointerType !== 'mouse');
      if ((e.target as HTMLElement).closest('button')) return;
      app.setPointerCapture(e.pointerId);
      if (e.pointerType !== 'mouse') this.taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 && !this.stick) {
        this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
        this.base.style.translate = `${e.clientX}px ${e.clientY}px`;
        this.knob.style.translate = '0 0';
        this.base.classList.add('on');
      } else if (!this.look) {
        if (e.pointerType === 'mouse' && e.button === 0) this.held.fire = true;
        this.look = { id: e.pointerId, ...grab(e) };
      }
    });
    app.addEventListener('pointermove', (e) => {
      if (this.stick?.id === e.pointerId) {
        const r = 56;
        let dx = e.clientX - this.stick.x;
        let dy = e.clientY - this.stick.y;
        const l = Math.hypot(dx, dy);
        if (l > r) {
          // 指が離れすぎたら土台ごとついていく
          this.stick.x += dx * (1 - r / l);
          this.stick.y += dy * (1 - r / l);
          this.base.style.translate = `${this.stick.x}px ${this.stick.y}px`;
          dx *= r / l;
          dy *= r / l;
        }
        this.knob.style.translate = `${dx}px ${dy}px`;
        this.stickX = dx / r;
        this.stickY = -dy / r;
      } else if (this.look?.id === e.pointerId) {
        this.swipe(this.look, e);
      }
    });
    const up = (e: PointerEvent) => {
      const from = this.taps.get(e.pointerId);
      this.taps.delete(e.pointerId);
      if (from && e.type === 'pointerup' && !this.paused && e.timeStamp - from.t < TAP.time && Math.hypot(e.clientX - from.x, e.clientY - from.y) < TAP.move) this.onTap(e.clientX, e.clientY, 34);
      if (this.stick?.id === e.pointerId) {
        this.stick = null;
        this.stickX = this.stickY = 0;
        this.base.classList.remove('on');
      }
      if (this.look?.id === e.pointerId) {
        this.look = null;
        if (e.pointerType === 'mouse') this.held.fire = false;
      }
    };
    app.addEventListener('pointerup', up);
    app.addEventListener('pointercancel', up);
    // 撃ちながらでも届くよう、pointerdown ではなく mousedown で受ける
    app.addEventListener('mousedown', (e) => {
      if (e.button === 2 && !this.paused && !(e.target as HTMLElement).closest('button')) this.onTap(e.clientX, e.clientY, 22);
    });
    app.addEventListener('wheel', (e) => {
      if (this.paused || !this.locked || e.ctrlKey) return;
      if (e.timeStamp - this.rolled.t < WHEEL.wait) return;
      this.rolled.sum += e.deltaMode ? e.deltaY * WHEEL.step : e.deltaY;
      if (Math.abs(this.rolled.sum) < WHEEL.step) return;
      this.input.partStep = Math.sign(this.rolled.sum);
      this.rolled = { sum: 0, t: e.timeStamp };
    }, { passive: true });

    for (const k of ['boost', 'rise', 'fire'] as const) this.hold(k);
    secondFinger(app);
  }

  private swipe(from: Drag, e: PointerEvent) {
    // 速く長くはらったら、隣の敵へ。指を離すまで、ほかの操作にはしない
    if (from.done) return;
    const wide = e.clientX - from.x0;
    if (this.locked && e.timeStamp - from.t < SWEEP.time && Math.abs(wide) > SWEEP.far && Math.abs(wide) > Math.abs(e.clientY - from.y0) * 1.6) {
      this.input.side = Math.sign(wide);
      this.input.partX = this.input.partY = 0;
      from.done = true;
      return;
    }
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (this.locked) {
      if (Math.hypot(dx, dy) < FLICK) return;
      this.input.partX = dx;
      this.input.partY = -dy;
    } else {
      this.input.lookX += dx * LOOK;
      this.input.lookY -= dy * LOOK;
    }
    from.x = e.clientX;
    from.y = e.clientY;
  }

  private hold(k: 'boost' | 'rise' | 'fire') {
    const b = this.root.querySelector<HTMLElement>(`[data-k=${k}]`)!;
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      this.held[k] = true;
      if (k === 'boost') this.input.dash = true;
      from = grab(e);
    });
    // 攻撃ボタンを押したまま指を滑らせても、部位や視点を変えられる
    let from: Drag = { x: 0, y: 0, x0: 0, y0: 0, t: 0, done: false };
    b.addEventListener('pointermove', (e) => {
      if (k === 'fire' && this.held.fire) this.swipe(from, e);
    });
    const off = () => {
      b.classList.remove('on');
      this.held[k] = false;
    };
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
  }

  private bindKeys() {
    addEventListener('keydown', (e) => {
      // 名前を打っている間は、文字を操作として受け取らない
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
      if (e.code === 'KeyO') return this.onSettings();
      if (e.code === 'KeyH') return this.onHelp();
      if (this.paused && e.code === 'Escape') return this.onEscape();
      // Shift+Tab は、画面の中のボタンを順に選ぶために残す
      if (e.code === 'Tab' && !e.shiftKey && (e.repeat || this.onTab())) return e.preventDefault();
      const page = ({ KeyI: 'bag', KeyG: 'gear', KeyK: 'arts', KeyM: 'atlas' } as const)[e.code as 'KeyI'];
      if (page) return e.repeat ? undefined : this.onMenu(page);
      if (this.paused) return;
      this.onFirstInput();
      document.body.classList.remove('uses-touch');
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.input.dash = true;
      if (e.code === 'KeyV') this.onView();
      if (e.code === 'KeyC') this.onDrone();
      if (e.code === 'KeyB') this.onStyle();
      if (e.code === 'KeyR') this.onAction();
      if (e.code === 'KeyF') this.pressLock();
      if (e.code === 'KeyX') this.input.about = true;
      if (e.code === 'KeyQ') this.input.side = 1;
      if (e.code === 'KeyE') this.input.partStep = 1;
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (n >= 0) this.input.art = n;
      const m = ['Digit5', 'Digit6'].indexOf(e.code);
      if (m >= 0) this.input.supply = m;
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        if (this.onChoose(e.code === 'ArrowUp' ? -1 : 1)) return;
      }
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
      if (dir && this.locked) [this.input.partX, this.input.partY] = dir;
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  /** ロックの入切。後ろへ下がりながら押すと、代わりに後ろへ振り向いて、そこの敵を狙う */
  pressLock() {
    if (this.stickY < -BACK || (this.keys.has('KeyS') && !this.keys.has('KeyW'))) this.input.about = true;
    else this.input.lock = true;
  }

  pressSupply(i: number) {
    if (!this.paused) this.input.supply = i;
  }

  /** 敵を直接選ぶ */
  pick(to: NonNullable<Input['pick']>) {
    if (!this.paused) this.input.pick = to;
  }

  /** 画面のボタンからスキルを使う */
  pressArt(i: number) {
    if (!this.paused) this.input.art = i;
  }

  /** たまった操作を取り出す。毎フレーム1回だけ呼ぶ */
  read(dt: number): Input {
    const on = (...c: string[]) => (c.some((k) => this.keys.has(k)) ? 1 : 0);
    const i = this.input;
    i.moveX = clamp(this.stickX + on('KeyD') - on('KeyA'), -1, 1);
    i.moveY = clamp(this.stickY + on('KeyW') - on('KeyS'), -1, 1);
    i.lookX += (on('ArrowRight') - on('ArrowLeft')) * cfg.keyTurnRate * dt;
    i.lookY += (on('ArrowUp') - on('ArrowDown')) * cfg.keyTurnRate * 0.6 * dt;
    i.boost = this.held.boost || on('ShiftLeft', 'ShiftRight') === 1;
    i.fire = this.held.fire || on('KeyJ', 'Enter') === 1;
    i.rise = this.held.rise || on('Space') === 1;
    const out = { ...i };
    i.lookX = i.lookY = 0;
    i.partX = i.partY = i.partStep = i.side = 0;
    i.pick = null;
    i.dash = i.lock = i.about = false;
    i.art = i.supply = -1;
    return out;
  }
}

import cfg from '../data/player.json';
import { clamp } from '../core/math';
import { emptyInput, type Input } from '../core/input';

const LOOK = 0.0042;
/** 部位を切り替えるフリックの長さ（px） */
const FLICK = 34;
/** スティックをこれだけ下へ倒していると、後ろへ下がっているとみなす */
const BACK = 0.4;

/** キーボード、マウス、タッチを1つの Input にまとめる */
export class Controls {
  onView = () => {};
  onDrone = () => {};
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
  private look: { id: number; x: number; y: number } | null = null;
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
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 && !this.stick) {
        this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
        this.base.style.translate = `${e.clientX}px ${e.clientY}px`;
        this.knob.style.translate = '0 0';
        this.base.classList.add('on');
      } else if (!this.look) {
        if (e.pointerType === 'mouse' && e.button === 0) this.held.fire = true;
        this.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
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

    for (const k of ['boost', 'rise', 'fire'] as const) this.hold(k);
  }

  private swipe(from: { x: number; y: number }, e: PointerEvent) {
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
      from = { x: e.clientX, y: e.clientY };
    });
    // 攻撃ボタンを押したまま指を滑らせても、部位や視点を変えられる
    let from = { x: 0, y: 0 };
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
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (n >= 0) this.input.art = n;
      const m = ['Digit5', 'Digit6'].indexOf(e.code);
      if (m >= 0) this.input.supply = m;
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        if (this.onChoose(e.code === 'ArrowUp' ? -1 : 1)) return;
      }
      const dir = { KeyQ: [-1, 0], KeyE: [1, 0], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
      if (dir && (this.locked || e.code === 'KeyQ' || e.code === 'KeyE')) [this.input.partX, this.input.partY] = dir;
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
    i.partX = i.partY = 0;
    i.dash = i.lock = i.about = false;
    i.art = i.supply = -1;
    return out;
  }
}

import cfg from '../data/player.json';
import { clamp } from '../core/math';
import { emptyInput, type Input } from '../core/input';

const LOOK = 0.0042;

/** キーボード、マウス、タッチを1つの Input にまとめる */
export class Controls {
  onView = () => {};
  onFirstInput = () => {};
  private readonly keys = new Set<string>();
  private readonly input = emptyInput();
  private stick: { id: number; x: number; y: number } | null = null;
  private look: { id: number; x: number; y: number } | null = null;
  private stickX = 0;
  private stickY = 0;
  private readonly held = { boost: false, rise: false };
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly root: HTMLElement;

  constructor(app: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'touch';
    this.root.innerHTML = `
      <div class="stick"><i></i></div>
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

  private release() {
    this.keys.clear();
    this.held.boost = this.held.rise = false;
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
        this.input.lookX += (e.clientX - this.look.x) * LOOK;
        this.input.lookY -= (e.clientY - this.look.y) * LOOK;
        this.look.x = e.clientX;
        this.look.y = e.clientY;
      }
    });
    const up = (e: PointerEvent) => {
      if (this.stick?.id === e.pointerId) {
        this.stick = null;
        this.stickX = this.stickY = 0;
        this.base.classList.remove('on');
      }
      if (this.look?.id === e.pointerId) this.look = null;
    };
    app.addEventListener('pointerup', up);
    app.addEventListener('pointercancel', up);

    for (const k of ['boost', 'rise'] as const) this.hold(k);
  }

  private hold(k: 'boost' | 'rise') {
    const b = this.root.querySelector<HTMLElement>(`[data-k=${k}]`)!;
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      this.held[k] = true;
      if (k === 'boost') this.input.dash = true;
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      this.onFirstInput();
      document.body.classList.remove('uses-touch');
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.input.dash = true;
      if (e.code === 'KeyV') this.onView();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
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
    i.rise = this.held.rise || on('Space') === 1;
    const out = { ...i };
    i.lookX = i.lookY = 0;
    i.dash = false;
    return out;
  }
}

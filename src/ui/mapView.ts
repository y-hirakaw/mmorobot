/** 大きくできる倍率の上限と、ボタン1回ぶん */
const MOST = 4;
const NOTCH = 1.45;
/** これより動いたら、押したのではなく、なぞったと見る（px） */
const SLIP = 6;

interface View { z: number; /** 枠の真ん中に来る、地図の中の場所（0〜1） */ x: number; y: number }
export interface Fit { /** 地図の横÷縦 */ ratio: number; /** 印の集まる範囲（0〜1） */ box: [number, number, number, number]; /** 範囲の外側に残す余白（px）。印と名前の分 */ pad: [number, number] }

/**
 * 地図をなぞって動かし、つまむ、回す、ボタンで大きさを変える。印と名前の大きさは変えない。
 * 画面を描き直しても位置を保つ。地図を替えたら（名前が変わったら）全体が見える大きさに戻す
 */
export class MapView {
  private readonly seen = new Map<string, View>();
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private now: { id: string; frame: HTMLElement; sheet: HTMLElement; fit: Fit } | null = null;

  constructor(host: HTMLElement) {
    const inside = (e: Event) => !!this.now && this.now.frame.contains(e.target as Node);
    host.addEventListener('pointerdown', (e) => {
      if (!inside(e) || (e.target as HTMLElement).closest('[data-zoom]')) return;
      if (!this.fingers.size) this.moved = 0;
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const gone = (e: PointerEvent) => void this.fingers.delete(e.pointerId);
    addEventListener('pointerup', gone);
    addEventListener('pointercancel', gone);
    addEventListener('pointermove', (e) => {
      const was = this.fingers.get(e.pointerId);
      if (!was || !this.now) return;
      const others = [...this.fingers].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
      const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
      this.moved += Math.hypot(dx, dy);
      if (others.length) {
        const [o] = others;
        const far = (p: { x: number; y: number }) => Math.max(20, Math.hypot(p.x - o.x, p.y - o.y));
        this.zoom(far({ x: e.clientX, y: e.clientY }) / far(was), (e.clientX + o.x) / 2, (e.clientY + o.y) / 2);
      }
      if (this.moved > SLIP || others.length) this.slide(dx / (others.length + 1), dy / (others.length + 1));
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    host.addEventListener('wheel', (e) => {
      if (!inside(e)) return;
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
    }, { passive: false });
    // なぞった後に指を離した所の印を、押したことにしない
    host.addEventListener('click', (e) => {
      if (!inside(e)) return;
      const step = (e.target as HTMLElement).closest<HTMLElement>('[data-zoom]')?.dataset.zoom;
      if (step) this.zoom(NOTCH ** Number(step));
      if (step || this.moved > SLIP) e.stopPropagation();
      this.moved = 0;
    }, true);
    addEventListener('resize', () => this.place());
  }

  /** 描き直したあとに呼ぶ。地図が無ければ何もしない */
  attach(id: string, frame: HTMLElement | null, fit: Fit) {
    if (this.now?.id !== id) this.fingers.clear();
    const sheet = frame?.querySelector<HTMLElement>('.sheet-map');
    this.now = frame && sheet ? { id, frame, sheet, fit } : null;
    this.place();
  }

  /** 倍率1の幅。印と名前が枠に収まり、広い画面では枠を覆う */
  private base() {
    const { frame, fit: { ratio, box: [l, t, r, b], pad } } = this.now!;
    const [w, h] = [frame.clientWidth, frame.clientHeight];
    return Math.min((w - pad[0]) / (r - l), ((h - pad[1]) / (b - t)) * ratio, Math.max(w, h * ratio));
  }
  private view(): View {
    const { id, fit: { box: [l, t, r, b] } } = this.now!;
    if (!this.seen.has(id)) this.seen.set(id, { z: 1, x: (l + r) / 2, y: (t + b) / 2 });
    return this.seen.get(id)!;
  }
  private slide(dx: number, dy: number) {
    const v = this.view();
    const w = this.base() * v.z;
    v.x -= dx / w;
    v.y -= dy / (w / this.now!.fit.ratio);
    this.place();
  }
  /** at は、動かさずに残す画面の場所。省くと枠の真ん中 */
  private zoom(by: number, atX?: number, atY?: number) {
    const { frame, fit } = this.now!;
    const v = this.view();
    const z = Math.min(MOST, Math.max(1, v.z * by));
    const r = frame.getBoundingClientRect();
    const [ox, oy] = [(atX ?? r.left + r.width / 2) - r.left - r.width / 2, (atY ?? r.top + r.height / 2) - r.top - r.height / 2];
    const [a, b] = [this.base() * v.z, this.base() * z];
    v.x += ox / a - ox / b;
    v.y += (oy / a - oy / b) * fit.ratio;
    v.z = z;
    this.place();
  }
  private place() {
    if (!this.now?.frame.isConnected) return;
    const { frame, sheet, fit: { ratio, box: [l, t, r, b] } } = this.now;
    const v = this.view();
    const w = this.base() * v.z;
    const h = w / ratio;
    // 印の範囲の端が、枠の真ん中へ来る所まで動かせる。下の端の名前も、上へ引き上げて読める
    v.x = Math.min(r, Math.max(l, v.x));
    v.y = Math.min(b, Math.max(t, v.y));
    sheet.style.setProperty('--z', String(v.z));
    Object.assign(sheet.style, { width: `${w}px`, height: `${h}px`, left: `${frame.clientWidth / 2 - v.x * w}px`, top: `${frame.clientHeight / 2 - v.y * h}px` });
  }
}

export const ZOOMERS = '<div class="zoomers"><button data-zoom="1" aria-label="地図を大きくする">＋</button><button data-zoom="-1" aria-label="地図を小さくする">−</button></div>';

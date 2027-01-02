import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import { DamageText, type Hit, SIZE } from './damageText';
import { Beat, type Box, count, dodge, leading, SAME, type Total } from './tally';

/** 敵の頭の上と、狙っている敵か */
export type Where = (enemy: number) => { top: Vec3; main: boolean } | null;

/** 合計を、最後の1発のあと残しておく長さと、薄れて消えるまで（秒） */
const HOLD = 0.8;
const FADE = 0.25;
/** 次の1発がこれだけ来なければ、出そろったとみて大きく弾ませる（秒） */
const LAST = 0.18;
/** 総奏の最後の1発から、ほかの数字をまた出し始めるまで（秒） */
const QUIET = 0.5;
/** 合計が頭から離れてよい長さ（px）。ボスの体力の帯などは、近い側へよける */
const FAR = 48;
/** よける物。ここに数字を重ねない */
const AVOID = '.call.show, .doll.on, .tag, .drone, .menu button, .art-bar button, .tempo, .supply-bar button, .touch button, .status, .boss.on, .fps, .cargo';
/** クリティカルでない1発を同時に出す数。狙っている敵と、ほかの敵 */
const MOST = [2, 1];

interface Entry { hit: Beat<Hit>; crit: Beat<Hit>; echo: Beat<Hit> }
/** 頭の上の合計の札 */
interface Crown { node: HTMLElement; use: number; n: number; done: boolean; /** よけてずらした量 */ off: number }

/**
 * ダメージの数字。1発ごと（DamageText）は敵の体の上に出す。
 * 何発も当たる技を使った時だけ、その1回の合計を、当てた敵の頭の上に黄色く1つ積み上げる。ふだんの攻撃では合計を出さない
 */
export class SumText extends DamageText {
  private readonly foes = new Map<number, Entry>();
  private readonly crowns = new Map<number, Crown>();
  private totals: Total[] = [];
  private readonly box = document.createElement('div');
  private readonly p = new THREE.Vector3();
  private aim: HTMLElement | null = null;
  private rects: Box[] = [];
  private measured = -1e9;
  /** 総奏。use は技の番号で、最初の1発が来るまでは -1。left は、ほかの数字を出さない残り秒数 */
  private finale: { use: number; enemy: number; left: number; alone: boolean; /** 狙った敵と、いま合計を出している敵に最後に当たってからの残り */ want: number; fresh: number } | null = null;

  constructor(app: HTMLElement, private readonly where: Where) {
    super(app);
    this.box.className = 'hud sums';
    this.box.setAttribute('aria-hidden', 'true');
    app.append(this.box);
  }

  override clear() {
    super.clear();
    this.foes.clear();
    this.totals = [];
    for (const c of this.crowns.values()) c.node.remove();
    this.crowns.clear();
    this.finale = null;
  }

  /** 総奏。このあとは、狙った敵の合計1つと、いちばん新しいクリティカル1つだけにする。alone を false にすると、その技の数字だけを絞り、間に使ったほかの攻撃の数字は残す */
  grand(enemy: number, alone = true) {
    this.finale = { use: -1, enemy, want: enemy, fresh: 0, left: QUIET, alone };
    if (!alone) return;
    this.wipe();
    this.foes.clear();
    this.totals = [];
  }

  add(e: Hit) {
    if (e.amount < 0.5) return;
    if (e.use !== undefined) {
      count(this.totals, e.use, e.enemy, e.amount);
      const f = this.finale;
      if (f?.use === -1) f.use = e.use;
      if (f?.use === e.use) {
        f.left = QUIET;
        // 周りを回る技は、狙った敵に届かないことがある。その間は、いま当たっている敵の合計を出す
        if (!f.alone && (e.enemy === f.want || e.enemy === f.enemy || f.fresh <= 0)) Object.assign(f, { enemy: e.enemy, fresh: QUIET });
      }
      // 技の残像の分は、合計にだけ足す
      if (e.echo) return;
    }
    if (this.finale && this.finale.left > 0 && (this.finale.alone || e.use === this.finale.use) && !(e.crit && e.enemy === this.finale.enemy && e.use === this.finale.use)) return;
    let k = this.foes.get(e.enemy);
    if (!k) this.foes.set(e.enemy, (k = { hit: new Beat(), crit: new Beat(SAME), echo: new Beat() }));
    k[e.echo ? 'echo' : e.crit ? 'crit' : 'hit'].push(e, e.amount);
  }

  update(cam: THREE.Camera, dt: number) {
    if (this.finale) {
      this.finale.left -= dt;
      this.finale.fresh -= dt;
    }
    for (const t of this.totals) t.idle += dt;
    this.totals = this.totals.filter((t) => t.idle < HOLD + FADE);
    for (const [id, k] of this.foes) for (const beat of [k.crit, k.hit, k.echo]) {
      const hit = beat.step(dt);
      if (!hit) continue;
      const main = !!this.where(id)?.main;
      this.aim ??= document.querySelector('.aim');
      // 札は部位の外側に出るので、数字はその反対、体の側に出す
      const { use, crit } = hit.hit;
      // 合計が別に出る技では、ふつうの1発はまとめず、代表の1発の値を出す。まとめると、散弾で合計と同じ数が2つ並ぶ
      this.show(hit.hit, use !== undefined && !crit ? hit.best : hit.amount, { left: main && !!this.aim && !this.aim.classList.contains('left'), small: !!leading(this.totals, id), main, most: MOST[main ? 0 : 1], crits: !main || (use !== undefined && use === this.finale?.use) ? 1 : 2 });
    }
    const now = performance.now();
    if (now - this.measured > 120) {
      this.measured = now;
      this.rects = [...document.querySelectorAll(AVOID)].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0).map((r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + 12, h: r.height + 8 }));
    }
    const taken = [...this.rects];
    this.flow(cam, dt, taken, this.crown(cam, taken));
  }

  /** 合計を、頭の上に置く。敵ごとの、合計の下の端を返す */
  private crown(cam: THREE.Camera, taken: Box[]): Map<number, number> {
    const under = new Map<number, number>();
    const f = this.finale;
    /** 総奏に巻き込まれた敵の合計は、終わっても出さない */
    const mute = (t: Total) => !!f && t.enemy !== f.enemy && (t.use === f.use || (f.alone && f.left > 0));
    for (const [id, c] of this.crowns) if (!leading(this.totals, id)) {
      c.node.remove();
      this.crowns.delete(id);
    }
    const list = [...new Set(this.totals.map((t) => t.enemy))].map((id) => ({ id, t: leading(this.totals, id), to: this.where(id) })).sort((a, b) => Number(b.to?.main ?? false) - Number(a.to?.main ?? false));
    for (const { id, t, to } of list) {
      if (!t || !to || mute(t)) {
        this.crowns.get(id)?.node.remove();
        this.crowns.delete(id);
        continue;
      }
      let c = this.crowns.get(id);
      if (!c) this.crowns.set(id, (c = { node: document.createElement('b'), use: t.use, n: 0, done: false, off: 0 }));
      if (c.use !== t.use) Object.assign(c, { use: t.use, n: 0, done: false });
      const grand = t.use === f?.use && id === f.enemy;
      const size = SIZE[grand ? 'grand' : 'sum'][to.main ? 0 : 1];
      const text = Math.round(t.sum).toLocaleString('ja-JP');
      const [w, h] = [text.length * size * 0.6 + 12, size * (grand ? 1.3 : 1) + 4];
      this.p.set(to.top.x, to.top.y, to.top.z).project(cam);
      const seen = this.p.z < 1 && Math.abs(this.p.x) < 1.1;
      const head = Math.max(h / 2 + 4, ((1 - this.p.y) / 2) * innerHeight - h / 2 - 4);
      const at = { x: Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, ((this.p.x + 1) / 2) * innerWidth)), y: head, w, h };
      const y = seen ? dodge(at, taken, innerHeight, FAR, c.off) : null;
      // 狙っている敵の合計は、よける所が無くても元の所に出す。ほかの敵の物は、ボタンに重なるくらいなら出さない
      if (!seen || (y === null && !to.main)) {
        c.node.remove();
        continue;
      }
      at.y = y ?? head;
      c.off = at.y - head;
      under.set(id, at.y + h / 2);
      taken.push(at);
      if (!c.node.isConnected) this.box.append(c.node);
      c.node.textContent = text;
      c.node.style.fontSize = `${size}px`;
      c.node.style.translate = `calc(${at.x}px - 50%) calc(${at.y}px - 50%)`;
      c.node.style.opacity = String(Math.min(1, 1 - (t.idle - HOLD) / FADE));
      const bump = (scale: number, ms: number) => c!.node.animate([{ scale }, { scale: 1 }], { duration: ms, easing: 'ease-out' });
      if (t.n !== c.n) {
        bump(1.14, 90);
        c.done = false;
      } else if (!c.done && t.idle > LAST) {
        bump(grand ? 1.5 : 1.35, 240);
        c.done = true;
      }
      c.n = t.n;
    }
    return under;
  }
}

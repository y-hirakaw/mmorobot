import * as THREE from 'three';
import type { GameEvent } from '../core/events';
import type { Vec3 } from '../core/math';
import { DamageText } from './damageText';
import { BEAT, type Box, count, createRun, HOLD, JOIN, pass, restart, type Run, settle, SLIDE, spot } from './tally';

type Hit = Extract<GameEvent, { type: 'damage' }>;
/** 敵の頭の上と、狙っている敵か */
export type Where = (enemy: number) => { top: Vec3; main: boolean } | null;

/** 途切れた合計が薄れて消えるまで（秒） */
const FADE = 0.35;
/** 総奏の合計。4本の線が交わってから出し、しばらく残す。close より後の攻撃は、別に数える（秒） */
const GRAND = { after: 0.24, close: 0.7, time: 1.7 };
/** よける物。ここに数字を重ねない */
const AVOID = '.call.show, .doll.on, .tag, .drone, .menu button, .art-bar button, .tempo, .supply-bar button, .touch button, .status, .boss, .fps, .cargo';
/** 「+」の大きさの上限。合計に対する割合。弾む瞬間も POP を超えない */
const PLUS = 0.62;
const POP = 0.72;
/** 残像の分とクリティカル、ほかの「+」の色 */
const ECHO = '#8ff5c4';
const CRIT = '#ffc83d';
const PLAIN = '#f4efe0';

interface Entry { run: Run; sum: HTMLElement; plus: HTMLElement; grand: number; /** いまの置き場所の番号 */ at: number; /** 「+」のために空けておく幅。1発ごとに置き場所が揺れないよう、広い方を覚える */ room: number; /** いま吸い込んだ1発がクリティカルか */ bang?: boolean }

/**
 * ダメージの数字。1発だけの攻撃は DamageText のまま。続けて当たったら、その数字を引っ込めて、敵の頭の上の合計1つに切り替える。
 * 狙っている敵では、合計の右に今の1発が「+1,274」と出て、合計へ吸い込まれる。どれだけ当てても、数字は敵1体に1つ、狙っている敵だけ2つ
 */
export class SumText extends DamageText {
  private readonly foes = new Map<number, Entry>();
  private readonly box = document.createElement('div');
  private readonly p = new THREE.Vector3();
  private rects: Box[] = [];
  private measured = -1e9;
  /** 「+」を出す1体。狙っている敵が先で、そこに当たっていない間は、いま当たっている敵 */
  private focus = -1;

  constructor(app: HTMLElement, private readonly where: Where) {
    super(app);
    this.box.className = 'hud sums';
    this.box.setAttribute('aria-hidden', 'true');
    app.append(this.box);
  }

  override clear() {
    super.clear();
    for (const k of this.foes.values()) this.hide(k);
    this.foes.clear();
  }
  private hide(k: Entry) {
    k.sum.remove();
    k.plus.remove();
  }
  private entry(enemy: number): Entry {
    let k = this.foes.get(enemy);
    if (!k) this.foes.set(enemy, (k = { run: createRun(), sum: document.createElement('b'), plus: document.createElement('i'), grand: -1, at: -1, room: 0 }));
    return k;
  }

  /** 総奏。ここからの合計を、線が交わったあとに1つだけ大きく出す */
  grand(enemy: number) {
    const k = this.entry(enemy);
    restart(k.run);
    this.lift(enemy);
    k.grand = 0;
  }

  override add(e: Hit) {
    if (e.amount < 0.5) return;
    const k = this.entry(e.enemy);
    const finale = k.grand >= 0 && k.grand <= GRAND.close;
    const held = this.foes.get(this.focus)?.run;
    if (this.where(e.enemy)?.main || !held || held.idle > JOIN) this.focus = e.enemy;
    const single = count(k.run, { amount: e.amount, crit: e.crit, echo: !!e.echo, color: e.echo ? ECHO : e.crit ? CRIT : PLAIN }, !finale && this.focus === e.enemy);
    // 前の数字を必ず下げてから出すので、1体に二重には残らない
    this.lift(e.enemy);
    if (finale) return settle(k.run);
    k.grand = -1;
    if (!single) return;
    this.hide(k);
    k.at = -1;
    k.room = 0;
    super.add(e);
  }

  /** 桁に応じた大きさ（px） */
  private size(amount: number, kind: 'sum' | 'side' | 'grand' | 'plus' | 'crit' | 'echo') {
    const tens = Math.max(0, Math.log10(amount / 12));
    const s = Math.min(innerWidth, innerHeight) < 560 ? 0.88 : 1;
    if (kind === 'grand') return Math.min(54, 26 + tens * 8) * s;
    if (kind === 'sum') return Math.min(32, 17 + tens * 5) * s;
    if (kind === 'side') return Math.min(20, 13 + tens * 3) * s;
    if (kind === 'crit') return Math.min(25, 16 + tens * 4) * s;
    return Math.min(20, 13.5 + tens * 3) * (kind === 'echo' ? 0.85 : 1) * s;
  }

  override update(cam: THREE.Camera, dt: number) {
    super.update(cam, dt);
    if (!this.foes.size) return;
    const now = performance.now();
    if (now - this.measured > 120) {
      this.measured = now;
      this.rects = [...document.querySelectorAll(AVOID)].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0).map((r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + 4, h: r.height + 4 }));
    }
    const taken = [...this.rects, ...this.boxes];
    // 総奏の間は、巻き込んだ敵の合計を出さない
    const finale = [...this.foes.values()].some((k) => k.grand >= 0);
    const list = [...this.foes].map(([id, k]) => ({ id, k, to: this.where(id) })).sort((a, b) => Number(b.id === this.focus) - Number(a.id === this.focus));
    for (const { id, k, to } of list) {
      const { run } = k;
      const got = pass(run, dt);
      if (id !== this.focus && (run.plus || run.next)) settle(run);
      const was = k.grand;
      if (k.grand >= 0 && (k.grand += dt) > GRAND.time) k.grand = -1;
      if (was >= 0 && was <= GRAND.close && k.grand > GRAND.close) run.idle = JOIN;
      const fade = k.grand >= 0 ? (GRAND.time - k.grand) / 0.3 : 1 - (run.idle - JOIN) / FADE;
      if (fade <= 0 || (was >= 0 && k.grand < 0)) {
        this.hide(k);
        this.foes.delete(id);
        continue;
      }
      // 1発だけの間は、ふつうの数字が出ている
      const on = k.grand >= 0 ? k.grand > GRAND.after && run.total > 0 : !finale && (run.n > 1 || run.shown < run.total);
      if (on && to) this.crown(k, to.top, id === this.focus, Math.min(1, fade), got, cam, taken);
      else this.hide(k);
    }
  }

  /** 合計を、頭の上に置く。ふさがっていれば、さらに上か、左右へよける */
  private crown(k: Entry, to: Vec3, main: boolean, fade: number, got: boolean, cam: THREE.Camera, taken: Box[]) {
    const { run } = k;
    const { plus } = run;
    const big = k.grand >= 0;
    const size = this.size(run.total, big ? 'grand' : main ? 'sum' : 'side');
    const text = Math.round(run.shown).toLocaleString('ja-JP');
    const w = text.length * size * 0.58 + 8;
    const h = size + 6;
    // 「+」は、いつも合計より小さい。クリティカルの強さは、吸い込んだ合計が弾む大きさで見せる
    const small = plus ? Math.min(this.size(plus.amount, plus.crit ? 'crit' : plus.echo ? 'echo' : 'plus'), size * PLUS) : 0;
    const label = plus ? `+${Math.round(plus.amount).toLocaleString('ja-JP')}` : '';
    if (plus) k.room = Math.max(k.room, label.length * small * 0.6 + 8);
    this.p.set(to.x, to.y, to.z).project(cam);
    const [x, top] = [((this.p.x + 1) / 2) * innerWidth, ((1 - this.p.y) / 2) * innerHeight];
    const all = w + k.room;
    const spots: Box[] = [];
    if (this.p.z < 1 && Math.abs(this.p.x) < 1.15) for (const [dx, dy] of [[0, 0], [0, -h], [0, -h * 2], [w * 0.7, 0], [-w * 0.7, 0], [w * 1.1, h], [-w * 1.1, h], [0, h * 1.2], [0, h * 3]]) {
      // 合計を敵の真上に置き、「+」は右へはみ出させる。画面の端では、まとめて中へ寄せる。近づくと頭が画面の上へ出るので、縦も中へ戻す
      spots.push({ x: Math.max(all / 2 + 4, Math.min(innerWidth - all / 2 - 4, x + dx + k.room / 2)), y: Math.max(h, top - h / 2 - (big ? 22 : 4)) + dy, w: all, h });
    }
    const n = (k.at = spot(spots, taken, k.at, innerWidth, innerHeight * 0.86));
    if (n < 0) return this.hide(k);
    const b = spots[n];
    taken.push(b);
    const cx = b.x - k.room / 2;
    const put = (node: HTMLElement, x: number, y: number, size: number, alpha: number) => {
      if (!node.isConnected) this.box.append(node);
      node.style.fontSize = `${size}px`;
      node.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`;
      node.style.opacity = String(alpha);
    };
    k.sum.textContent = text;
    k.sum.className = big ? 'grand' : run.crit ? 'hot' : '';
    put(k.sum, cx, b.y, size, fade);
    if (got) k.sum.animate([{ scale: k.bang ? 1.5 : 1.2 }, { scale: 1 }], { duration: k.bang ? 190 : 110, easing: 'ease-out' });
    if (!plus || big) return k.plus.remove();
    // 出た瞬間は大きく、読める間は止まり、最後に合計の中へ吸い込まれる
    const into = Math.max(0, Math.min(1, (plus.age - HOLD) / SLIDE)) ** 2;
    const pop = Math.min((size * POP) / small, 1 + (plus.crit ? 0.7 : 0.35) * Math.max(0, 1 - plus.age / (BEAT * 0.6)));
    k.bang = plus.crit;
    const wide = label.length * small * pop * 0.6;
    k.plus.textContent = label;
    k.plus.className = plus.crit ? 'crit' : '';
    k.plus.style.color = plus.color;
    put(k.plus, cx + (w / 2 + wide / 2 + 3) * (1 - into * 0.8), b.y + (size - small) * 0.3 * (1 - into), small * pop * (1 - into * 0.4), fade * (1 - into * 0.6));
  }
}

import * as THREE from 'three';
import type { Attr } from '../core/damage';
import type { GameEvent } from '../core/events';
import type { Vec3 } from '../core/math';
import { type Box, rise } from './tally';

/** 属性の色。暗い縁の上に置いて読める明るさにそろえる */
export const ATTR_COLOR: Record<Attr, string> = { bullet: '#fff7e2', blast: '#ffa64d', gravity: '#d9a8ff', slash: '#8fd3ff', thunder: '#fff04a', fire: '#ff8a4a', ice: '#a8ecff', wreck: '#ff8a7a' };
/** 出たままとどまる秒数と、そのあと薄れて消えるまで */
const STAY = { crit: 0.45, hit: 0.12 };
const LIFE = 0.9;
/** 数字の濃さ。くっきりしすぎないよう、後ろの景色を少し透かす */
const INK = 0.9;
/** これより大きい一撃は、クリティカルでなくても弾ませ、効いた理由を添える */
const LOUD = 600;
/**
 * 数字の大きさ（px）。量や桁では変えず、種類ごとに決める（本人「桁増えても大きさはそのままでいい」「ちょっと文字サイズでかい」）。
 * 2つあるのは、狙っている敵と、ほかの敵
 */
export const SIZE = { echo: [11, 11], hit: [13, 13], crit: [18, 16], sum: [22, 19], grand: [31, 31] };
/** 続けて出たとみなす間（秒） */
const AGAIN = 0.5;
/** 画面の端とのすき間（px） */
const EDGE = 8;
/** 狙っていない敵の数字が、ボタンなどをよけてこれより離れるなら出さない（px）。クリティカルは2倍まで許す */
const STRAY = 40;
/** 残像の分の色 */
const ECHO = '#8ff5c4';

export type Hit = Extract<GameEvent, { type: 'damage' }>;
export interface Way {
  /** 当たった所の右に出すか、左に出すか。狙いの札と反対側にする */
  left: boolean;
  /** 頭の上に合計が出ているか。添え書きを省く */
  small: boolean;
  /** 狙っている敵か */
  main: boolean;
  /** クリティカルでない1発を、この敵に同時に出す数 */
  most: number;
  /** クリティカルを同時に並べる数。超えたら、古い物から下げる。積み上がって塔になると、1発の気持ちよさが消える */
  crits: number;
}

interface Num {
  node: HTMLElement;
  main: HTMLElement;
  sub: HTMLElement;
  enemy: number;
  pos: Vec3;
  size: number;
  wide: number;
  /** 出てからの秒数と、消えるまでの進み。次が出ると、古い物は進みが速まる */
  age: number;
  gone: number;
  crit: boolean;
  echo: boolean;
  /** 狙っている敵の数字か */
  aimed: boolean;
  dx: number;
  dy: number;
  drift: number;
  /** ほかの数字に押し上げられた分（px） */
  up: number;
}

/** 1発ごとのダメージの数字。クリティカルは必ず、大きく、断ち切る動きで出す。ほかは敵ごとに数を絞る */
export class DamageText {
  private list: Num[] = [];
  private readonly free: Num[] = [];
  private readonly root = document.createElement('div');
  private readonly v = new THREE.Vector3();

  constructor(app: HTMLElement) {
    this.root.className = 'hud nums';
    this.root.setAttribute('aria-hidden', 'true');
    app.append(this.root);
  }

  clear() {
    this.wipe();
  }
  /** いま出ている1発ごとの数字を、すべて下げる */
  protected wipe() {
    for (const k of this.list) this.drop(k);
    this.list = [];
  }

  protected show(e: Hit, amount: number, way: Way) {
    const { crit } = e;
    const echo = !!e.echo;
    const loud = crit || (!echo && amount >= LOUD);
    const same = this.list.filter((q) => q.enemy === e.enemy && q.crit === crit && q.echo === echo);
    // 新しい物が出たら、古い物は早く消える。数を超えた分は、その場で下げる
    if (!crit) {
      for (const q of same) q.gone = Math.max(q.gone, STAY.hit + LIFE * 0.45);
      for (const q of same.slice(0, Math.max(0, same.length - (echo ? 1 : way.most) + 1))) this.remove(q);
    } else {
      for (const q of same) q.gone = Math.max(q.gone, STAY.crit + LIFE * 0.3);
      for (const q of same.slice(0, Math.max(0, same.length - way.crits + 1))) this.remove(q);
    }
    const calm = crit && same.some((q) => q.age < AGAIN);
    const k = this.free.pop() ?? this.make();
    const text = (k.main.dataset.n = k.main.textContent = Math.round(amount).toLocaleString('ja-JP'));
    k.sub.textContent = !loud || way.small || amount < 100 ? '' : e.why.join('・') + (e.rate > 1.01 ? `${e.why.length ? ' ' : ''}×${e.rate.toFixed(1)}` : '');
    const size = SIZE[echo ? 'echo' : crit ? 'crit' : 'hit'][way.main ? 0 : 1];
    const wide = size * (crit ? text.length * 0.64 + 0.3 : text.length * 0.6);
    // クリティカルは真ん中、ほかは左端をそろえて置くので、数字の幅の分をずらす
    const dx = crit ? (way.left ? -1 : 1) * (34 + wide / 2) : way.left ? -34 - wide : 34;
    Object.assign(k, { enemy: e.enemy, pos: e.pos, crit, echo, aimed: way.main, size, wide, age: 0, gone: 0, dx, dy: crit ? -34 : 4, drift: way.left ? -14 : 14, up: 0 });
    k.node.style.fontSize = `${size}px`;
    k.node.style.color = echo ? ECHO : ATTR_COLOR[e.attr];
    k.node.style.setProperty('--c', ATTR_COLOR[e.attr]);
    k.node.classList.toggle('loud', loud);
    k.node.classList.toggle('crit', crit);
    k.node.classList.toggle('calm', calm);
    if (crit) {
      // 切り口の傾き。数字の幅が違っても、左の6割の高さから右の4割の高さへ抜ける
      k.node.style.setProperty('--w', `${text.length * 0.6}em`);
      k.node.style.setProperty('--tilt', `${-Math.atan(0.24 / (text.length * 0.6))}rad`);
    }
    k.node.classList.remove('pop');
    this.list.push(k);
    this.root.append(k.node);
    if (loud) {
      void k.node.offsetWidth;
      k.node.classList.add('pop');
    }
  }

  private make(): Num {
    const node = document.createElement('div');
    const main = document.createElement('b');
    const sub = document.createElement('small');
    node.append(main, sub);
    return { node, main, sub, enemy: -1, pos: { x: 0, y: 0, z: 0 }, size: 0, wide: 0, age: 0, gone: 0, crit: false, echo: false, aimed: false, dx: 0, dy: 0, drift: 0, up: 0 };
  }
  private drop(k: Num) {
    k.node.remove();
    this.free.push(k);
  }
  private remove(k: Num) {
    this.list.splice(this.list.indexOf(k), 1);
    this.drop(k);
  }

  /** taken は、数字を重ねない所（札やボタン）。under は、頭の上に合計が出ている敵の、合計の下の端。その敵の数字は、必ずそれより下に置く */
  protected flow(cam: THREE.Camera, dt: number, taken: Box[], under: Map<number, number>) {
    for (const k of [...this.list]) if ((k.gone += dt) >= (k.crit ? STAY.crit : STAY.hit) + LIFE) this.remove(k);
    // クリティカルから先に、新しい順に置く。重なったら、クリティカルは古い方が上へ、ほかは下へずれる
    const order = [...this.list].reverse().sort((a, b) => Number(b.crit) - Number(a.crit));
    const placed = [...taken];
    const hot = new Set(this.list.filter((k) => k.crit).map((k) => k.enemy));
    for (const k of order) {
      this.v.set(k.pos.x, k.pos.y, k.pos.z).project(cam);
      const f = Math.max(0, (k.gone - (k.crit ? STAY.crit : STAY.hit)) / LIFE);
      const half = k.wide / 2 + EDGE;
      const top = under.get(k.enemy);
      // 合計やクリティカルが出ている間は、ふつうの1発の添え書きを消す
      if (top !== undefined || (!k.crit && hot.has(k.enemy))) k.sub.textContent = '';
      const mid = ((this.v.x + 1) / 2) * innerWidth + k.dx + k.drift * f + (k.crit ? 0 : k.wide / 2);
      // 画面の端で数字が切れないよう、中へ寄せる
      const cx = Math.max(half, Math.min(innerWidth - half, mid));
      const x = k.crit ? cx : cx - k.wide / 2;
      let y = ((1 - this.v.y) / 2) * innerHeight + k.dy - 18 - (k.crit ? 40 : -16) * f;
      const h = k.size * 1.05 + (k.sub.textContent ? 13 : 0);
      if (top !== undefined) y = Math.max(y, top + 3);
      const box = { x: cx, y: y + h / 2, w: k.wide + (k.crit ? 10 : 4), h };
      const seen = this.v.z < 1 && Math.abs(this.v.x) < 1.05 && Math.abs(this.v.y) < 1.05;
      let to = seen ? rise(box, placed, innerHeight, !k.crit || top !== undefined) : null;
      if (to !== null && !k.aimed && Math.abs(to - box.y) > STRAY * (k.crit ? 2 : 1)) to = null;
      // 狙っている敵のクリティカルは、場所がつかえても消さない
      const ok = to !== null || (k.crit && k.aimed && seen);
      k.node.style.visibility = ok ? '' : 'hidden';
      if (!ok) continue;
      // 新しい1発が叩きつけられた瞬間に、古い方を1段上げる。ゆっくり動かすと、その間だけ重なって読めない
      if (to !== null) k.up = box.y - to;
      k.age += dt;
      placed.push({ ...box, y: box.y - k.up });
      k.node.style.translate = `${x}px ${y - k.up}px`;
      k.node.style.opacity = String((k.crit ? 1 : INK) * Math.min(1, (1 - f) * 2.2));
    }
  }
}

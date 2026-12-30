import * as THREE from 'three';
import type { Attr } from '../core/damage';
import type { GameEvent } from '../core/events';
import type { Vec3 } from '../core/math';

/** 属性の色。暗い縁の上に置いて読める明るさにそろえる */
export const ATTR_COLOR: Record<Attr, string> = { bullet: '#fff7e2', blast: '#ffa64d', gravity: '#d9a8ff', slash: '#8fd3ff', thunder: '#fff04a', fire: '#ff8a4a', ice: '#a8ecff', wreck: '#ff8a7a' };
/** 続けて当たった分を1つにまとめる間隔と、まとめ続ける長さ（秒） */
const JOIN = 0.3;
const HOLD = 1.1;
const LIFE = 0.9;
/** これより小さい分は、部位ごとに1つの数字へ足していく */
const BIG = 240;
/** これより大きい一撃は、クリティカルでなくても派手に出す */
const LOUD = 600;
const HUGE = 1200;

interface Num {
  node: HTMLElement;
  main: HTMLElement;
  fill: HTMLElement;
  sub: HTMLElement;
  tag: HTMLElement;
  key: string;
  pos: Vec3;
  total: number;
  /** 最後に足してからの秒数と、出てからの秒数 */
  idle: number;
  age: number;
  joins: boolean;
  crit: boolean;
  dx: number;
  dy: number;
  drift: number;
}

/** 与えたダメージの数字。連射は1つの数字に足していき、重い一発は単独で大きく出す */
export class DamageText {
  private list: Num[] = [];
  private readonly free: Num[] = [];
  private readonly root = document.createElement('div');
  private readonly v = new THREE.Vector3();
  private row = 0;

  constructor(app: HTMLElement) {
    this.root.className = 'hud nums';
    this.root.setAttribute('aria-hidden', 'true');
    app.append(this.root);
  }

  clear() {
    for (const k of this.list) this.drop(k);
    this.list = [];
  }

  add(e: Extract<GameEvent, { type: 'damage' }>) {
    if (e.amount < 0.5) return;
    const key = `${e.enemy}:${e.part}`;
    const joins = !e.crit && e.amount < BIG;
    const loud = e.crit || e.amount >= LOUD;
    let k = joins ? this.list.find((q) => q.joins && q.key === key && q.idle < JOIN && q.age < HOLD) : undefined;
    if (!k) {
      if (this.list.length >= 26) this.drop(this.list.shift()!);
      k = this.free.pop() ?? this.make();
      // 連射は左、重い一発は右の段に積み、互いに重ならないようにする
      this.row = joins ? this.row : (this.row + 1) % 3;
      Object.assign(k, { key, joins, crit: e.crit, total: 0, age: 0, dx: joins ? -24 : 34, dy: joins ? -6 : -30 - this.row * 26, drift: joins ? -14 : 18 });
      this.list.push(k);
      this.root.append(k.node);
    }
    k.total += e.amount;
    k.idle = 0;
    k.pos = e.pos;
    // 縁取りは下に重ねた同じ文字で付ける（塗りを光らせると、縁取りが同時に使えないため）
    k.fill.textContent = k.main.dataset.n = Math.round(k.total).toLocaleString('ja-JP');
    // 小さい弾のクリティカルは、色と形だけで伝える
    k.tag.textContent = e.crit && k.total >= 100 ? 'クリティカル' : '';
    k.sub.textContent = !loud || k.total < 100 ? '' : e.why.join('・') + (e.rate > 1.01 ? `${e.why.length ? ' ' : ''}×${e.rate.toFixed(1)}` : '');
    // ふだんは小さく控えめに。クリティカルと大きな一撃だけ、桁に応じて大きくする
    const tens = Math.max(0, Math.log10(k.total / 12));
    const size = loud ? Math.min(e.crit ? 52 : 44, 17 + tens * (e.crit ? 11 : 9.5)) : Math.min(14.5, 11 + tens * 2);
    k.node.style.fontSize = `${size}px`;
    // クリティカルは真ん中をそろえて置くので、数字の幅の半分だけ右へずらす
    if (e.crit) k.dx = 34 + size * k.main.dataset.n.length * 0.3;
    k.node.style.color = ATTR_COLOR[e.attr];
    k.node.classList.toggle('loud', loud);
    k.node.classList.toggle('crit', e.crit);
    // 大きなクリティカルは、斬り跡を2本にして交差させる
    k.node.classList.toggle('huge', e.crit && k.total >= HUGE);
    k.node.style.setProperty('--tilt', `${(Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 9)}deg`);
    k.node.classList.remove('pop');
    if (loud) {
      void k.node.offsetWidth;
      k.node.classList.add('pop');
    }
  }

  private make(): Num {
    const node = document.createElement('div');
    const main = document.createElement('b');
    const sub = document.createElement('small');
    const tag = document.createElement('em');
    const fill = document.createElement('span');
    main.append(fill);
    node.append(tag, main, sub);
    return { node, main, fill, sub, tag, key: '', pos: { x: 0, y: 0, z: 0 }, total: 0, idle: 0, age: 0, joins: false, crit: false, dx: 0, dy: 0, drift: 0 };
  }
  private drop(k: Num) {
    k.node.remove();
    this.free.push(k);
  }

  update(cam: THREE.Camera, dt: number) {
    this.list = this.list.filter((k) => {
      k.age += dt;
      k.idle += dt;
      const t = (k.idle - (k.joins ? JOIN : k.crit ? 0.3 : 0.12)) / LIFE;
      if (t >= 1) {
        this.drop(k);
        return false;
      }
      this.v.set(k.pos.x, k.pos.y, k.pos.z).project(cam);
      const f = Math.max(0, t);
      k.node.style.visibility = this.v.z < 1 ? '' : 'hidden';
      k.node.style.translate = `${((this.v.x + 1) / 2) * innerWidth + k.dx + k.drift * f}px ${((1 - this.v.y) / 2) * innerHeight + k.dy - 18 - 46 * f}px`;
      k.node.style.opacity = String(Math.min(1, (1 - f) * 2.2));
      return true;
    });
  }
}

import * as THREE from 'three';
import { isCrate } from '../core/crates';
import { makeRng } from '../core/math';
import type { Block, World } from '../core/world';
import { armor, axle, box, solid, toon } from './shapes';

/**
 * 部品の箱。太い枠に細い桟を渡した籠で、中に詰まった橙の部品が透けて見える。
 * 橙は、この土地では「もいで持ち帰れる物」の色なので、言葉が無くても壊して取れると分かる
 */
const FRAME = '#39453d';
const SLAT = '#8d9a86';
const DARK = '#1d2621';
const PARTS = ['#e08a34', '#c9742a', '#f0a24a'];
const GLOW = '#ffc978';

function cage(b: Block, rng: () => number): { hard: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[] } {
  const [w, h, d] = [b.hx * 2, b.h, b.hz * 2];
  const hard = [armor(FRAME, w, 0.5, d, 0, 0.3, 0), armor(FRAME, w, 0.45, d, 0, h - 0.22, 0, 0.94), box(DARK, w * 0.5, h * 0.7, d * 0.5, 0, h * 0.45, 0)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) hard.push(armor(FRAME, 0.55, h, 0.55, x * (b.hx - 0.28), h / 2, z * (b.hz - 0.28)));
  // 4面の桟。1本だけ外れて傾いている
  for (let i = 0; i < 3; i++) {
    const y = h * (0.3 + i * 0.2);
    for (const s of [-1, 1]) {
      hard.push(box(SLAT, w * 0.9, 0.16, 0.14, 0, y, s * (b.hz - 0.1)));
      hard.push(i === 1 && s > 0 ? box(SLAT, 0.14, 0.16, d * 0.9).rotateX(0.16).translate(b.hx - 0.1, y, 0) : box(SLAT, 0.14, 0.16, d * 0.9, s * (b.hx - 0.1), y, 0));
    }
  }
  // 中身。腕や脚の外板、関節、びょうの束が、向きをばらばらに詰めてある
  for (let i = 0; i < 12; i++) {
    const side = i % 4;
    const out = (side % 2 ? b.hx : b.hz) * 0.66;
    const along = (rng() - 0.5) * (side % 2 ? d : w) * 0.55;
    const y = 0.75 + (Math.floor(i / 4) + rng() * 0.4) * (h - 1.4) * 0.33;
    const c = PARTS[i % PARTS.length];
    const g = i % 3 === 0 ? axle(c, 0.34, 1.1) : armor(c, 0.7 + rng() * 0.5, 0.5 + rng() * 0.3, 0.55, 0, 0, 0, 0.8);
    g.rotateZ(rng() * 1.2 - 0.6).rotateY(rng() * 3);
    hard.push(side % 2 ? g.translate((side === 1 ? 1 : -1) * out, y, along) : g.translate(along, y, (side === 0 ? 1 : -1) * out));
  }
  // 上の縁の細い光。暗い所でも、箱の在りかが分かる
  const lit = [-1, 1].flatMap((s) => [box(GLOW, w * 0.72, 0.1, 0.1, 0, h - 0.06, s * (b.hz - 0.06)), box(GLOW, 0.1, 0.1, d * 0.72, s * (b.hx - 0.06), h - 0.06, 0)]);
  return { hard, lit };
}

export class CrateView {
  readonly group = new THREE.Group();
  private readonly boxes = new Map<Block, THREE.Group>();
  private readonly skin = toon();
  private readonly light = new THREE.MeshBasicMaterial({ vertexColors: true });
  private shaken: { at: THREE.Group; t: number } | null = null;

  load(world: World) {
    for (const g of this.boxes.values()) this.drop(g);
    this.boxes.clear();
    world.blocks.filter(isCrate).forEach((b) => {
      const { hard, lit } = cage(b, makeRng(Math.round(b.x * 31 + b.z * 17) + 9));
      const g = new THREE.Group();
      g.add(solid(hard, this.skin), solid(lit, this.light));
      g.position.set(b.x, 0, b.z);
      this.group.add(g);
      this.boxes.set(b, g);
    });
  }
  /** 当たるたびに揺れて、桟がきしむ */
  hit(b: Block) {
    const at = this.boxes.get(b);
    if (at) this.shaken = { at, t: 0.18 };
  }
  fall(b: Block) {
    const g = this.boxes.get(b);
    if (g) this.drop(g);
    this.boxes.delete(b);
  }
  update(dt: number) {
    if (!this.shaken) return;
    const { at } = this.shaken;
    this.shaken.t -= dt;
    const k = Math.max(0, this.shaken.t) * 0.4;
    at.rotation.set((Math.random() - 0.5) * k, 0, (Math.random() - 0.5) * k);
    if (this.shaken.t <= 0) this.shaken = null;
  }
  private drop(g: THREE.Group) {
    this.group.remove(g);
    g.traverse((o) => void (o as THREE.Mesh).geometry?.dispose());
  }
}

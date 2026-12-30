import * as THREE from 'three';
import { artDef, type ArtId } from '../core/arts';
import type { Casting } from '../core/cast';
import type { Vec3 } from '../core/math';
import type { Effects } from './effects';
import { ACTOR } from './layers';

/** 系統ごとの色。見ただけで何が起きたか分かるようにする */
export const SCHOOL: Record<string, [string, string]> = { 引: ['#c78bff', '#f1dcff'], 浮: ['#6ff0d2', '#e2fff6'], 重: ['#ff9b45', '#ffe2b8'], 刃: ['#7fc4ff', '#eaf6ff'] };
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

/** 半径1の陣。二重の輪と、内側の多角形、刻みを組み合わせる */
function sigil(sides: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const line = (a: [number, number], b: [number, number], w: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / l) * w;
    const nz = ((b[0] - a[0]) / l) * w;
    const p = [[a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz]];
    for (const i of [0, 1, 2, 0, 2, 3]) pos.push(p[i][0], 0, p[i][1]);
  };
  const at = (r: number, a: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];
  const loop = (r: number, n: number, w: number, skip = 1, off = 0) => {
    for (let i = 0; i < n; i++) line(at(r, (i / n) * Math.PI * 2 + off), at(r, ((i + skip) / n) * Math.PI * 2 + off), w);
  };
  loop(1, 48, 0.016);
  loop(0.86, 48, 0.009);
  loop(0.86, sides, 0.013, sides > 4 ? 2 : 1);
  loop(0.86, sides, 0.013, sides > 4 ? 2 : 1, Math.PI / sides);
  loop(0.36, 24, 0.012);
  for (let i = 0; i < sides * 4; i++) line(at(0.88, (i / (sides * 4)) * Math.PI * 2), at(i % 4 ? 0.93 : 0.99, (i / (sides * 4)) * Math.PI * 2), 0.012);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
const SIDES: Record<string, number> = { 引: 6, 浮: 5, 重: 4, 刃: 3 };

interface Mark { mesh: THREE.Mesh; left: number; life: number; size: number; spin: number }

/** 術の陣、壁、斬撃の見た目 */
export class ArtView {
  private marks: Mark[] = [];
  private readonly geo = Object.fromEntries(Object.entries(SIDES).map(([k, n]) => [k, sigil(n)]));
  private readonly hoops: THREE.Group;
  private readonly cut = new THREE.RingGeometry(0.82, 1, 28, 1, 0.25, 2.5);

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {
    this.hoops = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: SCHOOL['引'][0], fog: false });
    for (const [x, z] of [[0, 0], [1.1, 0.4], [-0.5, 1.2]]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.009, 4, 56), mat);
      m.rotation.set(x, 0, z);
      m.layers.set(ACTOR);
      this.hoops.add(m);
    }
    this.hoops.visible = false;
    scene.add(this.hoops);
  }

  private add(geo: THREE.BufferGeometry, color: string, pos: Vec3, size: number, life: number, spin: number) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }));
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.layers.set(ACTOR);
    mesh.scale.setScalar(0.01);
    this.scene.add(mesh);
    this.marks.push({ mesh, left: life, life, size, spin });
    return mesh;
  }

  clear() {
    for (const m of this.marks) this.drop(m);
    this.marks = [];
  }
  private drop(m: Mark) {
    this.scene.remove(m.mesh);
    (m.mesh.material as THREE.Material).dispose();
  }

  /** 使った瞬間。足元と、効果の出る場所に陣を描く */
  cast(id: ArtId, pos: Vec3, radius: number, feet: Vec3) {
    const { school } = artDef(id);
    const [c, hi] = SCHOOL[school];
    this.add(this.geo[school], c, { ...feet, y: feet.y + 0.25 }, 5, 0.7, 2.4);
    this.fx.light({ ...feet, y: feet.y + 3 }, 2);
    if (id === 'pull' || id === 'lift' || id === 'press') {
      const y = pos.y + 0.3;
      this.add(this.geo[school], c, { ...pos, y }, radius, id === 'pull' ? 1.3 : 1.5, id === 'press' ? -0.6 : 1.4);
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius;
        const p = { x: pos.x + Math.sin(a) * r, y: y + (id === 'press' ? 14 + Math.random() * 10 : Math.random() * 3), z: pos.z + Math.cos(a) * r };
        const inward = id === 'pull' ? -r * 1.6 : 0;
        this.fx.sparks.emit({
          ...p, vx: Math.sin(a) * inward, vy: id === 'press' ? -46 - Math.random() * 20 : id === 'lift' ? 22 + Math.random() * 34 : 2 + Math.random() * 4, vz: Math.cos(a) * inward,
          size: 0.4 + Math.random() * 0.5, grow: 0.2, life: id === 'press' ? 0.35 : id === 'lift' ? 0.3 + Math.random() * 0.4 : 0.5 + Math.random() * 0.7, color: i % 3 ? c : hi,
        });
      }
      if (id === 'press') this.fx.ring({ ...pos, y }, 26, radius * 1.4, 2.6);
    } else {
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2;
        this.fx.sparks.emit({ x: feet.x + Math.sin(a) * 3, y: feet.y + Math.random() * 2, z: feet.z + Math.cos(a) * 3, vx: rnd(3), vy: 8 + Math.random() * 12, vz: rnd(3), size: 0.55, grow: 0.2, life: 0.4 + Math.random() * 0.5, color: i % 3 ? c : hi });
      }
    }
  }

  quake(pos: Vec3, radius: number) {
    const p = { ...pos, y: pos.y + 0.3 };
    this.add(this.geo['重'], SCHOOL['重'][1], p, radius, 0.9, 0.3);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      this.fx.sparks.emit({ ...p, vx: Math.sin(a) * radius * 2.2, vy: 4 + Math.random() * 18, vz: Math.cos(a) * radius * 2.2, size: 0.8, grow: 0.3, life: 0.35 + Math.random() * 0.4, color: i % 3 ? SCHOOL['重'][0] : '#fff3d6', gravity: 40 });
    }
  }

  /** 浮いた敵の溜めが、落ちて弾ける。k は 0〜1 の強さ */
  burst(pos: Vec3, radius: number, k: number) {
    const p = { ...pos, y: pos.y + 0.4 };
    const [c, hi] = SCHOOL['浮'];
    this.add(this.geo['浮'], hi, p, radius, 0.7, 2);
    this.add(this.geo['重'], c, p, radius * 0.6, 0.5, -3);
    for (let i = 0; i < 40 + 70 * k; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = radius * (1 + Math.random() * 2);
      this.fx.sparks.emit({ ...p, vx: Math.sin(a) * v, vy: 6 + Math.random() * 26 * (0.5 + k), vz: Math.cos(a) * v, size: 0.6 + k * 0.5, grow: 0.3, life: 0.4 + Math.random() * 0.5, color: i % 3 ? c : hi, gravity: 45 });
    }
  }

  slash(pos: Vec3, dir: Vec3) {
    for (const [tilt, size, c] of [[0.5, 6.5, 0], [-0.35, 5.2, 1]] as const) {
      const m = this.add(this.cut, SCHOOL['刃'][c], pos, size, 0.26, 0);
      m.rotation.set(Math.PI / 2 + tilt, 0, Math.atan2(dir.x, dir.z), 'YXZ');
    }
    this.fx.hit(pos, dir, true);
  }

  update(dt: number, casting: Casting, player: Vec3, time: number) {
    this.marks = this.marks.filter((m) => {
      m.left -= dt;
      if (m.left <= 0) {
        this.drop(m);
        return false;
      }
      const t = 1 - m.left / m.life;
      // 素早く開き、最後に細く閉じる
      m.mesh.scale.setScalar(m.size * (1 - (1 - Math.min(1, t * 5)) ** 3) * (m.left < 0.18 && m.spin ? 0.7 + (m.left / 0.18) * 0.3 : 1));
      m.mesh.rotation.y += m.spin * dt;
      return true;
    });
    const on = casting.ward > 0;
    this.hoops.visible = on && (casting.ward > 0.6 || Math.floor(time * 14) % 2 === 0);
    if (on) {
      this.hoops.position.set(player.x, player.y + 5, player.z);
      this.hoops.scale.setScalar(5.4);
      this.hoops.rotation.set(time * 1.3, time * 2.1, time * 0.7);
    }
    if (casting.feather > 0 && Math.random() < 0.6) {
      this.fx.sparks.emit({ x: player.x + rnd(2), y: player.y + 1 + Math.random() * 6, z: player.z + rnd(2), vx: rnd(1), vy: 3, vz: rnd(1), size: 0.45, grow: 0, life: 0.6, color: SCHOOL['浮'][0] });
    }
    for (const f of casting.pulls) {
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 6 + Math.random() * 18;
        this.fx.sparks.emit({ x: f.pos.x + Math.sin(a) * r, y: 1 + Math.random() * 5, z: f.pos.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.4, vy: 0, vz: -Math.cos(a) * r * 2.4, size: 0.6, grow: 0.2, life: 0.4, color: i % 2 ? SCHOOL['引'][0] : SCHOOL['引'][1] });
      }
    }
  }
}

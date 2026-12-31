import * as THREE from 'three';
import { artDef, type ArtId } from '../core/arts';
import type { Casting } from '../core/cast';
import type { Vec3 } from '../core/math';
import type { Effects } from './effects';
import { ACTOR } from './layers';

/** 系統ごとの色。見ただけで何が起きたか分かるようにする */
export const SCHOOL: Record<string, [string, string]> = { 引: ['#c78bff', '#f1dcff'], 浮: ['#6ff0d2', '#e2fff6'], 重: ['#ff9b45', '#ffe2b8'], 刃: ['#7fc4ff', '#eaf6ff'], 雷: ['#ffd21f', '#fffbd6'], 炎: ['#ff7a3c', '#ffe0a0'], 氷: ['#8fe4ff', '#f2fdff'], 技: ['#8ff08a', '#eaffe6'], 守: ['#7fd0ff', '#e9f7ff'] };
/** カメラからこの距離より近い稲妻は、轟雷では描かない（m） */
export const NEAR = 15;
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
const SIDES: Record<string, number> = { 引: 6, 浮: 5, 重: 4, 刃: 3, 雷: 7, 炎: 3, 氷: 6, 技: 8, 守: 4 };

/** 折れ曲がる帯を、枝分かれ付きで作る。十字に2枚重ね、どこから見ても細くならないようにする */
function zigzag(a: { mesh: THREE.Mesh; from: Vec3; to: Vec3; width: number }) {
  const pos: number[] = [];
  const strip = (p: THREE.Vector3, q: THREE.Vector3, w: number, depth: number) => {
    const l = p.distanceTo(q);
    const n = Math.max(3, Math.min(16, Math.round(l / 3)));
    const list = Array.from({ length: n + 1 }, (_, i) => {
      const o = p.clone().lerp(q, i / n);
      const k = i && i < n ? Math.min(2.6, l * 0.09) : 0;
      return o.add(new THREE.Vector3(rnd(k), rnd(k * 0.6), rnd(k)));
    });
    for (let i = 0; i < n; i++) {
      const s = w * (1 - (i / n) * 0.35) * (depth ? 0.5 : 1);
      for (const [x, z] of [[s, 0], [0, s]]) {
        const [b, c] = [list[i], list[i + 1]];
        // 横に走る稲妻でもつぶれないよう、片方は縦にも広げる
        const y = z ? s : 0;
        const v = [[b.x - x, b.y - y, b.z - z], [b.x + x, b.y + y, b.z + z], [c.x + x, c.y + y, c.z + z], [c.x - x, c.y - y, c.z - z]];
        for (const t of [0, 1, 2, 0, 2, 3]) pos.push(...v[t]);
      }
      if (!depth && i > 0 && Math.random() < 0.28) strip(list[i], list[i].clone().add(new THREE.Vector3(rnd(l * 0.16), -Math.random() * l * 0.14, rnd(l * 0.16))), w, 1);
    }
  };
  strip(new THREE.Vector3(a.from.x, a.from.y, a.from.z), new THREE.Vector3(a.to.x, a.to.y, a.to.z), a.width, 0);
  a.mesh.geometry.dispose();
  a.mesh.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

/** 抜ける先の印。遠くでも潰れないよう、太い輪を3つに切った形にする */
function spotGeo(): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.RingGeometry(2.7, 3.7, 12, 1, (k * Math.PI * 2) / 3, 1.5).rotateX(-Math.PI / 2).toNonIndexed();
    pos.push(...(g.getAttribute('position').array as Float32Array));
  }
  pos.push(...(new THREE.CircleGeometry(0.9, 10).rotateX(-Math.PI / 2).toNonIndexed().getAttribute('position').array as Float32Array));
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

interface Mark { mesh: THREE.Mesh; left: number; life: number; size: number; spin: number }

/** 術の陣、壁、斬撃の見た目 */
export class ArtView {
  private marks: Mark[] = [];
  private readonly geo = Object.fromEntries(Object.entries(SIDES).map(([k, n]) => [k, sigil(n)]));
  private arcs: { mesh: THREE.Mesh; left: number; from: Vec3; to: Vec3; width: number; redraw: number }[] = [];
  private wall: THREE.Group | null = null;
  private readonly hoops: THREE.Group;
  private readonly spot: THREE.Mesh;

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {
    this.hoops = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: SCHOOL['引'][0], fog: false });
    for (const [x, z] of [[0, 0], [1.1, 0.4], [-0.5, 1.2]]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.009, 4, 56), mat);
      m.rotation.set(x, 0, z);
      m.layers.set(ACTOR);
      this.hoops.add(m);
    }
    this.spot = new THREE.Mesh(spotGeo(), new THREE.MeshBasicMaterial({ color: SCHOOL['雷'][0], side: THREE.DoubleSide, fog: false }));
    this.spot.layers.set(ACTOR);
    this.spot.visible = false;
    scene.add(this.spot);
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
    for (const a of this.arcs) this.dropArc(a.mesh);
    this.arcs = [];
    this.dropWall();
  }

  /** 氷の壁。大きさの違う氷柱を、弧に並べて生やす */
  private raiseWall(pos: Vec3, yaw: number, half: number) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: '#a9e6f7', emissive: '#4fa9c9', emissiveIntensity: 0.55, transparent: true, opacity: 0.72 });
    const n = Math.max(5, Math.round(half / 1.15));
    for (let i = 0; i < n; i++) {
      const k = (i / (n - 1)) * 2 - 1;
      const h = 10.5 - Math.abs(k) * 3.5 + (Math.random() - 0.5) * 3;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.35 + Math.random() * 0.4, h, 5, 1).translate(0, h / 2, 0), mat);
      m.position.set(k * half, 0, -Math.abs(k) * 1.6);
      m.rotation.set((Math.random() - 0.5) * 0.24, Math.random() * 3, -k * 0.16);
      g.add(m);
    }
    g.traverse((o) => o.layers.set(ACTOR));
    g.position.set(pos.x, pos.y, pos.z);
    g.rotation.y = yaw;
    g.scale.y = 0.05;
    this.scene.add(g);
    this.wall = g;
  }
  private dropWall() {
    if (!this.wall) return;
    this.scene.remove(this.wall);
    this.wall.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.wall = null;
  }

  /** 炎と氷の広がり */
  temper(attr: 'fire' | 'ice', how: 'burst' | 'tick' | 'sweep', pos: Vec3, radius: number) {
    const [c, hi] = SCHOOL[attr === 'fire' ? '炎' : '氷'];
    const n = how === 'tick' ? 16 : how === 'sweep' ? 46 : 80;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = how === 'sweep' ? radius * (0.55 + Math.random() * 0.45) : Math.sqrt(Math.random()) * radius * 0.85;
      const at = { x: pos.x + Math.sin(a) * r, y: pos.y + (how === 'sweep' ? 2 + Math.random() * 4 : Math.random() * 2.5), z: pos.z + Math.cos(a) * r };
      if (attr === 'fire') this.fx.sparks.emit({ ...at, vx: rnd(4), vy: how === 'tick' ? 20 + Math.random() * 26 : 8 + Math.random() * 20, vz: rnd(4), size: 1.3 + Math.random() * 1.6, grow: 0.15, life: 0.25 + Math.random() * 0.4, color: i % 3 ? c : hi });
      else this.fx.sparks.emit({ ...at, vx: Math.sin(a) * 6, vy: 3 + Math.random() * 12, vz: Math.cos(a) * 6, size: 0.5 + Math.random() * 0.7, grow: 0.5, life: 0.5 + Math.random() * 0.6, color: i % 3 ? c : hi, gravity: 22 });
    }
    if (how !== 'tick') this.fx.ring({ ...pos, y: pos.y + 0.3 }, 26, radius * 1.3, 2.6, attr === 'fire' ? '#6b4a38' : '#dff6fb');
  }

  /** 溜めた力を返す。地面から光の柱が立ち、輪になって広がる */
  release(pos: Vec3, radius: number, power: number) {
    const [c, hi] = SCHOOL['守'];
    this.add(this.geo['守'], c, { ...pos, y: pos.y + 0.3 }, radius, 1.1, 2.2);
    for (let k = 0; k < 2 + Math.round(power * 3); k++) for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2 + k * 0.07;
      const v = radius * (2.4 + k * 0.7);
      this.fx.sparks.emit({ x: pos.x + Math.sin(a) * 2, y: pos.y + 0.6 + k * 1.5, z: pos.z + Math.cos(a) * 2, vx: Math.sin(a) * v, vy: 3 + k * 5, vz: Math.cos(a) * v, size: 1 + power * 1.3, grow: 0.3, life: 0.35 + Math.random() * 0.2, color: i % 3 ? c : hi, drag: 1.5 });
    }
  }
  /** 轟雷の1回分。周りの地面へ、輪になって何本も落ちる。eye（カメラ）のそばは画面をふさぐので、稲妻を描かない */
  storm(pos: Vec3, radius: number, last: boolean, eye: Vec3) {
    const [c, hi] = SCHOOL['雷'];
    const n = last ? 11 : 6;
    const turn = Math.random() * Math.PI * 2;
    this.add(this.geo['雷'], last ? hi : c, { ...pos, y: pos.y + 0.3 }, radius, last ? 0.9 : 0.4, last ? 3 : -2);
    this.fx.light({ ...pos, y: pos.y + 7 }, last ? 9 : 5);
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2 + rnd(0.25);
      const r = radius * (last ? (i % 2 ? 0.92 : 0.55) : 0.5 + Math.random() * 0.45);
      const to = { x: pos.x + Math.sin(a) * r, y: 0.2, z: pos.z + Math.cos(a) * r };
      if (Math.hypot(to.x - eye.x, to.z - eye.z) > NEAR) this.arc({ x: to.x + rnd(3), y: pos.y + 44, z: to.z + rnd(3) }, to, last ? 0.42 : 0.26, last ? 0.26 : 0.18);
      for (let k = 0; k < 14; k++) this.fx.sparks.emit({ ...to, y: 0.6, vx: rnd(15), vy: 8 + Math.random() * 22, vz: rnd(15), size: 0.5 + Math.random() * 0.5, grow: 0.2, life: 0.2 + Math.random() * 0.35, color: k % 3 ? c : hi, gravity: 40 });
    }
    if (!last) return;
    this.fx.ring({ ...pos, y: pos.y + 0.4 }, 30, radius * 1.5, 2.8, '#cbb98a');
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2;
      this.fx.sparks.emit({ x: pos.x + Math.sin(a) * 3, y: pos.y + 0.8, z: pos.z + Math.cos(a) * 3, vx: Math.sin(a) * radius * 2.6, vy: 2 + Math.random() * 5, vz: Math.cos(a) * radius * 2.6, size: 0.9, grow: 0.3, life: 0.32 + Math.random() * 0.15, color: i % 3 ? c : hi, drag: 1.4 });
    }
  }
  /** 迅雷で抜ける先の印。null なら消す */
  aim(to: Vec3 | null, time: number) {
    this.spot.visible = !!to;
    if (!to) return;
    this.spot.position.set(to.x, to.y + 0.3, to.z);
    this.spot.rotation.y = time * 9;
  }
  /** 迅雷。低い稲妻が、抜けた跡に残る */
  blink(from: Vec3, to: Vec3) {
    const [c, hi] = SCHOOL['雷'];
    for (const [y, w] of [[1.2, 0.2], [3.4, 0.3], [5.4, 0.16]]) this.arc({ ...from, y: from.y + y }, { ...to, y: to.y + y }, w, 0.34);
    this.add(this.geo['雷'], c, { ...from, y: from.y + 0.3 }, 6, 0.4, 5);
    for (let i = 0; i < 90; i++) {
      const k = Math.random();
      this.fx.sparks.emit({ x: from.x + (to.x - from.x) * k + rnd(1.6), y: from.y + Math.random() * 6, z: from.z + (to.z - from.z) * k + rnd(1.6), vx: rnd(7), vy: rnd(7), vz: rnd(7), size: 0.4 + Math.random() * 0.5, grow: 0.2, life: 0.2 + Math.random() * 0.4, color: i % 3 ? c : hi });
    }
  }
  /** 地面の割れ目が走る */
  fissure(from: Vec3, to: Vec3, after: (t: number, run: () => void) => void) {
    const [c, hi] = SCHOOL['守'];
    const n = 13;
    for (let i = 1; i <= n; i++) after(i * 0.022, () => {
      const p = { x: from.x + ((to.x - from.x) * i) / n + rnd(1.4), y: 0.3, z: from.z + ((to.z - from.z) * i) / n + rnd(1.4) };
      this.fx.ring(p, 7, 7, 2.6, '#7d6f55');
      for (let k = 0; k < 12; k++) this.fx.sparks.emit({ ...p, x: p.x + rnd(2.6), z: p.z + rnd(2.6), vx: rnd(5), vy: 14 + Math.random() * 26, vz: rnd(5), size: 0.7 + Math.random() * 0.8, grow: 0.2, life: 0.25 + Math.random() * 0.35, color: k % 3 ? c : hi, gravity: 30 });
    });
  }
  /** 敵に印が付く、装甲が浮く、足に絡む */
  hex(how: 'scan' | 'strip' | 'snare', pos: Vec3) {
    const [c, hi] = SCHOOL['技'];
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const at = how === 'scan' ? { x: pos.x + Math.sin(a) * 5, y: pos.y + Math.cos(a) * 5, z: pos.z } : { x: pos.x + Math.sin(a) * 3.2, y: pos.y + (how === 'snare' ? -3.5 : rnd(3)), z: pos.z + Math.cos(a) * 3.2 };
      const v = how === 'scan' ? { vx: -Math.sin(a) * 14, vy: -Math.cos(a) * 14, vz: 0 } : how === 'strip' ? { vx: Math.sin(a) * 12, vy: 6 + rnd(6), vz: Math.cos(a) * 12 } : { vx: Math.cos(a) * 9, vy: 1.5, vz: -Math.sin(a) * 9 };
      this.fx.sparks.emit({ ...at, ...v, size: 0.6, grow: 0.3, life: 0.32, color: i % 3 ? c : hi });
    }
  }

  /** 装甲が割れた。破片のような光が四方へ飛ぶ */
  shock(pos: Vec3) {
    this.fx.sparks.emit({ ...pos, size: 7, grow: 0.5, life: 0.12, color: '#ffffff' });
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 14 + Math.random() * 30;
      this.fx.sparks.emit({ ...pos, vx: Math.sin(a) * v, vy: rnd(24) + 6, vz: Math.cos(a) * v, size: 0.6 + Math.random() * 0.5, grow: 0.2, life: 0.2 + Math.random() * 0.35, color: i % 2 ? SCHOOL['炎'][0] : SCHOOL['氷'][0], gravity: 30 });
    }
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
    if (id === 'pull' || id === 'lift' || id === 'press' || id === 'bind' || id === 'freeze' || id === 'flare' || id === 'pillar' || id === 'strip' || id === 'snare') {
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

  /** 稲妻。短い間、形を変えながら光る */
  arc(from: Vec3, to: Vec3, width: number, life = 0.2) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: SCHOOL['雷'][1], side: THREE.DoubleSide, fog: false }));
    mesh.frustumCulled = false;
    mesh.layers.set(ACTOR);
    this.scene.add(mesh);
    const a = { mesh, left: life, from: { ...from }, to: { ...to }, width, redraw: 0 };
    zigzag(a);
    this.arcs.push(a);
  }
  private dropArc(m: THREE.Mesh) {
    this.scene.remove(m);
    m.geometry.dispose();
    (m.material as THREE.Material).dispose();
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
    this.arcs = this.arcs.filter((a) => {
      a.left -= dt;
      if (a.left <= 0) {
        this.dropArc(a.mesh);
        return false;
      }
      if ((a.redraw -= dt) <= 0) {
        a.redraw = 0.05;
        a.width *= 0.8;
        zigzag(a);
      }
      return true;
    });
    const on = casting.ward > 0;
    this.hoops.visible = on && (casting.ward > 0.6 || Math.floor(time * 14) % 2 === 0);
    if (on) {
      this.hoops.position.set(player.x, player.y + 5, player.z);
      this.hoops.scale.setScalar(5.4);
      this.hoops.rotation.set(time * 1.3, time * 2.1, time * 0.7);
    }
    if (!casting.wall) this.dropWall();
    else {
      if (!this.wall) this.raiseWall(casting.wall.pos, casting.wall.yaw, casting.wall.half);
      // 地面から突き上がり、消える前に沈む
      const up = Math.min(1, this.wall!.scale.y + dt * 7);
      this.wall!.scale.set(1, casting.wall.left < 0.25 ? Math.max(0.02, casting.wall.left * 4) : up, 1);
    }
    for (const f of casting.pillars) {
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 6.5;
        this.fx.sparks.emit({ x: f.pos.x + Math.sin(a) * r, y: f.pos.y + Math.random() * 2, z: f.pos.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 0.9, vy: 26 + Math.random() * 22, vz: -Math.cos(a) * r * 0.9, size: 1.4 + Math.random() * 1.8, grow: 0.1, life: 0.35 + Math.random() * 0.4, color: i % 3 ? SCHOOL['炎'][0] : SCHOOL['炎'][1] });
      }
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

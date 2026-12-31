import * as THREE from 'three';
import { damp } from '../../core/math';
import { asActor } from '../layers';
import { box, paint, solid, toon } from '../shapes';

type Geo = THREE.BufferGeometry;
type Row = [y: number, r: number, z?: number];
/** 断面を重ねた、布や体の丸い形。前後は少し薄い */
const wrap = (c: string, rows: Row[], n = 10, flat = 0.78): Geo => {
  const pos: number[] = [];
  const ring = ([y, r, z = 0]: Row) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * r, y, Math.cos(a) * r * flat + z];
  });
  const list = rows.map(ring);
  const tri = (...p: number[][]) => p.forEach((k) => pos.push(...k));
  for (let k = 0; k + 1 < list.length; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(list[k][i], list[k][j], list[k + 1][j]);
    tri(list[k][i], list[k + 1][j], list[k + 1][i]);
  }
  const cap = (r: number[][], [y, , z = 0]: Row, up: boolean) => {
    for (let i = 0; i < n; i++) up ? tri([0, y, z], r[i], r[(i + 1) % n]) : tri([0, y, z], r[(i + 1) % n], r[i]);
  };
  cap(list[0], rows[0], false);
  cap(list[list.length - 1], rows[rows.length - 1], true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return paint(g, c, 0.2);
};
const tube = (c: string, a: number[], b: number[], r: number, r2 = r): Geo => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r2, r, d.length(), 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return paint(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c, 0.15);
};

export interface Look {
  robe: string;
  trim: string;
  skin: string;
  hair: string;
  /** 頭の形。hood は布をかぶる、bun は結い上げ、short は短い髪、phones は短い髪にヘッドホン */
  head: 'hood' | 'bun' | 'short' | 'phones';
  /** 裾の長い服か、今の時代の服か */
  wear: 'robe' | 'coat' | 'now';
  tall?: number;
}
export type Pose = 'stand' | 'kneel' | 'sit';

/** 人1人。正面は +Z。腰から上は bow で前へ倒れる */
export class Person {
  readonly root = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly neck = new THREE.Group();
  private readonly lean: number;
  private want: number;
  private now: number;
  private readonly beat = Math.random() * 6;

  constructor(look: Look, pose: Pose = 'stand', hands: 'down' | 'front' | 'desk' = 'down') {
    const { robe, trim, skin, hair } = look;
    const mat = toon();
    const low: Geo[] = [];
    const up: Geo[] = [];
    const face: Geo[] = [];
    const now = look.wear === 'now';
    // 腰の高さ
    const hip = pose === 'stand' ? 0.92 : pose === 'sit' ? 0.5 : 0.36;
    if (pose === 'stand' && !now) low.push(wrap(robe, [[0, look.wear === 'coat' ? 0.24 : 0.33], [0.5, 0.23], [hip, 0.17]]), wrap(trim, [[0, look.wear === 'coat' ? 0.25 : 0.345], [0.06, look.wear === 'coat' ? 0.245 : 0.335]]));
    else if (pose === 'kneel') low.push(wrap(robe, [[0, 0.36, 0.06], [0.16, 0.33, 0.05], [hip, 0.19]]), wrap(trim, [[0, 0.375, 0.06], [0.05, 0.37, 0.06]]));
    else if (pose === 'sit') for (const s of [-1, 1]) low.push(tube(trim, [s * 0.1, hip, 0], [s * 0.13, hip, 0.44], 0.085, 0.07), tube(trim, [s * 0.13, hip, 0.44], [s * 0.13, 0.08, 0.46], 0.07, 0.05), box('#d8d4c8', 0.1, 0.09, 0.26, s * 0.13, 0.045, 0.52));
    else for (const s of [-1, 1]) low.push(tube(trim, [s * 0.09, hip, 0], [s * 0.1, 0.08, 0], 0.085, 0.055), box('#d8d4c8', 0.1, 0.09, 0.26, s * 0.1, 0.045, 0.06));
    up.push(wrap(robe, [[-0.04, 0.17], [0.2, 0.175], [0.4, 0.2], [0.5, 0.15], [0.55, 0.07]], 10, 0.66));
    if (!now) up.push(wrap(trim, [[0.0, 0.182], [0.09, 0.182]], 10, 0.72), box(trim, 0.05, 0.44, 0.02, 0.05, 0.28, 0.135), box(trim, 0.05, 0.44, 0.02, -0.05, 0.28, 0.135));
    for (const s of [-1, 1]) {
      const sh = [s * 0.2, 0.44, 0];
      const [el, ha] = hands === 'desk' ? [[s * 0.25, 0.2, 0.12], [s * 0.15, 0.2, 0.38]] : hands === 'front' ? [[s * 0.27, 0.18, 0.08], [s * 0.04, 0.16, 0.24]] : [[s * 0.25, 0.16, -0.02], [s * 0.24, -0.1, 0.08]];
      up.push(tube(robe, sh, el, 0.062, 0.058), tube(robe, el, ha, look.wear === 'robe' ? 0.06 : 0.05, look.wear === 'robe' ? 0.085 : 0.045), box(skin, 0.06, 0.07, 0.08, ha[0], ha[1], ha[2] + 0.02));
    }
    face.push(tube(skin, [0, -0.05, 0], [0, 0.05, 0.01], 0.045), wrap(skin, [[0.02, 0.05, 0.02], [0.07, 0.078, 0.015], [0.16, 0.088], [0.23, 0.07]], 10, 1.05));
    for (const s of [-1, 1]) face.push(box('#2a2320', 0.02, 0.012, 0.01, s * 0.034, 0.145, 0.088));
    const cap: Row[] = [[0.13, 0.094, -0.016], [0.2, 0.096, -0.01], [0.26, 0.07, -0.01], [0.285, 0.02, -0.01]];
    if (look.head === 'hood') face.push(wrap(robe, [[-0.06, 0.13, -0.03], [0.1, 0.122, -0.035], [0.22, 0.118, -0.03], [0.3, 0.06, -0.03]], 10, 1), box(skin, 0.13, 0.15, 0.03, 0, 0.12, 0.08), ...[-1, 1].map((s) => box('#2a2320', 0.02, 0.012, 0.01, s * 0.034, 0.145, 0.099)));
    else face.push(wrap(hair, cap, 10, 1.05), box(hair, 0.15, 0.12, 0.05, 0, 0.12, -0.075), box(hair, 0.15, 0.035, 0.03, 0, 0.205, 0.08));
    if (look.head === 'bun') face.push(wrap(hair, [[0.27, 0.03, -0.05], [0.31, 0.05, -0.05], [0.36, 0.03, -0.05]]), box(trim, 0.2, 0.015, 0.015, 0, 0.31, -0.05));
    if (look.head === 'phones') face.push(...[-1, 1].map((s) => box('#22262c', 0.035, 0.09, 0.075, s * 0.1, 0.145, 0)), box('#22262c', 0.2, 0.02, 0.035, 0, 0.29, 0), ...[-1, 1].map((s) => box('#22262c', 0.02, 0.12, 0.03, s * 0.1, 0.23, 0)), ...[-1, 1].map((s) => box('#ff6a4a', 0.012, 0.03, 0.03, s * 0.12, 0.145, 0)));
    this.root.add(solid(low, mat), this.torso);
    this.torso.position.y = hip;
    this.torso.add(solid(up, mat), this.neck);
    this.neck.position.set(0, 0.6, 0);
    this.neck.add(solid(face, mat));
    this.lean = pose === 'kneel' ? 0.5 : hands === 'desk' ? 0.12 : 0;
    this.want = this.now = this.lean;
    this.root.scale.setScalar(look.tall ?? 1);
    asActor(this.root);
  }

  at(x: number, z: number, yaw = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    return this;
  }
  /** 0 で元の姿勢、1 で深く頭を下げる */
  bow(k: number) {
    this.want = this.lean + k * (this.lean ? 0.5 : 0.75);
  }
  /** 顔を上げる */
  rise() {
    this.want = this.lean * 0.35;
  }
  update(dt: number, time: number) {
    this.now += (this.want - this.now) * damp(3.2, dt);
    this.torso.rotation.x = this.now + Math.sin(time * 1.4 + this.beat) * 0.012;
    this.neck.rotation.x = this.now * 0.35 + Math.sin(time * 0.9 + this.beat) * 0.02;
    this.neck.rotation.y = Math.sin(time * 0.37 + this.beat) * 0.06;
  }
}

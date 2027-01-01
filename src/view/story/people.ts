import * as THREE from 'three';
import { damp } from '../../core/math';
import type { Human } from '../../core/human';
import cfg from '../../data/people.json';
import { buildHead, calm, cloth, folds, form, HEAD, handOf, mixed, twin, type Row as Ring } from '../human';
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
  /** 頭の形。hood は布をかぶる、bun は結い上げ、short は短い髪 */
  head: 'hood' | 'bun' | 'short';
  wear: 'robe' | 'coat';
  tall?: number;
  /** 顔を大きく写す人だけ、乗り手と同じ作りの顔にする */
  face?: Human;
}
export type Pose = 'stand' | 'kneel';

/** 顔を大きく写す人の服。乗り手と同じく、布のしわと体の起伏を付ける */
function dressed(look: Look, hands: 'down' | 'front', low: Geo[], up: Geo[]) {
  const { robe, trim } = look;
  const girl = look.face!.shape === 'woman';
  const skin = cfg.skin[look.face!.skin].color;
  const long = look.wear === 'robe';
  const shade = mixed(robe, '#2b2450', 0.24);
  const pleat = (k: number) => (a: number, y: number) => k * Math.sin(a * 9 + 0.5) * Math.min(1, Math.max(0, 1 - y / 0.8));
  // すそ。長衣は床まで、上着の人は細いズボンと長靴の上へ膝まで
  const hem = long ? 0.02 : 0.42;
  if (long) low.push(
    cloth(form([[hem, 0.3, 0.27, 0.29], [0.4, 0.22, 0.19, 0.21], [0.8, 0.155, 0.115, 0.13], [0.95, 0.128, 0.096, 0.1]], pleat(0.014), { n: 54, step: 0.05 }), robe),
    cloth(form([[hem, 0.305, 0.275, 0.295], [hem + 0.06, 0.299, 0.268, 0.288]], pleat(0.0145), { n: 54 }), trim, 0),
  );
  else {
    low.push(
      cloth(form([[hem, 0.21, 0.17, 0.19], [0.7, 0.168, 0.128, 0.142], [0.95, 0.138, 0.1, 0.104]], pleat(0.008), { n: 48, step: 0.04, open: 0.3 }), robe),
      cloth(form([[hem - 0.004, 0.214, 0.174, 0.194], [hem + 0.035, 0.209, 0.169, 0.189]], pleat(0.008), { n: 48, open: 0.3 }), trim, 0),
    );
    for (const s of [-1, 1]) low.push(
      cloth(form([[0.1, 0.05, 0.054, 0.056], [0.4, 0.06, 0.062, 0.068], [0.85, 0.08, 0.084, 0.09]], folds(0.45, 0.06, 0.004, s), { n: 20 }).translate(s * 0.085, 0, 0), '#3a3c46'),
      cloth(form([[0.0, 0.056, 0.14, 0.066, 0.02, 2.6], [0.05, 0.054, 0.12, 0.064, 0.016, 2.5], [0.1, 0.05, 0.062, 0.06], [0.34, 0.063, 0.066, 0.072]], undefined, { n: 20 }).translate(s * 0.085, 0, 0), '#2b2c33', 0),
    );
  }
  // 胴。腰は帯で締める
  const wide = girl ? 0.122 : 0.17;
  const bust = (a: number, y: number) => (girl ? 0.028 : 0.014) * twin(a, y, 0.47, 0.34, 0.4, 0.06);
  const wrinkle = folds(0.13, 0.05, 0.004);
  up.push(
    cloth(form([[-0.02, 0.13, 0.098, 0.102], [0.08, girl ? 0.104 : 0.118, 0.084, 0.088], [0.2, wide * (girl ? 0.84 : 0.92), 0.092, 0.092], [0.34, wide * 1.1, 0.102, 0.104], [0.45, wide * 1.12, 0.086, 0.1], [0.5, wide * 0.84, 0.066, 0.082, -0.004], [0.535, 0.07, 0.056, 0.064, -0.006]], (a, y) => bust(a, y) + wrinkle(a, y), { n: 40 }), robe),
    cloth(form([[0.0, 0.136, 0.106, 0.11], [0.03, 0.134, 0.105, 0.108], [0.09, 0.13, 0.1, 0.104]], folds(0.05, 0.03, 0.002), { n: 36 }), trim, 0),
    // 前を合わせる襟と、立った襟
    cloth(form([[0.49, 0.1, 0.08, 0.09, -0.006], [0.54, 0.084, 0.072, 0.082, -0.01], [0.585, 0.082, 0.07, 0.088, -0.014]], undefined, { n: 30, open: 0.55 }), trim, 0),
    cloth(form([[0.5, 0.052, 0.046, 0.05], [0.58, 0.036, 0.036, 0.04], [0.66, 0.037, 0.037, 0.042]], undefined, { n: 18 }), mixed(skin, '#8a3f38', 0.2), 0),
  );
  for (const s of [-1, 1]) {
    const edge = new THREE.CatmullRomCurve3([[0.062, 0.52, 0.07], [0.06, 0.4, 0.118], [0.03, 0.24, 0.108], [0.012, 0.09, 0.104]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
    up.push(paint(new THREE.TubeGeometry(edge, 14, 0.011, 6), trim, 0));
    // 腕。ゆったりした袖の先に、ひと回り濃い内側がのぞく
    const sh = new THREE.Vector3(s * (wide + 0.005), 0.43, 0);
    const [el, ha] = hands === 'front' ? [new THREE.Vector3(s * (wide + 0.055), 0.16, 0.03), new THREE.Vector3(s * 0.052, 0.115, 0.215)] : [new THREE.Vector3(s * (wide + 0.04), 0.16, -0.02), new THREE.Vector3(s * (wide + 0.035), -0.08, 0.06)];
    const arm = (a: THREE.Vector3, b: THREE.Vector3, r: number[], c: string, fold = 0.005) => {
      const d = b.clone().sub(a);
      const l = d.length();
      const g = form(r.map((k, i): Ring => [(-l * i) / (r.length - 1), k, k, k]).reverse(), folds(-l, 0.06, fold, s), { n: 22 });
      return cloth(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize())).translate(a.x, a.y, a.z), c);
    };
    const open = long ? 0.082 : 0.05;
    up.push(paint(new THREE.SphereGeometry(0.056, 14, 10).translate(sh.x, sh.y, sh.z), robe, 0), arm(sh, el, [0.055, 0.053, 0.05], robe), paint(new THREE.SphereGeometry(0.051, 12, 9).translate(el.x, el.y, el.z), robe, 0), arm(el, ha, [0.05, long ? 0.06 : 0.048, open], robe, 0.003));
    const tip = ha.clone().add(ha.clone().sub(el).normalize().multiplyScalar(0.004));
    up.push(arm(ha.clone().lerp(el, 0.12), tip, [open + 0.003, open + 0.004], trim, 0), arm(ha.clone().lerp(el, 0.03), tip.clone().add(ha.clone().sub(el).normalize().multiplyScalar(0.002)), [open * 0.86, open * 0.86], shade, 0));
    // 手は、袖の向きにそろえて置く
    const dir = ha.clone().sub(el).normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    for (const g of handOf(s, girl ? 0.84 : 1, skin)) up.push(g.translate(0, 0.19, 0).applyQuaternion(turn).translate(ha.x, ha.y, ha.z));
  }
}

/** 人1人。正面は +Z。腰から上は bow で前へ倒れる */
export class Person {
  readonly root = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly neck = new THREE.Group();
  private readonly lean: number;
  private want: number;
  private now: number;
  private readonly beat = Math.random() * 6;

  constructor(look: Look, pose: Pose = 'stand', hands: 'down' | 'front' = 'down') {
    const { robe, trim, skin, hair } = look;
    const mat = look.face ? calm(150, { vertexColors: true, side: THREE.DoubleSide }) : toon();
    const low: Geo[] = [];
    const up: Geo[] = [];
    const face: Geo[] = [];
    // 腰の高さ
    const hip = pose === 'stand' ? 0.92 : 0.36;
    if (look.face) dressed(look, hands, low, up);
    else {
      if (pose === 'stand') low.push(wrap(robe, [[0, look.wear === 'coat' ? 0.24 : 0.33], [0.5, 0.23], [hip, 0.17]]), wrap(trim, [[0, look.wear === 'coat' ? 0.25 : 0.345], [0.06, look.wear === 'coat' ? 0.245 : 0.335]]));
      else low.push(wrap(robe, [[0, 0.36, 0.06], [0.16, 0.33, 0.05], [hip, 0.19]]), wrap(trim, [[0, 0.375, 0.06], [0.05, 0.37, 0.06]]));
      up.push(wrap(robe, [[-0.04, 0.17], [0.2, 0.175], [0.4, 0.2], [0.5, 0.15], [0.55, 0.07]], 10, 0.66));
      up.push(wrap(trim, [[0.0, 0.182], [0.09, 0.182]], 10, 0.72), box(trim, 0.05, 0.44, 0.02, 0.05, 0.28, 0.135), box(trim, 0.05, 0.44, 0.02, -0.05, 0.28, 0.135));
      for (const s of [-1, 1]) {
        const sh = [s * 0.2, 0.44, 0];
        const [el, ha] = hands === 'front' ? [[s * 0.27, 0.18, 0.08], [s * 0.04, 0.16, 0.24]] : [[s * 0.25, 0.16, -0.02], [s * 0.24, -0.1, 0.08]];
        up.push(tube(robe, sh, el, 0.062, 0.058), tube(robe, el, ha, look.wear === 'robe' ? 0.06 : 0.05, look.wear === 'robe' ? 0.085 : 0.045), box(skin, 0.06, 0.07, 0.08, ha[0], ha[1], ha[2] + 0.02));
      }
    }
    face.push(tube(skin, [0, -0.05, 0], [0, 0.05, 0.01], 0.045), wrap(skin, [[0.02, 0.05, 0.02], [0.07, 0.078, 0.015], [0.16, 0.088], [0.23, 0.07]], 10, 1.05));
    for (const s of [-1, 1]) face.push(box('#2a2320', 0.02, 0.012, 0.01, s * 0.034, 0.145, 0.088));
    const cap: Row[] = [[0.13, 0.094, -0.016], [0.2, 0.096, -0.01], [0.26, 0.07, -0.01], [0.285, 0.02, -0.01]];
    if (look.head === 'hood') face.push(wrap(robe, [[-0.06, 0.13, -0.03], [0.1, 0.122, -0.035], [0.22, 0.118, -0.03], [0.3, 0.06, -0.03]], 10, 1), box(skin, 0.13, 0.15, 0.03, 0, 0.12, 0.08), ...[-1, 1].map((s) => box('#2a2320', 0.02, 0.012, 0.01, s * 0.034, 0.145, 0.099)));
    else face.push(wrap(hair, cap, 10, 1.05), box(hair, 0.15, 0.12, 0.05, 0, 0.12, -0.075), box(hair, 0.15, 0.035, 0.03, 0, 0.205, 0.08));
    if (look.head === 'bun') face.push(wrap(hair, [[0.27, 0.03, -0.05], [0.31, 0.05, -0.05], [0.36, 0.03, -0.05]]), box(trim, 0.2, 0.015, 0.015, 0, 0.31, -0.05));
    this.root.add(solid(low, mat), this.torso);
    this.torso.position.y = hip;
    this.torso.add(solid(up, mat), this.neck);
    this.neck.position.set(0, 0.6, 0);
    const head = look.face ? buildHead(look.face).root : solid(face, mat);
    if (look.face) {
      head.scale.multiplyScalar(HEAD);
      head.position.y = -0.02;
    }
    this.neck.add(head);
    this.lean = pose === 'kneel' ? 0.5 : 0;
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

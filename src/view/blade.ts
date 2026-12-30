import * as THREE from 'three';
import { ACTOR } from './layers';
import { grabArm, poseMove, type ArmPose, type MoveId } from './hold';
import type { Mech } from './mechModel';

/** 術の刃の長さ */
const LENGTH = 7.4;
/** 振り切ったまま止まる時間と、構えに戻る時間（秒） */
const HOLD = 0.2;
const BACK = 0.28;
/** 残像が消えるまで */
const TRAIL = 0.2;
const MAX = 40;

interface Look {
  /** 振る時間（秒） */
  swing: number;
  /** 上体のひねりと前後の傾き。溜めと、振り切り。外側へひねるのが + */
  twist: [number, number];
  lean: [number, number];
}
const LOOK: Record<MoveId, Look> = {
  rise: { swing: 0.2, twist: [-0.8, 0.95], lean: [0.24, 0.04] },
  fall: { swing: 0.18, twist: [0.95, -0.8], lean: [0.02, 0.26] },
  wide: { swing: 0.22, twist: [-1, 1.15], lean: [0.12, 0.12] },
  chop: { swing: 0.17, twist: [0.4, -0.25], lean: [-0.24, 0.5] },
};
/** 残像の色。根元側と、刃先側 */
const TRAIL_COLOR = { art: [[0.12, 0.4, 0.95], [0.35, 0.68, 1]], steel: [[0.62, 0.6, 0.56], [0.96, 0.93, 0.84]], heavy: [[0.75, 0.26, 0.07], [1, 0.72, 0.34]] };

export interface Stroke {
  move: MoveId;
  color: keyof typeof TRAIL_COLOR;
  /** 前腕の付け根から見た、残像の始まりと終わり */
  span: [number, number];
  /** 術の刃を腕の先に出す */
  art?: boolean;
  /** 溜めの長さ（秒）。過ぎたら振る。省くと strike を待つ */
  wind?: number;
}

/** 片腕で斬る動きと残像。縮地の刃と近接武器で使う */
export class Slasher {
  private readonly blade = new THREE.Group();
  private state: 'off' | 'ready' | 'swing' = 'off';
  private stroke: Stroke = { move: 'rise', color: 'art', span: [3.2, 9] };
  private t = 0;
  private grown = 0;
  /** 振り始めた瞬間の腕。連続で振るとき、構えに戻らず次へつなぐ */
  private from: { arm: ArmPose; x: number; y: number } | null = null;
  private trail: { a: THREE.Vector3; b: THREE.Vector3; age: number }[] = [];
  private readonly sweep: THREE.Mesh;
  private readonly pos = new Float32Array(MAX * 6);
  private readonly col = new Float32Array(MAX * 6);

  constructor(scene: THREE.Scene, private readonly side: 'R' | 'L') {
    // 薄いひし形の刃。芯を白く、外を青くする
    const leaf = (w: number, d: number, color: string, l: number) => {
      const g = new THREE.CylinderGeometry(w, w * 0.55, l, 4, 1).rotateY(Math.PI / 4).scale(d / w, 1, 1).translate(0, -l / 2, 0);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -l * 0.99) p.setXYZ(i, p.getX(i) * 0.1, p.getY(i), p.getZ(i) * 0.1 + w * 0.5);
      return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide }));
    };
    this.blade.add(leaf(0.46, 0.12, '#7fc4ff', LENGTH), leaf(0.24, 0.17, '#ffffff', LENGTH * 0.93));
    this.blade.traverse((o) => o.layers.set(ACTOR));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const index: number[] = [];
    for (let i = 0; i < MAX - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(index);
    this.sweep = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
    this.sweep.frustumCulled = false;
    this.sweep.layers.set(ACTOR);
    scene.add(this.sweep);
  }

  /** 溜める */
  ready(mech: Mech, stroke: Stroke) {
    this.from = this.state !== 'off' && mech.arms ? { arm: grabArm(mech.arms[this.side]), x: mech.upper.rotation.x, y: mech.upper.rotation.y } : null;
    this.state = 'ready';
    this.stroke = stroke;
    this.t = this.grown = 0;
  }
  /** 斬る。当たった瞬間に時間を止めるので、当たったときは刃が敵に届いた所から始める */
  strike(mech: Mech, hit: boolean) {
    if (this.state !== 'ready' || !mech.arms) return;
    this.state = 'swing';
    this.grown = 1;
    this.t = 0;
    if (hit) this.advance(mech, LOOK[this.stroke.move].swing * 0.5);
  }
  /** 術の刃を構えて、踏み込んでいる途中か */
  get waiting() {
    return this.state === 'ready' && this.stroke.wind === undefined;
  }
  clear() {
    this.state = 'off';
    this.trail = [];
    this.blade.visible = this.sweep.visible = false;
  }

  private pose(mech: Mech) {
    const { move, wind } = this.stroke;
    const look = LOOK[move];
    const swing = this.state === 'swing' ? Math.min(1, this.t / look.swing) : 0;
    const k = 1 - (1 - swing) ** 2;
    const back = Math.max(0, Math.min(1, (this.t - look.swing - HOLD) / BACK));
    const ready = Math.min(1, this.t / Math.min(0.2, wind ? wind * 0.8 : 0.09));
    const w = this.state === 'ready' ? ready * (2 - ready) : 1 - back * back * (3 - 2 * back);
    const { upper } = mech;
    const arm = mech.arms![this.side];
    if (this.state === 'ready' && this.from) {
      arm.shoulder.quaternion.copy(this.from.arm.shoulder);
      arm.fore.rotation.x = this.from.arm.elbow;
      arm.grip.quaternion.copy(this.from.arm.grip);
      upper.rotation.x = this.from.x;
      upper.rotation.y = this.from.y;
    }
    poseMove(arm, move, k, w);
    const out = this.side === 'R' ? -1 : 1;
    const mix = (a: [number, number]) => a[0] + (a[1] - a[0]) * k;
    upper.rotation.y += (mix(look.twist) * out - upper.rotation.y) * w;
    upper.rotation.x += (mix(look.lean) - upper.rotation.x) * w;
  }

  /** 振りを細かく進め、刃の通った跡を残す */
  private advance(mech: Mech, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.009));
    const { x, y, z } = mech.upper.rotation;
    const { swing } = LOOK[this.stroke.move];
    const [near, far] = this.stroke.span;
    for (let i = 0; i < n; i++) {
      this.t += dt / n;
      if (this.t > swing) continue;
      mech.upper.rotation.set(x, y, z);
      this.pose(mech);
      mech.root.updateWorldMatrix(true, true);
      const { fore } = mech.arms![this.side];
      this.trail.unshift({ a: fore.localToWorld(new THREE.Vector3(0, -near, 0)), b: fore.localToWorld(new THREE.Vector3(0, -far, 0)), age: (dt / n) * (n - 1 - i) });
    }
    mech.upper.rotation.set(x, y, z);
  }

  /** animateMech のあとに呼び、腕と上体を上書きする */
  update(mech: Mech, dt: number) {
    if (!mech.arms) return;
    for (const s of this.trail) s.age += dt;
    const { swing } = LOOK[this.stroke.move];
    if (this.state === 'swing') this.advance(mech, dt);
    else if (this.state === 'ready') {
      this.t += dt;
      this.grown = Math.min(1, this.grown + dt / 0.12);
      // 知らせが来なくても、溜めたまま固まらないようにする
      if (this.stroke.wind !== undefined && this.t > this.stroke.wind + 0.1) this.strike(mech, false);
    }
    this.trail = this.trail.filter((s) => s.age < TRAIL).slice(0, MAX);
    if (this.state === 'swing' && this.t > swing + HOLD + BACK) this.state = 'off';
    const on = this.state !== 'off';
    if (on) this.pose(mech);
    // 振り切ったら、術の刃は根元へ縮んで消える
    const gone = this.state === 'swing' ? Math.max(0, Math.min(1, (this.t - swing - HOLD * 0.6) / 0.12)) : 0;
    const size = this.grown * (1 - gone);
    this.blade.visible = on && !!this.stroke.art && size > 0.02;
    if (this.blade.visible) {
      const { fore } = mech.arms[this.side];
      if (this.blade.parent !== fore) fore.add(this.blade);
      this.blade.position.set(0, -1.6, 0);
      this.blade.scale.set(1, size, 1);
    }
    this.sweep.visible = this.trail.length > 1;
    if (this.sweep.visible) this.draw();
  }

  /** 古い所ほど細くする。半透明にせず、ドットの絵柄でも形が残るようにする */
  private draw() {
    const { trail, pos, col } = this;
    const [near, far] = TRAIL_COLOR[this.stroke.color];
    const p = new THREE.Vector3();
    trail.forEach((s, i) => {
      const k = s.age / TRAIL;
      p.lerpVectors(s.a, s.b, Math.min(0.99, 0.35 + k * 0.65)).toArray(pos, i * 6);
      s.b.toArray(pos, i * 6 + 3);
      // 振ったばかりの刃先は白く光る
      const w = (1 - k) ** 2;
      col.set(near, i * 6);
      col.set(far.map((c) => c + (1 - c) * w), i * 6 + 3);
    });
    const g = this.sweep.geometry;
    g.setDrawRange(0, (trail.length - 1) * 6);
    g.getAttribute('position').needsUpdate = g.getAttribute('color').needsUpdate = true;
  }
}

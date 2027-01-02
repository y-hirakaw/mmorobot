import * as THREE from 'three';
import { clawOf } from '../../core/arms/hook';
import { nestLeft } from '../../core/arms/swarm';
import { tieOf } from '../../core/arms/thread';
import { enemyDef, partPos, partRadius } from '../../core/enemy';
import type { Game } from '../../core/game';
import { pilotType } from '../../core/arts';
import type { Vec3 } from '../../core/math';
import type { Mech } from '../mechModel';
import { ACTOR, asActor } from '../layers';
import { SCALE } from '../machine';
import { spread } from './shapes';
import { worksOf, type Duty } from './work';

/** 鎖。環の間隔と、描く数の上限。長く伸びたら間隔を広げる */
const CHAIN = { gap: 1.5, most: 52, sag: 0.9 };
/** 飛んでいる爪を、手にあるときの何倍で見せるか */
const FLY = 1.35;
/** 糸。区切りの数、よりの数、画面での太さ（ドットに届く下限を、距離に掛ける） */
const LINE = { cuts: 26, thick: 0.1, far: 0.0036, twist: 5, wide: 0.24 };

/** 使い方の違う武器の、機体の外に出る物（飛んでいる爪と鎖、結んだ糸）と、武器の動く部品 */
export class ArmsView {
  private mech: Mech | null = null;
  private works: ReturnType<typeof worksOf> = [];
  private head: THREE.Object3D | null = null;
  private flying: THREE.Object3D | null = null;
  private readonly chain: THREE.InstancedMesh;
  private readonly strands: THREE.Mesh[];
  private readonly lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  private readonly beads: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly o = new THREE.Object3D();
  private gone = 0;
  private bitten = 0;
  /** 伝わったばかりの光の粒。k は糸の上の進み具合（0〜1） */
  private pulses: { k: number; way: 1 | -1; size: number }[] = [];
  /** 糸の張り。結んだ瞬間に大きくふるえ、しだいに止まる */
  private pluck = 0;
  private time = 0;

  constructor(private readonly scene: THREE.Scene) {
    // 環1つ。前後に長い輪
    const link = new THREE.TorusGeometry(0.34, 0.11, 4, 6).scale(0.8, 1.75, 1).rotateX(Math.PI / 2);
    this.chain = new THREE.InstancedMesh(link, new THREE.MeshToonMaterial(), CHAIN.most);
    // 明るい環と暗い環を交互にして、離れても切れ目が見えるようにする
    for (let i = 0; i < CHAIN.most; i++) this.chain.setColorAt(i, new THREE.Color(i % 2 ? '#1d2125' : '#747d85'));
    this.beads = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), this.lineMat, 12);
    this.strands = [0, 1].map(() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((LINE.cuts + 1) * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const index: number[] = [];
      for (let i = 0; i < LINE.cuts; i++) for (let k = 0; k < 4; k++) {
        const [a, b] = [i * 4 + k, i * 4 + ((k + 1) % 4)];
        index.push(a, b, a + 4, b, b + 4, a + 4);
      }
      g.setIndex(index);
      return new THREE.Mesh(g, this.lineMat);
    });
    this.lineMat.side = THREE.DoubleSide;
    for (const m of [this.chain, this.beads, ...this.strands]) {
      m.frustumCulled = false;
      m.visible = false;
      m.layers.set(ACTOR);
      scene.add(m);
    }
  }

  /** 糸をダメージが走る */
  pass(fromA: boolean, amount: number) {
    if (this.pulses.length < 12) this.pulses.push({ k: 0, way: fromA ? 1 : -1, size: Math.min(1.5, 0.7 + amount / 260) });
  }
  tug() { this.pluck = 1; }
  bite() { this.bitten = 0.12; }

  update(dt: number, g: Game, mech: Mech, camera: THREE.Camera) {
    this.time += dt;
    if (mech !== this.mech) this.take(mech);
    const claw = clawOf(g);
    const gone = claw ? claw.gone : 0;
    const duty: Duty = { dt, tight: g.tight, out: !!claw, feed: dt > 0 && claw ? (claw.how === 'fly' ? 14 : -22) : 0, open: nestLeft(g) > 0, tied: !!tieOf(g) };
    this.gone = gone;
    for (const w of this.works) w(duty);
    this.drawClaw(g, dt);
    this.drawTie(g, camera, dt);
  }

  private take(mech: Mech) {
    this.mech = mech;
    this.works = worksOf(mech.root);
    if (this.flying) this.scene.remove(this.flying);
    this.head = mech.root.getObjectByName('claw-head') ?? null;
    this.flying = this.head ? asActor(this.head.clone(true)) : null;
    if (!this.flying) return;
    this.flying.name = '';
    this.flying.scale.setScalar(SCALE * FLY);
    this.flying.visible = false;
    this.scene.add(this.flying);
  }

  private drawClaw(g: Game, dt: number) {
    const c = clawOf(g);
    const { head, flying, chain } = this;
    this.bitten = Math.max(0, this.bitten - dt);
    if (head) head.visible = !c;
    if (flying) flying.visible = !!c && g.player.down <= 0;
    chain.visible = !!c && !!head && g.player.down <= 0;
    if (!c || !head || !flying) return;
    const from = head.parent!.localToWorld(new THREE.Vector3(0, 0, 0.55));
    const to = new THREE.Vector3(c.pos.x, c.pos.y, c.pos.z);
    const dir = to.clone().sub(from);
    const long = dir.length() || 1;
    dir.divideScalar(long);
    // 刺さった所の手前に置き、指で挟んで見せる
    const e = c.enemy === null ? null : g.enemies[c.enemy];
    const deep = e && c.how !== 'fly' ? Math.min(long * 0.4, partRadius(e, c.part) * 0.7) + 1.4 : 1.2;
    flying.position.copy(to).addScaledVector(dir, -deep);
    flying.lookAt(to.clone().addScaledVector(dir, 9));
    spread(flying, c.how === 'fly' ? Math.min(1, this.gone / 9) : c.how === 'back' ? 0.35 : this.bitten > 0 ? 0.5 : 0.12);
    const end = flying.position;
    const span = end.distanceTo(from);
    const n = Math.min(CHAIN.most, Math.max(1, Math.floor(span / CHAIN.gap)));
    // 飛ぶ間と戻る間は、たるんで波打つ。引いている間はぴんと張る
    const slack = c.how === 'fly' ? 1 : c.how === 'back' ? 1.3 : 0;
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const bow = Math.sin(Math.PI * t) * slack;
      const at = this.o.position.lerpVectors(from, end, t);
      at.y += (Math.sin(t * 9 - this.time * 40) * 0.1 - CHAIN.sag * 0.4) * bow;
      at.addScaledVector(side, Math.sin(t * 7 + this.time * 33) * 0.12 * bow);
      this.o.lookAt(at.x + dir.x, at.y + dir.y, at.z + dir.z);
      this.o.rotateZ(i % 2 ? Math.PI / 2 : 0);
      this.o.scale.set(1, 1, Math.max(1, span / n / CHAIN.gap));
      this.o.updateMatrix();
      chain.setMatrixAt(i, this.o.matrix);
    }
    chain.count = n;
    chain.instanceMatrix.needsUpdate = true;
  }

  /** 糸の端。部位の面の、相手に近い側に留める */
  private knot(g: Game, end: { enemy: number; part: 'core' | 'head' | 'armR' | 'armL' | 'legs' }, to: Vec3, face = false): THREE.Vector3 {
    const e = g.enemies[end.enemy];
    const at = partPos(e, end.part);
    const v = new THREE.Vector3(to.x - at.x, to.y - at.y, to.z - at.z);
    return v.setLength(Math.min(partRadius(e, end.part) * (face ? 1.15 : 0.75), v.length() * 0.4)).add(new THREE.Vector3(at.x, at.y, at.z));
  }

  private drawTie(g: Game, camera: THREE.Camera, dt: number) {
    const t = tieOf(g);
    const ok = !!t && !!g.enemies[t.a.enemy] && !!g.enemies[t.b.enemy];
    for (const s of this.strands) s.visible = ok;
    this.beads.visible = ok;
    this.pluck *= Math.exp(-dt * 5);
    if (!ok) return void (this.pulses = []);
    this.lineMat.color.set(pilotType(g.inv.type).glow);
    const [pa, pb] = [partPos(g.enemies[t!.a.enemy], t!.a.part), partPos(g.enemies[t!.b.enemy], t!.b.part)];
    const same = t!.a.enemy === t!.b.enemy;
    const eye = camera.getWorldPosition(new THREE.Vector3());
    // 同じ敵の中で結ぶときは、部位と胴の、こちらを向いた面に留める
    const a = this.knot(g, t!.a, same ? eye : pb, same);
    const b = this.knot(g, t!.b, same ? eye : pa, same);
    const long = a.distanceTo(b) || 1;
    const mid = a.clone().lerp(b, 0.5);
    // 同じ敵の中で結ぶときは、体に埋もれないよう、手前の上へ弧を描かせる
    const bow = new THREE.Vector3();
    if (same) {
      const c = g.enemies[t!.a.enemy];
      const size = enemyDef(c).radius * enemyDef(c).scale;
      bow.set(eye.x - mid.x, 0, eye.z - mid.z).normalize().multiplyScalar(size * 0.5);
      bow.y += size * 0.9 + long * 0.35;
    } else bow.y = Math.min(5, long * 0.24);
    const along = b.clone().sub(a).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const across = new THREE.Vector3().crossVectors(along, up).normalize();
    const lift = new THREE.Vector3().crossVectors(across, along);
    /** 糸の上の点。k は 0 で a、1 で b */
    const on = (k: number, out: THREE.Vector3) => {
      const s = 4 * k * (1 - k);
      out.lerpVectors(a, b, k).addScaledVector(bow, s);
      return out.addScaledVector(lift, Math.sin(k * 9 - this.time * 60) * 0.25 * this.pluck * s);
    };
    // 終わりが近いと、細くなって切れかけて見える
    const fade = Math.min(1, t!.left / 0.8) * (t!.left < 1.2 && Math.sin(this.time * 44) > 0.4 ? 0.5 : 1);
    const p = new THREE.Vector3();
    this.strands.forEach((s, j) => {
      const pos = s.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i <= LINE.cuts; i++) {
        const k = i / LINE.cuts;
        on(k, p);
        const turn = k * long * 0.5 + this.time * LINE.twist + j * Math.PI;
        const wide = LINE.wide * Math.sin(Math.PI * k) ** 0.5;
        p.addScaledVector(across, Math.cos(turn) * wide).addScaledVector(lift, Math.sin(turn) * wide);
        const r = Math.max(LINE.thick, p.distanceTo(eye) * LINE.far) * fade;
        for (let q = 0; q < 4; q++) {
          const c = (q / 4) * Math.PI * 2;
          pos.setXYZ(i * 4 + q, p.x + (across.x * Math.cos(c) + lift.x * Math.sin(c)) * r, p.y + (across.y * Math.cos(c) + lift.y * Math.sin(c)) * r, p.z + (across.z * Math.cos(c) + lift.z * Math.sin(c)) * r);
        }
      }
      pos.needsUpdate = true;
    });
    // 両端の結び目と、走る光
    this.pulses = this.pulses.filter((q) => (q.k += dt * 4.2) < 1);
    const end = same ? 0.62 : 0.46;
    const dots = [{ k: 0, s: end }, { k: 1, s: end }, ...this.pulses.map((q) => ({ k: q.way > 0 ? q.k : 1 - q.k, s: 0.62 * q.size }))].slice(0, 12);
    dots.forEach((d, i) => {
      on(d.k, p);
      const s = Math.max(d.s, p.distanceTo(eye) * 0.011 * (d.s / 0.5));
      this.beads.setMatrixAt(i, this.m.makeRotationY(this.time * 3).scale(new THREE.Vector3(s, s, s)).setPosition(p));
    });
    this.beads.count = dots.length;
    this.beads.instanceMatrix.needsUpdate = true;
  }
}

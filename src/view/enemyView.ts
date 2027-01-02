import * as THREE from 'three';
import { alive, chargeTime, isBig, enemyDef, PART_IDS, partPos, partRadius, partRatio, type Enemy, type PartId } from '../core/enemy';
import { damp, makeRng, wrapAngle, type Vec3 } from '../core/math';
import { dispose, type Debris } from './debris';
import type { Effects } from './effects';
import type { Crushed } from './crushed';
import type { Halves } from './halves';
import { buildMech, type Mech } from './mechModel';
import { asActor } from './layers';
import { animateMech } from './mechMotion';
import { Wounds, woundSize } from './wounds';
import { box, solid, toon } from './shapes';
import { dress } from './encrust';
import { Pressure } from './crumple';

/** 霧で見えなくなる距離。これより遠い敵は描かない */
const FAR = 235;
const hasMesh = (o: THREE.Object3D) => {
  let found = false;
  o.traverse((c) => (found ||= c instanceof THREE.Mesh));
  return found;
};

const WHITE = new THREE.Color('#ffffff');
const SCORCH = new THREE.Color('#5a4a40');
const HOT = new THREE.Color('#ff5a1f');
const COLD = new THREE.Color('#dff8ff');
const AIM = new THREE.Color('#ff7a2b');
const stumpMat = toon();
const hotMat = new THREE.MeshBasicMaterial({ color: '#ff8a3a' });
const tmp = new THREE.Vector3();

/** 敵1体の見た目。傷み、脱落、断面をここで表す */
/** 圧し縮められた物が、塊へ詰まりきるまでの秒数 */
export const PACK = 0.36;
/** 初めから外れている外装の割合 */
const WORN = 0.12;

export class EnemyView {
  /** 当たった部位の光の強さ（0〜1）と、材質に足す手入れ。上位タイプが乗っている間は光を弱める */
  static glare = 1;
  static tune: ((m: THREE.Material) => void) | null = null;
  /** ひしゃげる体にする。ミカボシが乗っている間だけ。ほかの人の敵の描き方は変えない */
  static soft = false;
  pressure: Pressure | null = null;
  mech!: Mech;
  private get scale() {
    return enemyDef(this.enemy).scale;
  }
  private readonly flash = Object.fromEntries(PART_IDS.map((p) => [p, 0])) as Record<PartId, number>;
  private stumps: { obj: THREE.Object3D; next: number }[] = [];
  private readonly tint = new THREE.Color();
  private sag = 0;
  /** 重い一発でのけぞる傾きと、その勢い */
  private readonly reel = { x: 0, z: 0, vx: 0, vz: 0 };
  /** 傷口から火花を噴き続ける残り秒数 */
  private gush = 0;
  /** 床へ沈んでいく残り秒数と、かかる秒数 */
  private going = { left: 0, time: 1 };
  private wounds!: Wounds;
  private seen = {} as Record<PartId, number>;
  /** このコマに弾で受けた部位。弾によらない傷みと分けるため */
  private readonly shot = new Set<PartId>();

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects, private readonly debris: Debris, readonly enemy: Enemy) {
    this.reset();
  }

  dispose() {
    this.scene.remove(this.mech.root);
    dispose(this.mech.root);
  }

  reset() {
    if (this.mech) {
      this.scene.remove(this.mech.root);
      dispose(this.mech.root);
    }
    this.mech = buildMech(enemyDef(this.enemy).look);
    this.mech.begin?.((p) => alive(this.enemy, p));
    // 同じ型でも、日焼け、大きさ、外れた外装を1体ずつ変える
    const rng = makeRng(this.enemy.id * 7919 + this.enemy.group * 131 + 5);
    this.mech.root.scale.setScalar(this.scale * (0.96 + rng() * 0.08));
    this.tint.setHSL(0.02 + rng() * 0.13, 0.1 + rng() * 0.28, 0.74 + rng() * 0.22);
    const { same } = enemyDef(this.enemy).look;
    if (same) {
      this.mech.root.scale.setScalar(this.scale);
      this.tint.set('#ffffff');
    } else for (const list of Object.values(this.mech.plates)) for (const m of list) if (rng() < WORN && !m.userData.keep) m.removeFromParent();
    const { kin: of } = this.enemy.power;
    dress(this.mech, this.enemy, rng);
    if (of && !same) this.tint.setHSL(0.1, 0.06, 0.9 + rng() * 0.1);
    this.mech.root.rotation.order = 'YXZ';
    this.stumps = [];
    this.sag = this.gush = this.going.left = 0;
    Object.assign(this.reel, { x: 0, z: 0, vx: 0, vz: 0 });
    this.wounds = new Wounds(this.mech.root);
    this.seen = { ...this.enemy.parts };
    if (EnemyView.tune) for (const m of Object.values(this.mech.materials)) EnemyView.tune(m);
    this.pressure = EnemyView.soft ? new Pressure(this.mech.materials, this.mech.glow, this.enemy.id, this.mech.root) : null;
    this.scene.add(asActor(this.mech.root));
  }

  /** 床へ沈んで消える */
  sink(time: number) {
    this.going = { left: time, time };
  }

  /** 傷の大きさ。硬い土地では1発の数字も大きいので、硬さで割ってから決める。割らないと、数発で装甲が無くなって形が読めない */
  private holeOf(damage: number) {
    return woundSize(damage / Math.max(1, (this.enemy.power.hp ?? 1) / 3)) * Math.min(1, this.scale + 0.15);
  }

  /** 弾が当たった所に穴を開け、欠片を飛ばす */
  wound(part: PartId, pos: Vec3, dir: Vec3, damage: number) {
    this.shot.add(part);
    const size = this.holeOf(damage);
    const at = this.wounds.strike(pos, dir, size, this.mech.parts[part]) ?? this.wounds.strike(pos, dir, size);
    const big = size > 0.45;
    if (at && (big || Math.random() < 0.3)) this.debris.chips(at, dir, this.mech.spec.colors.main, big ? 6 : 1, Math.max(0.4, size * 1.1));
    if (!at || !big) return;
    this.fx.spill(at, dir, 14);
    this.gush = Math.max(this.gush, 0.9);
    // 機体から見た弾の向きへ、上体を持っていかれる
    const { yaw } = this.enemy;
    const k = Math.min(7, 2.4 + damage / 90) / Math.max(1, this.scale);
    this.reel.vx += (dir.x * Math.sin(yaw) + dir.z * Math.cos(yaw)) * k;
    this.reel.vz -= (dir.x * Math.cos(yaw) - dir.z * Math.sin(yaw)) * k;
  }

  /** 爆発や術など、弾によらないダメージで体のあちこちが傷む */
  private batter() {
    const now = this.enemy.parts;
    for (const id of PART_IDS) {
      const lost = (this.seen[id] ?? 0) - now[id];
      if (lost > 25 && now[id] > 0 && !this.shot.has(id)) {
        const list = this.wounds.batter(Math.min(6, 2 + Math.round(lost / 80)), Math.min(0.8, this.holeOf(lost * 0.5)), this.mech.parts[id]);
        list.slice(0, 3).forEach((p) => this.debris.chips(p, { x: 0, y: -1, z: 0 }, this.mech.spec.colors.main, 1, 0.6));
      }
      this.seen[id] = now[id];
    }
    this.shot.clear();
  }

  /** 欠片を飛ばさずに、傷だけを付ける */
  scar(n: number) {
    this.wounds.batter(n, 0.55 * Math.min(1.5, this.scale));
  }

  /** このコマにその部位が受けた分では、傷を足さない */
  spare(part: PartId) {
    this.shot.add(part);
  }

  hit(part: PartId, heavy: boolean) {
    this.flash[part] = Math.max(this.flash[part], heavy ? 1 : 0.45);
    if (heavy) this.mech.crouchVel += 3;
  }

  /** 傷みが進んだら外装を剥がす。into を渡すと、飛ばさずに外して、あった所を知らせる */
  shed(part: PartId, stage: number, dir: Vec3, into?: (at: Vec3) => void) {
    const all = this.mech.plates[part];
    const n = all.length;
    for (const m of all.slice(Math.ceil((n * (stage - 1)) / 2), Math.ceil((n * stage) / 2))) {
      if (!m.parent) continue;
      m.getWorldPosition(tmp);
      if (into) {
        m.removeFromParent();
        into({ x: tmp.x, y: tmp.y, z: tmp.z });
        continue;
      }
      this.fx.hit({ ...tmp }, dir, true);
      this.debris.throw(m, { x: dir.x * 8 + this.r(9), y: 11 + Math.random() * 9, z: dir.z * 8 + this.r(9) }, 9, 0.7, 18);
    }
  }

  /** 羽などの飾りだけを残して、脚と腰と右肩の外装もはがす */
  strip() {
    const { legR, legL, parts } = this.mech;
    for (const o of [legR.thigh, legR.shin, legL.thigh, legL.shin, parts.armR]) for (const p of this.wounds.batter(7, 0.85 * this.scale, o).slice(0, 2)) this.debris.chips(p, { x: 0, y: 1, z: 0 }, this.mech.spec.colors.main, 2, 0.8);
  }

  private r(a: number) {
    return (Math.random() - 0.5) * 2 * a;
  }

  /** むき出しの骨組みと配線。火花を散らし続ける */
  private stump(parent: THREE.Object3D, x: number, y: number, z: number, side: number, size = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(size);
    const { same, colors } = enemyDef(this.enemy).look;
    // 型のそろった機械は、切り口も自分の色だけ。錆も、人が見分けるための色の線も無い
    g.add(solid(same ? [
      box(colors.dark, 0.8, 0.8, 0.8, 0, 0, 0, 0.8),
      ...[-0.25, 0, 0.25].map((z) => box(colors.frame, 0.7, 0.5, 0.1, side * 0.35, 0, z)),
    ] : [
      box('#1a1614', 0.8, 0.8, 0.8, 0, 0, 0, 0.7),
      box('#4a3c33', 0.9, 0.22, 0.25, side * 0.4, 0.15, 0.2),
      box('#4a3c33', 0.6, 0.18, 0.2, side * 0.35, -0.2, -0.2),
      box('#b5452a', 0.12, 1.0, 0.12, side * 0.55, -0.55, 0.12),
      box('#c9a23a', 0.1, 0.75, 0.1, side * 0.45, -0.45, -0.18),
    ], stumpMat));
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.45), hotMat);
    core.position.x = side * 0.32;
    g.add(core);
    parent.add(asActor(g));
    this.stumps.push({ obj: g, next: 0 });
  }

  break(part: PartId, dir: Vec3) {
    const m = this.mech;
    const yaw = this.enemy.yaw;
    const [, th] = m.spec.torso;
    const side = part === 'armR' ? -1 : 1;
    // 機体の外側へ、弾の向きも乗せて飛ばす
    const out = { x: Math.cos(yaw) * side, z: -Math.sin(yaw) * side };
    const obj = part === 'legs' ? m.legL.thigh : m.parts[part];
    const at = m.stumps?.[part];
    obj.getWorldPosition(tmp);
    this.fx.burst({ ...tmp }, dir, 1.3 * Math.sqrt(this.scale));
    this.fx.spill({ ...tmp }, dir, 34);
    this.debris.chips({ ...tmp }, dir, m.spec.colors.main, 9, 0.9 * Math.min(1.6, this.scale));
    this.wounds.batter(5, 0.75 * Math.min(1.5, this.scale));
    this.gush = 1.8;
    this.reel.vx += 3 * (Math.random() < 0.5 ? -1 : 1);
    this.reel.vz += side * 4;
    if (part === 'legs') {
      this.debris.throw(obj, { x: out.x * 9 + dir.x * 6, y: 9, z: out.z * 9 + dir.z * 6 }, 5, 7);
      this.stump(m.parts.legs, ...(at ?? [m.spec.hipWidth, 0, 0] as const), 1);
      this.sag = m.kneels ? 0 : 1;
    } else if (part === 'head') {
      this.debris.throw(obj, { x: dir.x * 13 + this.r(4), y: 19, z: dir.z * 13 + this.r(4) }, 11, 5);
      this.stump(m.upper, ...(at ?? [0, th * 1.05, 0.1] as const), 0, m.stumpSize?.head);
    } else {
      this.debris.throw(obj, { x: out.x * 11 + dir.x * 8, y: 14, z: out.z * 11 + dir.z * 8 }, 6, 9);
      this.stump(m.upper, ...(at ?? [side * m.spec.shoulderWidth * 0.75, th * 0.8, 0] as const), side, m.stumpSize?.[part]);
    }
    m.crouchVel += 9;
  }

  /** 胴体が尽きた。残っている部品もばらばらにする */
  explode() {
    const m = this.mech;
    m.parts.core.getWorldPosition(tmp);
    const c = { x: tmp.x, y: tmp.y + 1.5, z: tmp.z };
    this.fx.burst(c, { x: 0, y: 1, z: 0 }, !isBig(this.enemy) ? 0.55 : 2.1 * Math.min(this.scale, 1.8));
    this.fx.ring({ x: c.x, y: this.enemy.pos.y, z: c.z }, Math.round(34 * this.scale), 26 * this.scale, 3.4);
    const pieces: THREE.Object3D[] = [];
    for (const id of PART_IDS) for (const p of m.plates[id]) if (this.attached(p)) pieces.push(p);
    for (const o of [m.parts.head, m.parts.armR, m.parts.armL, m.legL.thigh, m.legR.thigh, ...(m.limbs ?? []), m.parts.core]) {
      if (this.attached(o) && hasMesh(o)) pieces.push(o);
    }
    for (const o of pieces) {
      const torso = o === m.parts.core;
      this.debris.throw(o, { x: this.r(torso ? 3 : 17), y: torso ? 7 : 10 + Math.random() * 16, z: this.r(torso ? 3 : 17) }, torso ? 1.6 : 8, (torso ? 20 : 4 + Math.random() * 5) * Math.min(1, this.scale), !isBig(this.enemy) ? 14 : 26);
    }
    this.stumps = [];
    m.root.visible = false;
  }

  /** 縮地で斬られて倒れた。上下に分かれる */
  bisect(dir: Vec3, tilt: number, halves: Halves, floor: number) {
    const m = this.mech;
    m.root.visible = true;
    m.parts.core.getWorldPosition(tmp);
    const at = { x: tmp.x, y: tmp.y + 1.1 * this.scale, z: tmp.z };
    halves.cut(m.root, at, dir, tilt, floor, this.scale);
    this.fx.spill(at, dir, 26);
    this.stumps = [];
    m.root.visible = false;
  }

  /** 叩き潰されて倒れた */
  flatten(dir: Vec3, flat: boolean, crushed: Crushed, floor: number) {
    const m = this.mech;
    m.root.visible = true;
    crushed.smash(m.root, { x: this.enemy.pos.x, y: floor, z: this.enemy.pos.z }, dir, flat, this.scale);
    this.stumps = [];
    m.root.visible = false;
  }

  /** 圧し縮められて、もげた。飛ばさずに、その場で塊へ詰める。塊になる所を返す */
  crush(part: PartId, ball: number): Vec3 {
    const m = this.mech;
    const [, th] = m.spec.torso;
    const obj = part === 'legs' ? m.legL.thigh : m.parts[part];
    obj.updateWorldMatrix(true, true);
    const at = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
    const side = part === 'armR' ? -1 : part === 'head' ? 0 : 1;
    const stump = m.stumps?.[part];
    // 脚は左右で同じ材質なので、片方だけを縮められない。すぐ外して、塊だけを見せる
    if (part === 'legs') obj.removeFromParent();
    else this.pressure!.pack(part, at, ball, PACK, () => obj.removeFromParent());
    if (part === 'legs') {
      this.stump(m.parts.legs, ...(stump ?? [m.spec.hipWidth, 0, 0] as const), 1);
      this.sag = m.kneels ? 0 : 1;
    } else this.stump(m.upper, ...(stump ?? (part === 'head' ? [0, th * 1.05, 0.1] as const : [side * m.spec.shoulderWidth * 0.75, th * 0.8, 0] as const)), side, m.stumpSize?.[part]);
    this.gush = 1;
    m.crouchVel += 9;
    return at;
  }
  /** 狙った部位だけを、その場で潰す。to は潰れ具合 */
  grip(part: PartId, to: number) {
    this.pressure?.grip(partPos(this.enemy, part), partRadius(this.enemy, part) * 2.2, to);
  }
  /** 体ごと、1つの塊へ詰める */
  collapse(ball: number): Vec3 {
    const e = this.enemy;
    const at = { x: e.pos.x, y: e.pos.y + 4.2 * this.scale, z: e.pos.z };
    for (const s of this.stumps) s.obj.visible = false;
    this.stumps = [];
    this.mech.root.visible = true;
    this.pressure!.pack('core', at, ball, PACK, () => { this.mech.root.visible = false; });
    return at;
  }

  private attached(o: THREE.Object3D) {
    let p: THREE.Object3D | null = o;
    while (p && p !== this.mech.root) p = p.parent;
    return p === this.mech.root;
  }

  update(dt: number, time: number, aimed: PartId | null, playerPos: Vec3): boolean {
    const e = this.enemy;
    const m = this.mech;
    this.pressure?.update(dt, e.pos, enemyDef(e).radius * this.scale, 4.2 * this.scale);
    if (e.mode === 'dead' && !e.aside) {
      if (this.pressure?.folding) return false;
      // 倒したあとに部屋へ入り直したときも、立ったままの姿を残さない
      this.going.left = Math.max(0, this.going.left - dt);
      m.root.visible = this.going.left > 0;
      const k = 1 - this.going.left / this.going.time;
      if (m.root.visible) m.root.position.y = -k * k * 16;
      return false;
    }
    if (e.arrive > 0 && !enemyDef(e).look.same && Math.hypot(playerPos.x - e.pos.x, playerPos.z - e.pos.z) < FAR) {
      // 足元から噴射して降りてくる
      const k = Math.min(1, e.arrive * 1.6);
      for (let i = 0; i < 2; i++) this.fx.sparks.emit({ x: e.pos.x + this.r(this.scale), y: e.pos.y + 0.5, z: e.pos.z + this.r(this.scale), vx: this.r(2), vy: -18 - 22 * k, vz: this.r(2), size: (0.9 + Math.random() * 0.6) * this.scale, grow: 0.2, life: 0.12 + 0.16 * k, color: i ? '#ffb45a' : '#fff0c0' });
    }
    this.batter();
    this.wounds.update(dt);
    const s = Math.sin(e.yaw);
    const c = Math.cos(e.yaw);
    m.root.position.set(e.pos.x, e.pos.y, e.pos.z);
    m.root.rotation.y = e.yaw;
    const d = Math.hypot(playerPos.x - e.pos.x, playerPos.z - e.pos.z);
    m.root.visible = d < FAR;
    if (!m.root.visible) return false;
    const legs = !enemyDef(e).parts.legs || alive(e, 'legs');
    const stepped = animateMech(m, {
      forward: e.vel.x * s + e.vel.z * c,
      right: -e.vel.x * c + e.vel.z * s,
      walkSpeed: enemyDef(e).move.speed,
      grounded: e.alt < 0.3 && e.air < 0.3 && e.arrive <= 0,
      boosting: false,
      scale: this.scale,
      pitch: e.mode === 'fight' ? Math.atan2(playerPos.y, d) : 0,
      bearing: e.mode === 'fight' ? wrapAngle(Math.atan2(playerPos.x - e.pos.x, playerPos.z - e.pos.z) - e.yaw) : 0,
    }, dt);
    if (e.air > 0.3) {
      // 宙でもがく
      m.root.rotation.x = Math.sin(time * 2.3 + e.id) * 0.3 - 0.15;
      m.root.rotation.z = Math.cos(time * 1.7 + e.id) * 0.35;
    }
    if (this.sag > 0) {
      // 片脚で傾いて、引きずりながら動く
      m.root.rotation.z = -0.2 + Math.sin(time * 3) * 0.03;
      m.parts.legs.position.y -= 1.1;
      m.upper.position.y -= 1.1;
    }

    const q = this.reel;
    q.vx += (-q.x * 70 - q.vx * 9) * dt;
    q.vz += (-q.z * 70 - q.vz * 9) * dt;
    q.x = Math.max(-0.5, Math.min(0.5, q.x + q.vx * dt));
    q.z = Math.max(-0.5, Math.min(0.5, q.z + q.vz * dt));
    m.upper.rotation.x = q.x;
    m.upper.rotation.z = q.z;
    if (this.gush > 0) {
      this.gush -= dt;
      const p = this.wounds.vent();
      if (p) for (let i = 0; i < 3; i++) this.fx.sparks.emit({ x: p.x, y: p.y, z: p.z, vx: this.r(9), vy: 3 + Math.random() * 9, vz: this.r(9), size: 0.34, grow: 0.3, life: 0.45, color: i ? '#ffb347' : '#fff6d8', gravity: 32 });
    }

    // 傷んだ腕と頭は、力が抜けて垂れる
    if (!enemyDef(e).look.same) for (const id of ['armR', 'armL', 'head'] as const) {
      const bad = alive(e, id) ? Math.max(0, 0.5 - partRatio(e, id)) * 2 : 0;
      if (!bad) continue;
      const side = id === 'armR' ? -1 : id === 'armL' ? 1 : 0.6;
      m.parts[id].rotation.x += bad * (0.3 + Math.sin(time * 7 + e.id) * 0.06);
      m.parts[id].rotation.z = side * bad * (0.26 + Math.sin(time * 5 + e.id) * 0.05);
    }

    // 雷で狂った部位は、放電しながら引きつる
    for (const id of PART_IDS) {
      if (e.glitch[id] <= 0) continue;
      const o = m.parts[id];
      if (id !== 'core') o.rotation.z += Math.sin(time * 47 + e.id) * 0.09 * (Math.random() < 0.6 ? 1 : 0);
      if (Math.random() < dt * 26) {
        o.getWorldPosition(tmp);
        const y = id === 'legs' ? -1.6 : 0.4;
        this.fx.sparks.emit({ x: tmp.x + this.r(1.5 * this.scale), y: tmp.y + (y + this.r(1.2)) * this.scale, z: tmp.z + this.r(1.5 * this.scale), vx: this.r(7), vy: this.r(8), vz: this.r(7), size: 0.55, grow: 0.1, life: 0.1 + Math.random() * 0.12, color: Math.random() < 0.6 ? '#fff27a' : '#ffffff' });
      }
    }

    for (const id of PART_IDS) {
      const hot = e.heat[id] > 0;
      if ((!hot && e.chill[id] <= 0) || Math.random() > dt * 9) continue;
      m.parts[id].getWorldPosition(tmp);
      const y = id === 'legs' ? -1.4 : 0.5;
      this.fx.sparks.emit({ x: tmp.x + this.r(1.6 * this.scale), y: tmp.y + (y + this.r(1)) * this.scale, z: tmp.z + this.r(1.6 * this.scale), vx: this.r(1.5), vy: hot ? 7 : -3, vz: this.r(1.5), size: hot ? 0.9 : 0.55, grow: 0.2, life: 0.5, color: hot ? '#ff8a3c' : '#d6f7ff' });
    }

    // 看破、剥離、鈍化は、緑の光が体にまとわりつく
    const weak = (e.mark > 0 ? 1 : 0) + (e.bare > 0 ? 1 : 0) + (e.dull > 0 ? 1 : 0);
    if (weak && Math.random() < dt * 12 * weak) this.fx.sparks.emit({ x: e.pos.x + this.r(2.4 * this.scale), y: e.pos.y + (e.dull > 0 ? 1 : 3 + Math.random() * 5) * this.scale, z: e.pos.z + this.r(2.4 * this.scale), vx: this.r(2), vy: e.bare > 0 ? -5 : 3, vz: this.r(2), size: 0.7, grow: 0.2, life: 0.4, color: '#8ff08a' });

    // 溜めている間は砲腕が明るくなる
    for (const id of PART_IDS) {
      this.flash[id] *= 1 - damp(14, dt);
      const wear = enemyDef(e).parts[id] ? 1 - partRatio(e, id) : 0;
      const mat = m.materials[id];
      mat.color.copy(this.tint).lerp(SCORCH, wear * (EnemyView.soft ? 0.4 : 0.75));
      // 熱い所は赤く、冷えた所は白く霜が付く
      if (e.heat[id] > 0) mat.color.lerp(HOT, 0.6);
      else if (e.chill[id] > 0) mat.color.lerp(COLD, 0.7);
      mat.emissive.copy(AIM);
      let glow = id === aimed ? 0.16 + Math.sin(time * 9) * 0.08 : 0;
      if (id === 'armR' && e.charge > 0) glow = 0.25 + 0.75 * (1 - e.charge / chargeTime(e));
      mat.emissiveIntensity = glow;
      if (this.flash[id] > 0.02) {
        mat.emissive.lerp(WHITE, this.flash[id]);
        mat.emissiveIntensity = Math.max(glow, this.flash[id] * 0.9 * EnemyView.glare);
      }
      // 傷んだ部位は煙を出す
      if (alive(e, id) && wear > 0.5 && Math.random() < dt * 9 * wear) {
        m.parts[id].getWorldPosition(tmp);
        this.fx.puffs(tmp, 1, 0.8, 0.8, '#4a4541', 1);
      }
    }
    for (const st of this.stumps) {
      st.next -= dt;
      if (st.next > 0) continue;
      st.next = 0.1 + Math.random() * 0.5;
      st.obj.getWorldPosition(tmp);
      this.fx.puffs(tmp, 1, 1, 0.9, '#2e2b29', 1.4);
      for (let i = 0; i < 6; i++) {
        this.fx.sparks.emit({ x: tmp.x, y: tmp.y, z: tmp.z, vx: this.r(8), vy: this.r(6) + 3, vz: this.r(8), size: 0.28, grow: 0.3, life: 0.4, color: '#9fe8ff', gravity: 30 });
      }
    }
    return stepped && legs;
  }
}

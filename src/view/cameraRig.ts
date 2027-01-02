import * as THREE from 'three';
import playerCfg from '../data/player.json';
import { clamp, damp, wrapAngle } from '../core/math';
import type { Player } from '../core/player';
import { ACTOR, GLOW, MAIN_ONLY, maskOf } from './layers';
import { box, solid, toon, tube } from './shapes';

/** 縦持ちで確保する横の画角（度） */
const PORTRAIT_WIDTH = 52;

/** 揺れ全体の強さ */
const SHAKE_GAIN = 1.05;
/** 小さな揺れが重なったときの上限 */
const SHAKE_STACK_MAX = 0.42;

export type ViewMode = 'chase' | 'cockpit';

/** 背後と操縦席の2つの視点。揺れとFOVの変化もここで足す */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  mode: ViewMode = 'chase';
  private readonly cockpit = new THREE.Group();
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private dip = 0;
  private dipVel = 0;
  private trauma = 0;
  private shakeTime = 0;
  recoilR = 0;
  recoilL = 0;
  private fovKick = 0;
  private roll = 0;
  private readonly lag = new THREE.Vector3();
  /** 自機から離れる距離（m）。技の間だけ引いて、周りを広く見せる */
  back = 0;
  private away = 0;
  /** 真ん中から、カメラが離れてよい距離 */
  rim = Infinity;
  /** 0 で機体、1 で歩いている人に合わせた近さ。降りると近づき、乗ると離れる */
  afoot = 0;
  /** 背後の視点を、どれだけ高くするか（m）。機械の向こうに居る味方を見たい戦いで上げる */
  lift = 0;
  private high = 0;
  /** 乗り降りで見る相手が替わったとき、前の場所から滑らかに移る */
  private readonly glide = new THREE.Vector3();
  gunR!: THREE.Object3D;
  gunL!: THREE.Object3D;

  constructor(scene: THREE.Scene) {
    this.camera.layers.mask = maskOf(0, MAIN_ONLY, ACTOR, GLOW);
    this.buildCockpit();
    this.camera.add(this.cockpit);
    scene.add(this.camera);
  }

  /** 0〜1。大きいほど強く揺れる。続けて起きても足し算にはせず、強いほうに少しだけ上乗せする */
  shake(amount: number) {
    if (this.calm) return;
    const stacked = Math.min(this.trauma + amount * 0.2, SHAKE_STACK_MAX);
    this.trauma = clamp(Math.max(this.trauma, amount, stacked), 0, 1);
  }

  /** 着地や被弾で視点を沈める */
  punch(amount: number) {
    this.dipVel -= amount * (this.calm ? 0.3 : 1);
  }

  kickFov(deg: number) {
    if (!this.calm) this.fovKick = Math.max(this.fovKick, deg);
  }

  glideFrom(p: { x: number; y: number; z: number }, yaw?: number) {
    this.from = new THREE.Vector3(p.x, p.y, p.z);
    this.fromYaw = yaw ?? null;
  }
  private from: THREE.Vector3 | null = null;
  private fromYaw: number | null = null;
  private turn = 0;

  /** 話の間は別のカメラで写すので、操縦席の枠を消しておく */
  hideFrame() {
    this.cockpit.visible = false;
  }

  update(p: Player, dt: number, real: number, time: number, locked = false, foot = false) {
    const aspect = innerWidth / innerHeight;
    const cam = this.camera;
    const speed = Math.hypot(p.vel.x, p.vel.z);

    this.dipVel += (-this.dip * 110 - this.dipVel * 12) * dt;
    this.dip = clamp(this.dip + this.dipVel * dt, -2, 1);
    this.trauma = Math.max(0, this.trauma - real * 1.7);
    this.fovKick *= 1 - damp(4, dt);

    // 縦長の画面では、横の画角が PORTRAIT_WIDTH 度になるまで縦を広げる
    const tall = (Math.atan(Math.tan((PORTRAIT_WIDTH * Math.PI) / 360) / aspect) * 360) / Math.PI;
    const base = clamp(tall, 60, 92);
    // ロック中は少し寄せて、部位を見分けやすくする
    const zoom = locked && aspect >= 1 ? 8 : 0;
    const rush = this.calm ? 0 : clamp((speed - playerCfg.walkSpeed) / 40, 0, 1.4) * (aspect < 1 ? 5 : 9);
    cam.fov += (base - zoom + rush + this.fovKick - cam.fov) * damp(9, dt);
    cam.aspect = aspect;

    if (this.fromYaw !== null) this.turn = wrapAngle(this.fromYaw - p.yaw);
    this.fromYaw = null;
    this.turn *= 1 - damp(4.2, dt);
    const yaw = p.yaw + this.turn;
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    const sideSpeed = -p.vel.x * c + p.vel.z * s;
    const lean = this.mode === 'cockpit' ? 0.05 : 0.03;
    this.roll += (-clamp(sideSpeed / 50, -1.4, 1.4) * lean * (this.calm ? 0.2 : 1) - this.roll) * damp(7, dt);

    this.afoot += ((foot ? 1 : 0) - this.afoot) * damp(3.6, dt);
    if (this.afoot < 0.002) this.afoot = 0;
    if (this.from) {
      this.glide.set(this.from.x - p.pos.x, this.from.y - p.pos.y, this.from.z - p.pos.z);
      this.from = null;
    }
    this.glide.multiplyScalar(1 - damp(4.2, dt));
    const near = (a: number, b: number) => a + (b - a) * this.afoot;
    const chase = this.mode === 'chase' || foot || this.afoot > 0.02;
    this.high += ((chase ? this.lift : 0) - this.high) * damp(3, dt);
    this.away += (this.back - this.away) * damp(5, dt);
    const cosP = Math.cos(p.pitch);
    const dir = new THREE.Vector3(s * cosP, Math.sin(p.pitch), c * cosP);
    if (!chase) {
      cam.position.set(p.pos.x + s * 0.8, p.pos.y + playerCfg.eyeHeight + this.dip, p.pos.z + c * 0.8);
      const bob = p.grounded && !p.boosting ? clamp(speed / playerCfg.walkSpeed, 0, 1) : 0;
      if (!this.calm) cam.position.y += Math.sin(time * 16) * 0.09 * bob;
    } else {
      // 速く動くほど少し遅れてついていく
      this.lag.lerp(new THREE.Vector3(p.vel.x, p.vel.y * 0.6, p.vel.z).multiplyScalar(this.calm ? 0.02 : 0.055), damp(6, dt));
      const side = near(aspect < 1 ? 2.2 : 5.4, aspect < 1 ? 0.15 : 0.8);
      const pivot = { x: p.pos.x + this.glide.x - c * side, y: p.pos.y + this.glide.y + near(9.4 + this.high + this.away * 0.45, 1.75) + this.dip * near(1, 0.1), z: p.pos.z + this.glide.z + s * side };
      const want = near(aspect < 1 ? 19 : 15.5, aspect < 1 ? 4.4 : 3.9) + this.away;
      // 建物にさえぎられても距離は変えない。隠す側の建物を stage がくり抜く
      cam.position.set(pivot.x - dir.x * want, pivot.y - dir.y * want, pivot.z - dir.z * want).sub(this.lag);
      // 街の外周の壁と幕の外へは、下がらない
      const far = Math.hypot(cam.position.x, cam.position.z);
      if (far > this.rim) {
        cam.position.x *= this.rim / far;
        cam.position.z *= this.rim / far;
      }
      cam.position.y = Math.max(near(0.8, 0.3), cam.position.y);
    }
    // 揺れだけは、時間が止まっている間も続ける
    this.shakeTime += real;
    const st = this.shakeTime;
    const t2 = this.trauma ** 2 * SHAKE_GAIN;
    const n = (k: number) => Math.sin(st * 61 * k + k * 9) * Math.sin(st * 37 * k + k);
    cam.rotation.set(p.pitch - this.high * 0.016 + n(1) * t2 * 0.05 + this.dip * 0.02, yaw + Math.PI + n(1.3) * t2 * 0.05, this.roll + n(1.7) * t2 * 0.06, 'YXZ');
    cam.updateProjectionMatrix();

    this.cockpit.visible = !chase;
    const h = Math.tan((cam.fov * Math.PI) / 360);
    this.cockpit.scale.set(h * aspect, h, 1);
    // 枠は体の揺れに少し遅れる
    this.cockpit.position.set(-this.roll * 0.35, this.dip * 0.05 + n(2) * t2 * 0.02, 0);
    const k = Math.min(1, aspect);
    this.gunR.scale.set(k / (h * aspect), k / h, 1);
    this.gunL.scale.copy(this.gunR.scale);
    this.recoilR *= 1 - damp(18, dt);
    this.recoilL *= 1 - damp(6, dt);
    this.gunR.position.z = this.recoilR * 0.07;
    this.gunL.position.z = this.recoilL * 0.3;
  }

  /** 画面端が ±1 になる座標（奥行き1）で枠を組む */
  private buildCockpit() {
    const mat = toon({ fog: false });
    const frame = '#2b302f';
    const trim = '#454b46';
    const strut = (x1: number, y1: number, x2: number, y2: number, w: number, color = frame) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const g = box(color, w, len, 0.12);
      g.rotateZ(-Math.atan2(x2 - x1, y2 - y1));
      g.translate((x1 + x2) / 2, (y1 + y2) / 2, -1);
      return g;
    };
    const f = solid([
      strut(-1.12, -1.1, -0.82, 1.2, 0.13),
      strut(1.12, -1.1, 0.82, 1.2, 0.13),
      strut(-1.02, -1.1, -0.74, 1.2, 0.025, trim),
      strut(1.02, -1.1, 0.74, 1.2, 0.025, trim),
      box(frame, 2.4, 0.2, 0.12, 0, 1.03, -1),
      box(trim, 1.7, 0.03, 0.12, 0, 0.92, -1),
      box(frame, 2.4, 0.26, 0.3, 0, -1.04, -1, 0.86),
      box(trim, 0.7, 0.07, 0.2, 0, -0.9, -0.98, 0.8),
    ], mat);
    f.castShadow = f.receiveShadow = false;
    this.cockpit.add(f);
    const gun = (side: number, geos: THREE.BufferGeometry[]) => {
      const g = new THREE.Group();
      const m = solid(geos, mat);
      m.castShadow = m.receiveShadow = false;
      g.add(m);
      g.position.set(side * 0.6, -0.72, -1.3);
      this.cockpit.add(g);
      return m as THREE.Object3D;
    };
    this.gunR = gun(1, [box('#1f2324', 0.12, 0.15, 0.6, 0, 0, 0), tube('#4c5350', 0.032, 0.7, 0, 0.02, -0.6), box('#d9622b', 0.125, 0.04, 0.2, 0, 0.05, -0.05)]);
    this.gunL = gun(-1, [box('#1f2324', 0.2, 0.2, 0.5, 0, 0, 0), tube('#4c5350', 0.08, 0.5, 0, 0, -0.45), box('#e6dfca', 0.21, 0.06, 0.25, 0, 0.08, 0)]);
  }
}

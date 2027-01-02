import * as THREE from 'three';
import type { ShotKind } from '../core/events';
import type { Vec3 } from '../core/math';
import { Particles, type Puff } from './particles';
import type { Hue } from './arms/hue';

const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

const WHITE = new THREE.Color('#ffffff');

/** 火花、煙、爆発。すべて粒の組み合わせで作る */
export class Effects {
  readonly smoke = new Particles(1100, false);
  readonly sparks = new Particles(1500, true);
  private readonly flash = new THREE.PointLight('#ffc070', 0, 70, 1.6);

  /** 当たりの閃光の強さ（0〜1）。下げると、近くの機体が白く飛ばない */
  glare = 1;

  constructor(scene: THREE.Scene) {
    this.flash.layers.enableAll();
    scene.add(this.smoke.points, this.sparks.points, this.flash);
  }

  set layered(on: boolean) {
    this.smoke.layered = this.sparks.layered = on;
  }

  /** 前の場面の煙と火花を消す */
  clear() {
    this.smoke.clear();
    this.sparks.clear();
  }

  update(dt: number, height: number) {
    this.smoke.update(dt, height);
    this.sparks.update(dt, height);
    this.flash.intensity *= Math.exp(-dt * 11);
  }

  /** color は武器ごとの光の色。景色まで染まらないよう、薄めて弱く照らす */
  light(p: Vec3, power: number, color?: string) {
    if (color) power *= 0.5;
    power *= this.glare;
    if (power * 100 < this.flash.intensity) return;
    this.flash.color.set(color ?? '#ffc070');
    if (color) this.flash.color.lerp(WHITE, 0.4);
    this.flash.position.set(p.x, p.y + 1, p.z);
    this.flash.intensity = power * 100;
  }

  /** 武器ごとの光の色の粒。足し算で重ねると昼の地面で白くなるので、煙と同じ重ね方にして色を残す */
  private bit(hue: Hue, edge: boolean, p: Omit<Puff, 'color'>) {
    this.smoke.emit({ ...p, color: edge ? hue.edge : hue.main, alpha: 1 });
  }
  /** 当たった所の薄い煙。色の付いた煙は敵の部位を塗りつぶすので、小さく、薄く、早く消す */
  private haze(p: Vec3, n: number, hue: Hue) {
    for (let i = 0; i < n; i++) this.smoke.emit({ x: p.x + rnd(0.6), y: p.y + rnd(0.6), z: p.z + rnd(0.6), vx: rnd(7), vy: rnd(4) + 3, vz: rnd(7), size: 0.8, grow: 1.8, life: 0.18 + Math.random() * 0.14, color: hue.mist, alpha: 0.35, drag: 2.2 });
  }
  /** 光の玉。外を縁の色、中を芯の色にする */
  private orb(hue: Hue, p: Vec3, size: number, life: number) {
    this.bit(hue, false, { ...p, size, grow: 0.5, life });
    this.bit(hue, true, { ...p, size: size * 0.55, grow: 0.3, life: life * 0.8 });
  }

  ring(p: Vec3, n: number, spread: number, size: number, color = '#b39d6c') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.smoke.emit({
        x: p.x + Math.sin(a) * 1.5, y: p.y + 0.5, z: p.z + Math.cos(a) * 1.5,
        vx: Math.sin(a) * spread, vy: 1 + Math.random() * 3, vz: Math.cos(a) * spread,
        size: size * (0.6 + Math.random()), grow: 2.4, life: 0.6 + Math.random() * 0.6, color, alpha: 0.5, drag: 3,
      });
    }
  }

  /** dir は弾の進む向き。火花は手前へ跳ね返る */
  hit(p: Vec3, dir: Vec3, heavy: boolean, hue: Hue | null = null) {
    const n = heavy ? 26 : 5;
    const v = heavy ? 26 : 15;
    for (let i = 0; i < n; i++) {
      const q = { ...p, vx: -dir.x * v * 0.6 + rnd(v), vy: rnd(v) + 5, vz: -dir.z * v * 0.6 + rnd(v), size: heavy ? 0.34 : 0.24, grow: 0.3, life: 0.2 + Math.random() * 0.35, gravity: 34, drag: 1.5 };
      if (hue) this.bit(hue, i % 3 === 0, { ...q, size: q.size * 2.2 });
      else this.sparks.emit({ ...q, color: i % 3 ? '#ffb347' : '#fff6d8' });
    }
    if (hue) this.orb(hue, p, heavy ? 2.6 : 1.9, heavy ? 0.12 : 0.07);
    else this.sparks.emit({ ...p, size: (heavy ? 5 : 1.7) * (0.35 + 0.65 * this.glare), grow: 0.3, life: heavy ? 0.12 : 0.06, color: '#ffdf9a' });
    if (heavy) {
      if (hue) this.haze(p, 2, hue);
      else this.puffs(p, 5, 5, 1.8, '#4b4741');
      // 色の光で照らすと、敵の全身がその色に染まって部位が見えなくなる
      if (!hue) this.light(p, 3.5);
    }
  }

  /** 油と冷却液が噴き出す。黒いしずくになって落ちる */
  spill(p: Vec3, dir: Vec3, n: number) {
    for (let i = 0; i < n; i++) {
      const v = 5 + Math.random() * 13;
      this.smoke.emit({
        ...p, vx: -dir.x * v * 0.7 + rnd(6), vy: 3 + Math.random() * 9, vz: -dir.z * v * 0.7 + rnd(6),
        size: 0.35 + Math.random() * 0.4, grow: 0.7, life: 0.7 + Math.random() * 0.5, color: i % 4 ? '#17120e' : '#4a2c16', alpha: 1, gravity: 34,
      });
    }
  }

  puffs(p: Vec3, n: number, spread: number, size: number, color = '#3b3835', life = 1) {
    for (let i = 0; i < n; i++) {
      this.smoke.emit({
        x: p.x + rnd(0.6), y: p.y + rnd(0.6), z: p.z + rnd(0.6),
        vx: rnd(spread), vy: rnd(spread) * 0.7 + 2.5, vz: rnd(spread),
        size: size * (0.6 + Math.random() * 0.8), grow: 2.6, life: life * (0.6 + Math.random() * 0.8), color, alpha: 0.8, drag: 2.2,
      });
    }
  }

  /** 部位が外れる瞬間 */
  burst(p: Vec3, dir: Vec3, scale: number, hue: Hue | null = null) {
    for (let i = 0; i < 70 * scale; i++) {
      const v = 12 + Math.random() * 34;
      const a = Math.random() * Math.PI * 2;
      const u = Math.random() * 1.6 - 0.5;
      const q = { ...p, vx: Math.sin(a) * v + dir.x * 9, vy: u * v, vz: Math.cos(a) * v + dir.z * 9, size: 0.2 + Math.random() * 0.28, grow: 0.3, life: 0.4 + Math.random() * 0.8, gravity: 38, drag: 1.1 };
      if (hue) this.bit(hue, i % 4 === 0, { ...q, size: q.size * 2 });
      else this.sparks.emit({ ...q, color: i % 4 ? '#ff9a3c' : '#fff3cf' });
    }
    for (let i = 0; i < 9; i++) {
      const q = { x: p.x + rnd(1), y: p.y + rnd(1), z: p.z + rnd(1), vx: rnd(8), vy: rnd(8), vz: rnd(8), size: (3.2 * scale + Math.random() * 2) * (0.4 + 0.6 * this.glare), grow: 1.7, life: 0.16 + Math.random() * 0.16, drag: 4 };
      if (hue) this.bit(hue, i % 3 === 0, { ...q, size: q.size * 0.34, life: q.life * 0.7 });
      else this.sparks.emit({ ...q, color: i % 2 ? '#ff7a2b' : '#ffd27a' });
    }
    if (hue) this.orb(hue, p, 3.6 * scale, 0.07);
    else this.sparks.emit({ ...p, size: 11 * scale * (0.3 + 0.7 * this.glare), grow: 0.5, life: 0.09, color: '#fff1cc' });
    if (hue) this.haze(p, Math.round(5 * scale), hue);
    else this.puffs(p, Math.round(16 * scale), 9, 2.4, '#35322f', 1.5);
    // 敵の全身が光で染まると部位が見えないので、武器の色の爆発では照らさない
    if (!hue) this.light(p, 7 * scale);
  }

  impact(p: Vec3, kind: ShotKind, hue: Hue | null = null) {
    if (kind === 'rifle') {
      this.puffs(p, 1, 2, 0.8, '#8f7d58', 0.5);
      if (hue) this.orb(hue, p, 1, 0.07);
      else this.sparks.emit({ ...p, size: 0.9, grow: 0.3, life: 0.07, color: '#ffcf80' });
    } else if (kind === 'water') {
      this.splash(p, 2);
    } else {
      this.burst(p, { x: 0, y: 1, z: 0 }, kind === 'shell' ? 0.45 : 0.22, hue);
    }
  }

  /** 水しぶき。細かい粒が跳ね、薄い霧が残る */
  splash(p: Vec3, n: number, force = 9) {
    for (let i = 0; i < n * 2; i++) this.sparks.emit({ ...p, vx: rnd(force), vy: Math.random() * force, vz: rnd(force), size: 0.24 + Math.random() * 0.22, grow: 0.4, life: 0.22 + Math.random() * 0.25, color: i % 3 ? '#9fe6dc' : '#f2fffb', gravity: 32 });
    if (Math.random() < n * 0.2) this.smoke.emit({ ...p, vx: rnd(2), vy: 1, vz: rnd(2), size: 0.8, grow: 2.4, life: 0.5, color: '#cfe6e0', alpha: 0.35 });
  }

  muzzle(p: THREE.Vector3, yaw: number, heavy: boolean, hue: Hue | null = null) {
    const f = heavy ? 16 : 7;
    for (let i = 0; i < (heavy ? 9 : 2); i++) {
      const k = Math.random();
      const q = { x: p.x, y: p.y, z: p.z, vx: Math.sin(yaw) * f * k * 2 + rnd(3), vy: rnd(3), vz: Math.cos(yaw) * f * k * 2 + rnd(3), size: heavy ? 2.4 : 1.1, grow: 0.3, life: 0.05 + Math.random() * 0.06 };
      if (hue) this.bit(hue, i % 2 === 1, { ...q, size: q.size * (i % 2 ? 1 : 1.6) });
      else this.sparks.emit({ ...q, color: i % 2 ? '#ffb54a' : '#fff0c2' });
    }
    if (heavy) this.puffs(p, 5, 4, 1.3, hue?.mist ?? '#857a66', 0.7);
    this.light(p, heavy ? 1.4 : 0.25, hue?.main);
  }
}

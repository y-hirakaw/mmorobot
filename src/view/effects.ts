import * as THREE from 'three';
import type { ShotKind } from '../core/events';
import type { Vec3 } from '../core/math';
import { Particles } from './particles';

const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

/** 火花、煙、爆発。すべて粒の組み合わせで作る */
export class Effects {
  readonly smoke = new Particles(1100, false);
  readonly sparks = new Particles(1500, true);
  private readonly flash = new THREE.PointLight('#ffc070', 0, 70, 1.6);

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

  light(p: Vec3, power: number) {
    if (power * 100 < this.flash.intensity) return;
    this.flash.position.set(p.x, p.y + 1, p.z);
    this.flash.intensity = power * 100;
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
  hit(p: Vec3, dir: Vec3, heavy: boolean) {
    const n = heavy ? 26 : 5;
    const v = heavy ? 26 : 15;
    for (let i = 0; i < n; i++) {
      this.sparks.emit({
        ...p, vx: -dir.x * v * 0.6 + rnd(v), vy: rnd(v) + 5, vz: -dir.z * v * 0.6 + rnd(v),
        size: heavy ? 0.34 : 0.24, grow: 0.3, life: 0.2 + Math.random() * 0.35, color: i % 3 ? '#ffb347' : '#fff6d8', gravity: 34, drag: 1.5,
      });
    }
    this.sparks.emit({ ...p, size: heavy ? 5 : 1.7, grow: 0.3, life: heavy ? 0.12 : 0.06, color: '#ffdf9a' });
    if (heavy) {
      this.puffs(p, 5, 5, 1.8, '#4b4741');
      this.light(p, 3.5);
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
  burst(p: Vec3, dir: Vec3, scale: number) {
    for (let i = 0; i < 70 * scale; i++) {
      const v = 12 + Math.random() * 34;
      const a = Math.random() * Math.PI * 2;
      const u = Math.random() * 1.6 - 0.5;
      this.sparks.emit({
        ...p, vx: Math.sin(a) * v + dir.x * 9, vy: u * v, vz: Math.cos(a) * v + dir.z * 9,
        size: 0.2 + Math.random() * 0.28, grow: 0.3, life: 0.4 + Math.random() * 0.8, color: i % 4 ? '#ff9a3c' : '#fff3cf', gravity: 38, drag: 1.1,
      });
    }
    for (let i = 0; i < 9; i++) {
      this.sparks.emit({
        x: p.x + rnd(1), y: p.y + rnd(1), z: p.z + rnd(1), vx: rnd(8), vy: rnd(8), vz: rnd(8),
        size: 3.2 * scale + Math.random() * 2, grow: 1.7, life: 0.16 + Math.random() * 0.16, color: i % 2 ? '#ff7a2b' : '#ffd27a', drag: 4,
      });
    }
    this.sparks.emit({ ...p, size: 11 * scale, grow: 0.5, life: 0.09, color: '#fff1cc' });
    this.puffs(p, Math.round(16 * scale), 9, 2.4, '#35322f', 1.5);
    this.light(p, 7 * scale);
  }

  impact(p: Vec3, kind: ShotKind) {
    if (kind === 'rifle') {
      this.puffs(p, 1, 2, 0.8, '#8f7d58', 0.5);
      this.sparks.emit({ ...p, size: 0.9, grow: 0.3, life: 0.07, color: '#ffcf80' });
    } else if (kind === 'water') {
      this.splash(p, 2);
    } else {
      this.burst(p, { x: 0, y: 1, z: 0 }, kind === 'shell' ? 0.45 : 0.22);
    }
  }

  /** 水しぶき。細かい粒が跳ね、薄い霧が残る */
  splash(p: Vec3, n: number, force = 9) {
    for (let i = 0; i < n * 2; i++) this.sparks.emit({ ...p, vx: rnd(force), vy: Math.random() * force, vz: rnd(force), size: 0.24 + Math.random() * 0.22, grow: 0.4, life: 0.22 + Math.random() * 0.25, color: i % 3 ? '#9fe6dc' : '#f2fffb', gravity: 32 });
    if (Math.random() < n * 0.2) this.smoke.emit({ ...p, vx: rnd(2), vy: 1, vz: rnd(2), size: 0.8, grow: 2.4, life: 0.5, color: '#cfe6e0', alpha: 0.35 });
  }

  muzzle(p: THREE.Vector3, yaw: number, heavy: boolean) {
    const f = heavy ? 16 : 7;
    for (let i = 0; i < (heavy ? 9 : 2); i++) {
      const k = Math.random();
      this.sparks.emit({
        x: p.x, y: p.y, z: p.z, vx: Math.sin(yaw) * f * k * 2 + rnd(3), vy: rnd(3), vz: Math.cos(yaw) * f * k * 2 + rnd(3),
        size: heavy ? 2.4 : 1.1, grow: 0.3, life: 0.05 + Math.random() * 0.06, color: i % 2 ? '#ffb54a' : '#fff0c2',
      });
    }
    if (heavy) this.puffs(p, 5, 4, 1.3, '#857a66', 0.7);
    this.light(p, heavy ? 1.4 : 0.25);
  }
}

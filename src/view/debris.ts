import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import { armor, toon } from './shapes';
import { asActor } from './layers';
import type { Effects } from './effects';

const chipMat = toon();

interface Piece {
  holder: THREE.Group;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  rest: number;
  age: number;
  life: number;
  fire: number;
  settled: boolean;
  bounced: boolean;
}

export function dispose(o: THREE.Object3D) {
  o.traverse((c) => {
    if (c instanceof THREE.Mesh) c.geometry.dispose();
  });
}

/** 外れた部品をそのまま残骸として飛ばし、地面に転がす */
export class Debris {
  onThud = (_p: Vec3, _heavy: boolean) => {};
  private pieces: Piece[] = [];

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects, private readonly floor: (p: Vec3) => number) {}

  /** obj を親から切り離して飛ばす。fire は煙を引く秒数 */
  throw(obj: THREE.Object3D, vel: Vec3, spin: number, fire: number, life = 30) {
    obj.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(obj);
    const center = b.getCenter(new THREE.Vector3());
    const size = b.getSize(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.position.copy(center);
    this.scene.add(holder);
    holder.attach(obj);
    const r = () => (Math.random() - 0.5) * 2 * spin;
    this.pieces.push({
      holder,
      vel: new THREE.Vector3(vel.x, vel.y, vel.z),
      spin: new THREE.Vector3(r(), r(), r()),
      rest: Math.max(0.15, Math.min(size.x, size.y, size.z) * 0.42),
      age: 0, life, fire, settled: false, bounced: false,
    });
    while (this.pieces.length > 90) this.remove(this.pieces.shift()!);
  }

  /** 割れた装甲の欠片を飛ばす */
  chips(p: Vec3, dir: Vec3, color: string, n: number, size = 0.5) {
    for (let i = 0; i < n; i++) {
      const s = size * (0.5 + Math.random() * 0.9);
      const m = new THREE.Mesh(armor(color, s, s * 0.35, s * (0.6 + Math.random() * 0.7), 0, 0, 0, 0.5 + Math.random() * 0.5), chipMat);
      m.position.set(p.x, p.y, p.z);
      m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      const r = () => (Math.random() - 0.5) * 16;
      this.throw(asActor(m), { x: -dir.x * 7 + r(), y: 6 + Math.random() * 10, z: -dir.z * 7 + r() }, 16, 0, 9);
    }
  }

  clear() {
    this.pieces.forEach((p) => this.remove(p));
    this.pieces = [];
  }

  private remove(p: Piece) {
    this.scene.remove(p.holder);
    dispose(p.holder);
  }

  update(dt: number) {
    this.pieces = this.pieces.filter((p) => {
      p.age += dt;
      const h = p.holder;
      if (!p.settled) {
        p.vel.y -= 36 * dt;
        h.position.addScaledVector(p.vel, dt);
        h.rotation.x += p.spin.x * dt;
        h.rotation.y += p.spin.y * dt;
        h.rotation.z += p.spin.z * dt;
        const floor = this.floor(h.position) + p.rest;
        if (h.position.y < floor) {
          h.position.y = floor;
          const hard = -p.vel.y;
          if (hard > 7) this.onThud({ ...h.position }, p.fire > 0);
          if (hard < 3) p.settled = true;
          p.vel.set(p.vel.x * 0.55, hard * 0.32, p.vel.z * 0.55);
          p.spin.multiplyScalar(0.45);
        }
      }
      // 飛んでいる間は濃く、落ちてからは細く煙を出す
      if (p.age < p.fire) {
        const flying = !p.settled;
        if (Math.random() < dt * (flying ? 55 : 7)) {
          this.fx.puffs(h.position, 1, 0.8, flying ? 1.1 : 0.9, '#2e2b29', flying ? 0.9 : 1.8);
        }
        if (Math.random() < dt * (flying ? 45 : 4)) {
          this.fx.sparks.emit({
            x: h.position.x, y: h.position.y, z: h.position.z,
            vx: (Math.random() - 0.5) * 9, vy: Math.random() * 7, vz: (Math.random() - 0.5) * 9,
            size: 0.32, grow: 0.3, life: 0.5, color: '#ffa040', gravity: 30,
          });
        }
      }
      // 消える前に沈める
      if (p.age > p.life - 2) h.position.y -= dt * 1.2;
      if (p.age < p.life) return true;
      this.remove(p);
      return false;
    });
  }
}

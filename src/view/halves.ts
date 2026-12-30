import * as THREE from 'three';
import type { Vec3 } from '../core/math';
import { dispose } from './debris';
import type { Effects } from './effects';
import { asActor } from './layers';
import { toon } from './shapes';
import { split } from './split';

/** これより立った切り口では、左右に分かれて倒れる（ラジアン） */
const UPRIGHT = 1;
const LIFE = 14;
/** 斬られてからずれ始めるまでと、上半分が滑り落ちるまで（秒） */
const STILL = 0.12;
const SLIDE = 0.5;

/** 切り口。裏側の面を断面の色で塗ると、切った所が詰まって見える */
function cutMaterial(heat: { value: number }) {
  const m = toon({ side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'cut';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.heat = heat;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float heat;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.09, 0.08, 0.075);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance += mix(vec3(0.9, 0.16, 0.03), vec3(1.0, 0.72, 0.4), heat) * heat;');
  };
  return m;
}

interface Pair {
  top: THREE.Group;
  low: THREE.Group;
  heat: { value: number };
  mat: THREE.Material;
  t: number;
  /** 上半分が滑る向きと、倒れる軸 */
  slope: THREE.Vector3;
  axis: THREE.Vector3;
  /** 下半分（左右に割れたときは片方）がある側 */
  side: THREE.Vector3;
  vel: THREE.Vector3;
  fall: number;
  floor: number;
  size: number;
  landed: boolean;
  down: boolean;
  /** 左右に割れた */
  open: boolean;
}

/** 真っ二つになった機体。上半分が切り口に沿って滑り落ち、下半分は少し遅れて倒れる */
export class Halves {
  onThud = (_p: Vec3, _heavy: boolean) => {};
  private pairs: Pair[] = [];

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {}

  /** dir は斬り抜けた向き、tilt は切り口の傾き */
  cut(root: THREE.Object3D, center: Vec3, dir: Vec3, tilt: number, floor: number, size: number) {
    const at = new THREE.Vector3(center.x, center.y, center.z);
    const go = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    const right = new THREE.Vector3(-go.z, 0, go.x);
    const slope = right.clone().multiplyScalar(-Math.cos(tilt)).add(new THREE.Vector3(0, -Math.sin(tilt), 0));
    // 滑り落ちるのは、いつも低い側へ
    if (slope.y > 0) slope.negate();
    const normal = right.clone().multiplyScalar(-Math.sin(tilt)).add(new THREE.Vector3(0, Math.cos(tilt), 0));
    const heat = { value: 1 };
    const mat = cutMaterial(heat);
    const [a, b] = split(root, at, normal);
    const make = (g: THREE.BufferGeometry, pivot: THREE.Vector3) => {
      g.translate(at.x - pivot.x, at.y - pivot.y, at.z - pivot.z);
      const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true;
      const h = asActor(new THREE.Group().add(m));
      h.position.copy(pivot);
      this.scene.add(h);
      return h;
    };
    a.computeBoundingBox();
    const mid = a.boundingBox!.getCenter(new THREE.Vector3()).add(at);
    // 下半分は、上が落ちた側と反対の足元を支点に倒れる
    const open = Math.abs(tilt) > UPRIGHT;
    const lean = open ? Math.sign(tilt) : -Math.sign(slope.dot(right)) || 1;
    const base = new THREE.Vector3(center.x, floor, center.z);
    const foot = base.clone().addScaledVector(right, lean * size * 1.1);
    this.pairs.push({
      top: make(a, open ? base.clone().addScaledVector(right, -lean * size * 1.1) : mid), low: make(b, foot), heat, mat, t: 0, slope, axis: go.clone().multiplyScalar(lean), side: right.clone().multiplyScalar(lean), vel: new THREE.Vector3(), fall: 0, floor, size, landed: open, down: false, open,
    });
    if (this.pairs.length > 10) this.drop(this.pairs.shift()!);
    // 切り口に沿って火花が走る
    for (let i = 0; i < 46; i++) {
      const k = (Math.random() - 0.5) * 6 * size;
      const p = at.clone().addScaledVector(slope, k);
      const v = 10 + Math.random() * 26;
      this.fx.sparks.emit({
        x: p.x, y: p.y, z: p.z, vx: go.x * v - slope.x * 8, vy: 2 + Math.random() * 9 - slope.y * 8, vz: go.z * v - slope.z * 8,
        size: 0.3 + Math.random() * 0.3, grow: 0.2, life: 0.25 + Math.random() * 0.5, color: i % 3 ? '#ffb347' : '#eaf6ff', gravity: 26,
      });
    }
  }

  clear() {
    this.pairs.forEach((p) => this.drop(p));
    this.pairs = [];
  }

  private drop(p: Pair) {
    for (const h of [p.top, p.low]) {
      this.scene.remove(h);
      dispose(h);
    }
    p.mat.dispose();
  }

  update(dt: number) {
    this.pairs = this.pairs.filter((p) => {
      p.t += dt;
      p.heat.value = Math.exp(-Math.max(0, p.t - 0.5) * 0.9);
      const s = p.t - STILL;
      if (s > 0 && !p.landed) {
        if (s < SLIDE) {
          p.vel.copy(p.slope).multiplyScalar(s * 13 * Math.sqrt(p.size));
          p.top.rotateOnWorldAxis(p.axis, -dt * s * 0.7);
        } else {
          p.vel.y -= 36 * dt;
          p.top.rotateOnWorldAxis(p.axis, -dt * 1.9);
        }
        p.top.position.addScaledVector(p.vel, dt);
        const rest = p.floor + 1.1 * p.size;
        if (p.top.position.y < rest) {
          p.top.position.y = rest;
          p.landed = true;
          this.onThud({ ...p.top.position, y: p.floor }, p.size > 0.9);
        }
      }
      if (s > (p.open ? 0 : SLIDE * 0.8) && !p.down) {
        // 支えを失うほど速く倒れる
        p.fall = Math.min(Math.PI / 2, p.fall + dt * ((p.open ? 0.6 : 0.3) + p.fall * 4));
        p.low.setRotationFromAxisAngle(p.axis, p.fall);
        if (p.open) {
          p.top.setRotationFromAxisAngle(p.axis, -p.fall);
          // 割れ目がはっきり見えるよう、左右へ離す
          const push = Math.max(0, 0.6 - s) * 5 * p.size * dt;
          p.low.position.addScaledVector(p.side, push);
          p.top.position.addScaledVector(p.side, -push);
        }
        if (p.fall >= Math.PI / 2) {
          p.down = true;
          this.onThud({ ...p.low.position }, p.size > 0.9);
        }
      }
      // 煙は、切り口を見せ終えてから
      if (p.t > 1.1 && p.heat.value > 0.15 && Math.random() < dt * 14) {
        const h = Math.random() < 0.5 ? p.top : p.low;
        this.fx.puffs({ x: h.position.x, y: h.position.y + (h === p.low ? 3 * p.size * Math.cos(p.fall) : 0), z: h.position.z }, 1, 0.8, 0.8, '#2e2b29', 1.2);
      }
      if (p.t > LIFE - 2) for (const h of [p.top, p.low]) h.position.y -= dt * 1.4;
      if (p.t < LIFE) return true;
      this.drop(p);
      return false;
    });
  }
}

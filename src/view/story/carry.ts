import * as THREE from 'three';
import type { Inventory } from '../../core/inventory';
import schemes from '../../data/schemes.json';
import { CAST } from '../../core/human';
import { Bound, type Hatch } from '../captive';
import { HumanView } from '../human';
import { asActor } from '../layers';
import { buildPlayer, LOOT, outfitOf } from '../machine';
import { animateMech } from '../mechMotion';
import type { Mech } from '../mechModel';
import { disc, loft, move, paint, rod, skin, slab, type Scheme } from '../sculpt';
import { blendArm } from '../hold';
import { plant } from '../stance';

/** 開いた手。手首を原点に、+Z へ指が伸び、手のひらは上（+Y）を向く。人が1人乗れる大きさにしてある */
export class Palm {
  readonly root = new THREE.Group();
  /** 手のひらの上の面の高さと、人の座る所（前後） */
  static readonly TOP = 0.16;
  static readonly SEAT = 0.52;
  private readonly fingers: { a: THREE.Group; b: THREE.Group }[] = [];
  private readonly thumb: { a: THREE.Group; b: THREE.Group };
  /** 指の曲がり具合。0 で伸ばし、1 で握る */
  curl = 0.18;
  /** 指ごとの曲がり。人差し指だけを伸ばすときなどに入れる。null なら、どれも curl */
  bend: number[] | null = null;
  private readonly each = [0.18, 0.18, 0.18, 0.18];
  private now = 0.18;

  constructor(scheme: Scheme, arm = true) {
    const mat = skin();
    const put = (to: THREE.Object3D, ...g: THREE.BufferGeometry[]) => to.add(paint(g, scheme, mat));
    const { root } = this;
    // 手のひら。受け皿のように、縁を少し高くする
    put(root,
      loft('frame', [{ y: 0.04, w: 0.5, f: 0.13, e: 5 }, { y: 0.24, w: 0.86, f: 0.15, e: 5 }, { y: 0.8, w: 1.0, f: 0.15, e: 5 }, { y: 0.98, w: 0.92, f: 0.12, e: 5 }], 16).rotateX(Math.PI / 2),
      move(slab('dark', [[-0.36, 0.3], [0.36, 0.3], [0.4, -0.1], [0.26, -0.36], [-0.26, -0.36], [-0.4, -0.1]], 0.05), 0, 0.14, 0.54, -Math.PI / 2),
      move(slab('main', [[-0.42, 0.32], [0.42, 0.32], [0.46, -0.1], [0.3, -0.4], [-0.3, -0.4], [-0.46, -0.1]], 0.09), 0, -0.15, 0.52, Math.PI / 2),
      disc('metal', 0.19, 0.5, 'x', 'dark'), ...[-0.37, -0.125, 0.125, 0.37].map((x) => disc('metal', 0.1, 0.2, 'x', 'dark').translate(x, 0, 1.0)));
    const joint = (parent: THREE.Object3D, x: number, y: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    };
    for (const [i, x] of [-0.37, -0.125, 0.125, 0.37].entries()) {
      const k = [0.9, 1.05, 1, 0.84][i];
      const a = joint(root, x, 0, 1.0);
      put(a, rod('frame', [0, 0, 0], [0, 0, 0.42 * k], 0.075), move(loft('main', [{ y: 0.06, w: 0.2, f: 0.1, e: 5 }, { y: 0.36 * k, w: 0.19, f: 0.095, e: 5 }], 10), 0, -0.02, 0, Math.PI / 2), disc('metal', 0.085, 0.18, 'x', 'dark').translate(0, 0, 0.42 * k));
      const b = joint(a, 0, 0, 0.42 * k);
      put(b, rod('frame', [0, 0, 0], [0, 0, 0.36 * k], 0.065, 0.05), move(loft('sub', [{ y: 0.06, w: 0.17, f: 0.085, e: 5 }, { y: 0.38 * k, w: 0.13, f: 0.06, e: 4 }], 10), 0, -0.015, 0, Math.PI / 2));
      this.fingers.push({ a, b });
    }
    const a = joint(root, -0.46, 0.02, 0.34);
    put(a, disc('metal', 0.12, 0.16, 'y', 'dark'), rod('frame', [0, 0, 0], [-0.02, 0, 0.4], 0.085), move(loft('main', [{ y: 0.06, w: 0.2, f: 0.11, e: 5 }, { y: 0.34, w: 0.19, f: 0.1, e: 5 }], 10), 0, 0, 0, Math.PI / 2), disc('metal', 0.09, 0.18, 'y', 'dark').translate(-0.02, 0, 0.4));
    const b = joint(a, -0.02, 0, 0.4);
    put(b, rod('frame', [0, 0, 0], [0, 0, 0.3], 0.07, 0.055), move(loft('sub', [{ y: 0.05, w: 0.18, f: 0.09, e: 5 }, { y: 0.33, w: 0.13, f: 0.065, e: 4 }], 10), 0, 0, 0, Math.PI / 2));
    this.thumb = { a, b };
    if (arm) put(root, loft('frame', [{ y: -2.6, w: 0.34, f: 0.2 }, { y: 0, w: 0.3, f: 0.17 }]).rotateX(Math.PI / 2), loft('main', [{ y: -2.3, w: 0.66, f: 0.36, b: 0.34, e: 4 }, { y: -1.2, w: 0.78, f: 0.4, b: 0.42, e: 4 }, { y: -0.34, w: 0.56, f: 0.3, b: 0.3, e: 4 }], 16).rotateX(Math.PI / 2), move(slab('sub', [[-0.16, 0.7], [0.16, 0.7], [0.22, -0.5], [-0.22, -0.5]], 0.07), 0, -0.4, -1.2, Math.PI / 2));
    asActor(root);
    this.update(0);
  }
  update(dt: number) {
    this.now += (this.curl - this.now) * Math.min(1, dt * 6);
    for (const [i, { a, b }] of this.fingers.entries()) {
      const k = (this.each[i] += ((this.bend?.[i] ?? this.curl) - this.each[i]) * (dt ? Math.min(1, dt * 6) : 1));
      a.rotation.x = -k * (1.1 + i * 0.05);
      b.rotation.x = -k * 1.35 - 0.06;
    }
    this.thumb.a.rotation.set(-this.now * 0.5, -0.7 + this.now * 0.7, 0);
    this.thumb.b.rotation.set(0, this.now * 1.1, 0);
  }
}

export const schemeOf = (inv: Inventory): Scheme => ({ ...schemes[inv.body.scheme as keyof typeof schemes], ...LOOT });

/** 助けたあとの主人公の機体。左の手のひらにヒナノを乗せ、残った機体を背負う */
export class Carry {
  readonly root = new THREE.Group();
  readonly mech: Mech;
  readonly palm: Palm;
  readonly girl: HumanView;
  /** 腰の高さ。1 で立ち、0.5 でひざをつく */
  hip = 0.945;
  private low = 0.945;
  /** 左腕を前へ出しているか */
  reach = 1;
  /** 手のひらに乗せているか */
  aboard = true;
  /** 手のひらの高さ。人を下ろすときに下げる（m） */
  readonly hold = new THREE.Vector3(0.62, -1.24, 1.5);
  private readonly wrist = new THREE.Vector3();
  private readonly fist = new THREE.Vector3();

  constructor(inv: Inventory, left: Bound | { root: THREE.Group; hatch: Hatch } | null, hooked = false) {
    this.girl = new HumanView(CAST.hinano, true, hooked);
    // 左手を空けるため、左腕の武器は下ろしている
    this.mech = buildPlayer(inv.body, { ...outfitOf(inv), armL: undefined }, inv.type);
    asActor(this.mech.root);
    const { arms, upper } = this.mech;
    const hand = arms!.L.grip.parent!;
    hand.traverse((o) => o instanceof THREE.Mesh && (o.visible = false));
    this.palm = new Palm(schemeOf(inv), false);
    this.palm.root.scale.setScalar(0.96);
    this.root.add(this.mech.root, this.palm.root, this.girl.root);
    if (left instanceof Bound) {
      // おぶさる形で、背に座らせる
      left.sit({ x: 0, y: 0, z: 0 }, 0, 0, -0.12);
      // 脚は後ろへ垂らす。前へ出すと、手のひらのヒナノを隠す
      for (const leg of [left.mech.legL, left.mech.legR]) {
        leg.thigh.rotation.x = 0.16;
        leg.shin.rotation.x = 0.5;
      }
      const r = left.mech.root;
      r.scale.setScalar(0.98);
      r.position.set(0, -0.5, -1.72);
      upper.add(r);
    } else if (left) {
      left.root.scale.setScalar(1.02);
      left.root.rotation.set(0.12, Math.PI, 0);
      left.root.position.set(0, 0.5, -1.7);
      upper.add(left.root);
    }
  }
  /** 手のひらの上の、人の座る所 */
  seat(out = new THREE.Vector3()) {
    return this.palm.root.localToWorld(out.set(0, Palm.TOP, Palm.SEAT));
  }
  update(dt: number, time: number, speed = 0): boolean {
    const { mech, palm, girl, root } = this;
    const stepped = animateMech(mech, { forward: speed, right: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0, aiming: false, tempo: 0.8 }, dt);
    this.low += (this.hip - this.low) * Math.min(1, dt * 1.7);
    if (speed < 0.5 && this.low < 0.93) plant(mech, { L: { fore: 0.2, out: 0.08, turn: 0.1 }, R: { fore: -0.28, out: 0.08, turn: 0.2 } }, this.low, 1);
    const { L } = mech.arms!;
    if (this.reach > 0) {
      blendArm(L, L.reach(this.fist.copy(this.hold), new THREE.Vector3(0.7, -0.7, -0.4), new THREE.Quaternion()), this.reach);
      mech.upper.rotation.y *= 1 - this.reach * 0.6;
    }
    root.updateMatrixWorld(true);
    root.worldToLocal(L.grip.parent!.getWorldPosition(this.wrist));
    palm.root.visible = this.reach > 0.5;
    palm.root.position.copy(this.wrist);
    palm.update(dt);
    if (this.aboard) {
      const p = root.worldToLocal(this.seat());
      // 手の横へ足を下ろして座る
      girl.pose = 'sit';
      girl.root.position.set(p.x + 0.12, p.y - 0.46, p.z);
      girl.root.rotation.y = this.face;
    }
    girl.update(dt, time);
    return stepped;
  }
  /** 手のひらの上で、ヒナノの向く先 */
  face = Math.PI / 2;
}


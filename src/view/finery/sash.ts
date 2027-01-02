import * as THREE from 'three';
import { clothMesh, clothSkin, girth, Hang, Sheet, weave, type Bone } from '../cloth';
import type { Live, LiveParts, Rig, Shape } from '../frame';
import { disc, loft, rod, slab, type V } from '../sculpt';

/**
 * 墨の腰布。腰の後ろから右脇へ回した弧に留め、右脚の外へ長く垂らす、厚い織りの布。
 * 前は開けたまま。噴かした間だけ、裾が後ろの外へ大きく流れて裏を見せる
 */
const mix = THREE.MathUtils.lerp;
const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const INK = { ground: new THREE.Color('#2b2d36'), pale: new THREE.Color('#3b3e4a'), gold: new THREE.Color('#d2a748'), back: new THREE.Color('#6e2a2b') };
let ink: THREE.DataTexture | null = null;
/** 墨色の厚い織り。裾と端に金の線、裾の手前に地と近い色の太い帯。裏は臙脂の無地 */
const inkCloth = () => (ink ??= weave(256, 192, (u, _v, x, y) => {
  const lining = u > 0.5;
  const cx = x % 128;
  const c = (lining ? INK.back : INK.ground).clone();
  if (!lining && y > 118 && y < 150) c.lerp(INK.pale, 0.8);
  if ((y > 176 && y < 186) || (y > 168 && y < 171) || cx > 120 || cx < 7) c.copy(INK.gold).multiplyScalar(lining ? 0.6 : 1);
  return c;
}));
/** 刃のある武器は、休めで肩に担ぐ。ほかの武器は、下ろすと右の腰のすぐ横に来る */
const carried = (hold: Rig['hold']) => ['sword', 'axe', 'great'].includes(hold.R);
/** 弧の向き。u が 0 で腰の真後ろ、1 で右の前寄り。腰の横に武器が来る時は、その後ろで終える */
const turn = (wide: boolean) => (u: number) => mix(2.95, wide ? 5.35 : 4.6, u);
/** 布を留める所。k は帯金（0）から腰の丸みの外（1）まで */
const rail = (S: Shape, wide: boolean) => (u: number, k: number) => {
  const a = turn(wide)(u);
  return P(Math.sin(a) * mix(0.5, 0.86, k) * S.W, mix(0.1, -0.2, k) + Math.sin(Math.PI * k) * 0.04, Math.cos(a) * mix(0.46, 0.66, k));
};
/** 裾の断ち方。列ごとの、布のどこまで描くか。後ろの端は短く、右の腰の下がいちばん長い。open は噴かして開いた度合いで、寄っていた両端がほどけて、裾の幅が広がる */
const hem = (u: number, open: number) => (u < 0.66 ? mix(mix(0.42, SPLAY[0], open), 1, u / 0.66) : mix(1, mix(0.5, SPLAY[1], open), (u - 0.66) / 0.34));
const SPLAY = [0.72, 0.82];
/** ほどけ方の段の数。段ごとに1回だけ計算して使い回す */
const STEPS = 24;
/** 噴かした時に裾を引く力。外と、上と、後ろ。高く持ち上げると、ふだんの後ろの視点では奥へ縮んで細く見えるので、下へ抑える。FAN は右の前寄りの端ほど強く効き、布を右へ開いて、後ろから面を見せる */
const GUST = P(-10, -12, -28);
const FAN = P(-75, 8, 0);

/** 関節に付いた形を囲む太さ。長い向きの芯と、そこからいちばん遠い点。腕そのものが武器の物も、握った銃も、これで測る */
function barrel(joint: THREE.Object3D): Bone | null {
  const box = new THREE.Box3();
  for (const o of joint.children) if (o instanceof THREE.Mesh) box.union(new THREE.Box3().setFromBufferAttribute((o.geometry as THREE.BufferGeometry).getAttribute('position') as THREE.BufferAttribute));
  if (box.isEmpty()) return null;
  const size = box.getSize(new THREE.Vector3());
  const long = size.y > size.z ? 'y' : 'z';
  const a = box.getCenter(new THREE.Vector3());
  const b = a.clone();
  const r = (size.x + (long === 'y' ? size.z : size.y)) / 4;
  a[long] = box.min[long] + r;
  b[long] = box.max[long] - r;
  return { joint, a, b, r: r + 0.06 };
}

function sideCloth({ at, S, material }: LiveParts, hold: Rig['hold']): Live {
  const bone = (joint: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number): Bone => ({ joint, a, b, r });
  /** 布は、いつも右腕と武器の後ろに置く。脚と銃の間には入るすき間が無く、外へ回ると武器を隠す */
  const behind = P(0.35, 0, -1);
  const wide = carried(hold);
  const bones: Bone[] = [
    bone(at.pelvis, P(-0.3 * S.W, -0.02, 0), P(0.3 * S.W, -0.02, 0), 0.46),
    ...[at.forearmR, ...(wide ? [] : [at.gripR])].flatMap((o) => { const b = barrel(o); return b ? [{ ...b, over: behind }] : []; }),
    // 脚は最後に見る。腕と脚の両方に押された時は、脚に刺さらないほうを選ぶ
    ...([[at.thighL, at.shinL], [at.thighR, at.shinR]] as const).flatMap(([t, s]) => [bone(t, P(0, -0.1, 0), P(0, -S.thigh, 0), girth(t, -0.3, -S.thigh + 0.3) + 0.07), bone(s, P(0, -0.1, 0), P(0, -S.shin * 0.8, 0), girth(s, -0.2, -S.shin * 0.8) + 0.05)]),
  ];
  const pin = rail(S, wide);
  const top = Array.from({ length: 12 }, (_, i) => pin(i / 12, 1).distanceTo(pin((i + 1) / 12, 1))).reduce((a, b) => a + b);
  // 揺れは四角い布で計算し、描く時に裾を斜めに断つ。長さを列ごとに大きく変えて計算すると、布が丸まってしまう
  const cloth = new Hang(at.pelvis, { pin, long: (u) => (mix(3.9, 3.7, u) * (S.thigh + S.shin)) / 4.05, wide: (v) => top * mix(1, 1.22, v), shear: 0.35, heavy: 1.9 }, bones);
  const sheet = new Sheet(24, 18, 0.08, 1);
  const { nu, nv } = sheet;
  const cuts: Float32Array[] = [];
  const cutAt = (open: number) => {
    const n = Math.round(open * STEPS);
    if (!cuts[n]) {
      const places = (cuts[n] = Hang.places(nu, nv));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const k = (i * nv + j) * 4;
        const b = (places[k + 1] + places[k + 3]) * hem(i / (nu - 1), n / STEPS);
        places[k + 1] = Math.min(8, Math.floor(b));
        places[k + 3] = b - places[k + 1];
      }
    }
    return cuts[n];
  };
  let open = 0;
  const mesh = clothMesh(sheet.geo, clothSkin(inkCloth()));
  const draw = () => {
    cloth.draw(sheet, cutAt(open));
    sheet.measure();
    const { at: p, normal, shade } = sheet;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const k = i * nv + j;
      const u = i / (nu - 1);
      // 厚い布なので、ひだは少なく深く。両端は寝かせて、金の線をまっすぐ見せる
      const w = Math.sin(u * 2.5 * Math.PI * 2 + 0.6) * Math.sin(Math.PI * u) ** 0.6;
      const v = j / (nv - 1);
      // 垂れている間は、ひだを大きく寄せる。1枚の板のように見せない
      const deep = mix(0.01, mix(0.19, 0.08, open), Math.min(1, v * 1.5));
      shade[k] = 0.88 + mix(0.3, 0.18, open) * w * Math.min(1, v * 3);
      for (let q = 0; q < 3; q++) p[k * 3 + q] += normal[k * 3 + q] * (deep * w + 0.05 + deep * 0.4);
    }
    sheet.commit();
    (mesh.material as THREE.MeshToonMaterial).color.copy(material.color);
  };
  return {
    mesh,
    opens: true,
    set root(o: THREE.Object3D) { cloth.root = o; },
    settle() {
      open = 0;
      cloth.gust.set(0, 0, 0);
      cloth.fan.set(0, 0, 0);
      cloth.settle();
      draw();
    },
    step(dt, on) {
      // 厚い布なので、ひと息遅れて持ち上がり、ゆっくり落ちる
      open += ((on ? 1 : 0) - open) * (1 - Math.exp(-dt * (on ? 6 : 3.5)));
      cloth.gust.copy(GUST).multiplyScalar(open);
      cloth.fan.copy(FAN).multiplyScalar(open);
      cloth.step(dt);
      draw();
    },
  };
}

export function sash(r: Rig, S: Shape) {
  const q = S.W;
  r.live.push({ joint: 'pelvis', make: (p) => sideCloth(p, r.hold) });
  const wide = carried(r.hold);
  const at = rail(S, wide);
  // 腰に巻く細い帯金と、布を留める弧の軸
  const arc = Array.from({ length: 11 }, (_, i) => at(i / 10, 0.12).add(P(0, 0.05, 0)).toArray() as V);
  r.add('pelvis', loft('dark', [{ y: 0.01, w: 0.84 * q, f: 0.4, e: 5 }, { y: 0.046, w: 0.9 * q, f: 0.43, e: 5 }, { y: 0.154, w: 0.9 * q, f: 0.43, e: 5 }, { y: 0.19, w: 0.84 * q, f: 0.4, e: 5 }], 20), ...arc.slice(1).map((p, i) => rod('metal', arc[i], p, 0.06)));
  /** 弧の上の u の所に、外を向けて金具を置く */
  const clamp = (u: number, size: number, big: boolean) => {
    const a = turn(wide)(u);
    const c = at(u, 0.15);
    const on = (g: THREE.BufferGeometry, out: number) => g.scale(size, size, 1).rotateY(a).translate(c.x + Math.sin(a) * (out + 0.26), c.y, c.z + Math.cos(a) * (out + 0.26));
    const plate: [number, number][] = [[-0.2, 0.24], [0.2, 0.24], [0.3, 0.08], [0.24, -0.24], [0, -0.38], [-0.24, -0.24], [-0.3, 0.08]];
    // 鋼の枠、金の板、真ん中の小さな留め軸。軸を太く黒くすると、離れて見た時に目玉に見える
    r.add('pelvis', on(slab('metal', plate, 0.12), 0), on(slab('accent', plate.map(([x, y]) => [x * 0.68, y * 0.68]), 0.06), 0.11), rod('metal', [0, 0.1, 0], [c.x + Math.sin(a) * 0.3, c.y + 0.1, c.z + Math.cos(a) * 0.3], 0.08));
    if (big) r.add('pelvis', on(disc('metal', 0.055, 0.08, 'z', 'accent'), 0.19));
  };
  clamp(0.06, 0.62, false);
  clamp(0.48, 1.25, true);
  clamp(0.9, 0.75, false);
}

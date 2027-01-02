import * as THREE from 'three';
import type { Slot } from '../core/inventory';
import { clothMesh, clothSkin, Hang, Sheet, Stack, Streams, STRIP_KNOTS, weave, type Bone, type Strip } from './cloth';
import type { Live, LiveParts, Rig, Shape } from './frame';
import { cable, disc, join, loft, move, paint, pair, retint, rod, shell, slab, type V } from './sculpt';

/**
 * 見た目で選ぶ装い。敵の部品ではなく、人がマガネのために作った物（W58）。
 * 布は配色に合わせて変えず、いつも同じ色に染めておく
 */
const mix = THREE.MathUtils.lerp;
const color = (c: string) => new THREE.Color(c);

// ---- 片身の長布 ----

const INDIGO = { top: color('#20336e'), hem: color('#4169b4'), thread: color('#f2eee0'), back: color('#4c63a0'), backHem: color('#7f9cce') };
let indigo: THREE.DataTexture | null = null;
/** 藍の布。裾へ向けて淡く染め、白い糸で菱形の縫い模様を入れる */
const indigoCloth = () => (indigo ??= weave(256, 160, (u, v, x, y) => {
  const lining = u > 0.5;
  const c = lining ? INDIGO.back.clone().lerp(INDIGO.backHem, v) : INDIGO.top.clone().lerp(INDIGO.hem, Math.max(0, v * 1.5 - 0.5));
  const cx = x % 128;
  // 縫い目は途切れさせ、描いた線ではなく糸に見せる
  const gap = (k: number) => k % 8 < 6;
  let sewn = (y >= 153 && y < 157) || (y >= 100 && y < 104);
  if (y > 104 && y < 153) {
    // 大きな菱形を3つ。小さい画面でも形が残る太さにする
    const d = Math.abs(((cx + 0.5) % 42.67) - 21.3) / 21.3 + Math.abs(y - 128.5) / 24.5;
    sewn = Math.abs(d - 0.86) < 0.11 || d < 0.3;
  }
  if ((cx < 6 && cx > 2) || (cx > 121 && cx < 125)) sewn ||= gap(y);
  if (sewn) c.lerp(INDIGO.thread, lining ? 0.55 : 0.95);
  return c;
}));

/** 腕の、布で覆う側。胸から見て、左の外と上、少し後ろ */
const OVER = new THREE.Vector3(0.8, 0.5, -0.3);
/** 布のひだの数と深さ */
const PLEAT = { n: 5, top: 0.02, hem: 0.1 };

/** 布を留める所。えりの線（k が 0）から、肩の丸みの外（k が 1）まで。u は 0 が前、1 が背中 */
const collar = (S: Shape) => (u: number, k = 0) => {
  const a = mix(0.9, -1.45, u);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const neck = new THREE.Vector3((0.2 + 0.4 * c) * S.W, 1.2 + 0.06 * c, 0.02 + 0.46 * s);
  if (!k) return neck;
  const L = S.limb;
  // 背中の側は、背骨の近くまで寄せて、後ろ姿を広く覆う
  const spine = Math.max(0, -s) ** 2;
  const edge = new THREE.Vector3(mix(S.shoulder * 0.86 + 0.16 + c * 0.62 * L, 0.42 * S.W, spine * 0.9), mix(0.84, 0.72, spine), s * mix(0.62 * L, 0.66, spine));
  return neck.lerp(edge, k).add(new THREE.Vector3(0, Math.sin(Math.PI * k) * 0.3 * (1 - spine * 0.6), 0));
};

/** 腕に付いている物の太さ。軸からいちばん遠い点を、関節のすぐ下の形から測る */
function girth(joint: THREE.Object3D, from: number, to: number): number {
  let r = 0;
  for (const o of joint.children) if (o instanceof THREE.Mesh) {
    const p = o.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = o.position.y + p.getY(i);
      if (y < from && y > to) r = Math.max(r, Math.hypot(o.position.x + p.getX(i), o.position.z + p.getZ(i)));
    }
  }
  return Math.min(1.1, r);
}

function longCloth({ at, S, material, worn, share }: LiveParts): Live {
  const L = S.limb;
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const bone = (joint: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number): Bone => ({ joint, a, b, r });
  const bones = [
    bone(at.chest, P(-0.3 * S.W, 0.55, 0.02), P(0.36 * S.W, 0.6, 0.02), 0.56),
    bone(at.chest, P(-0.2 * S.W, 0.98, 0), P(0.5 * S.W, 1.0, 0), 0.36),
    bone(at.pelvis, P(-0.2 * S.W, 0, 0), P(0.2 * S.W, 0, 0), 0.46),
    bone(at.shoulderL, P(0.02, 0.06, 0), P(0.2, 0.1, 0), 0.52 * L),
    // 腕は布の下に置く。布がどの向きから来ても、腕の外側へ戻す
    { ...bone(at.shoulderL, P(0, -0.15, 0), P(0, -S.upper, 0), Math.max(0.36 * L, girth(at.shoulderL, -0.35, -S.upper - 0.2)) + 0.05), over: OVER },
    { ...bone(at.forearmL, P(0, 0.4, 0), P(0, -S.fore - 0.35 * L, 0), girth(at.forearmL, 0.6, -S.fore) + 0.05), over: OVER },
    bone(at.thighL, P(0, -0.1, 0), P(0, -S.thigh, 0), 0.42 * L),
    bone(at.shinL, P(0, -0.1, 0), P(0, -S.shin * 0.7, 0), 0.42 * L),
    bone(at.thighR, P(0, -0.1, 0), P(0, -S.thigh, 0), 0.4 * L),
    ...(worn.has('back') && !share.back ? [bone(at.chest, P(-0.2 * S.W, 0.5, -0.85), P(0.34 * S.W, 0.5, -0.85), 0.42)] : []),
    ...(worn.has('waist') ? [bone(at.pelvis, P(0.2 * S.W, -0.1, 0), P(0.35 * S.W, -0.6, 0), 0.55)] : []),
  ];
  // 肩からひざまで。前を短く、後ろを長くして、裾を斜めに流す
  const full = S.thigh + 2.1;
  const pin = collar(S);
  const top = Array.from({ length: 12 }, (_, i) => pin(i / 12, 1).distanceTo(pin((i + 1) / 12, 1))).reduce((a, b) => a + b);
  const hang = new Hang(at.chest, { pin, long: (u) => full * (0.82 + 0.22 * u), wide: (v) => top * mix(1, 1.5, v) }, bones);
  const sheet = new Sheet(36, 22, 0.05, 1);
  const places = Hang.places(sheet.nu, sheet.nv);
  const mesh = clothMesh(sheet.geo, clothSkin(indigoCloth()));
  const draw = () => {
    hang.draw(sheet, places);
    sheet.measure();
    const { at: p, normal, shade, nu, nv } = sheet;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = i / (nu - 1);
      const v = j / (nv - 1);
      const k = i * nv + j;
      // 上は細かく寄せ、裾へ向けて大きく波打たせる
      const w = Math.sin(u * PLEAT.n * Math.PI * 2 + Math.sin(u * 9) * 0.7 + v * 0.5);
      const deep = mix(PLEAT.top, PLEAT.hem, v ** 0.8) * w;
      shade[k] = 0.88 + 0.16 * w;
      for (let q = 0; q < 3; q++) p[k * 3 + q] += normal[k * 3 + q] * (deep + 0.05);
    }
    sheet.commit();
    (mesh.material as THREE.MeshToonMaterial).color.copy(material.color);
  };
  return {
    mesh,
    set root(o: THREE.Object3D) { hang.root = o; },
    settle() {
      if (share.back) hang.wall = 0.25;
      hang.settle();
      draw();
    },
    step(dt) {
      if (hang.wall !== null) hang.wall = 0.25 + 0.2 * share.open;
      hang.step(dt);
      draw();
    },
  };
}

function drape(r: Rig, S: Shape) {
  const pin = collar(S);
  const W = S.W;
  r.live.push({ joint: 'chest', make: longCloth });
  // 布の下に隠れる左の肩当てを、薄い受けに替える
  r.drop('padL');
  r.add('shoulderL', move(shell('sub', [{ y: -0.24, w: 0.4 * S.limb, f: 0.3 * S.limb }, { y: 0.04, w: 0.46 * S.limb, f: 0.34 * S.limb }, { y: 0.2, w: 0.3 * S.limb, f: 0.2 * S.limb }]), 0.1, 0.02, 0, 0, 0, 0.16));
  // 布の端を巻き込んだ、太い襟
  const ring = Array.from({ length: 9 }, (_, i) => pin(i / 8).toArray() as V);
  r.add('chest', ...ring.slice(1).map((p, i) => rod('main', ring[i], p, 0.12 + 0.02 * Math.sin(i * 2), 0.12 + 0.02 * Math.sin(i * 2 + 2))));
  const a = ring[0];
  // 胸を斜めに渡る2本の紐と、右肩の軽い留め具
  const b: V = [-0.66 * W, 0.98, 0.4];
  r.add('chest', cable('accent', a, b, [0.1, -0.16, 0.34], 0.045), cable('accent', [a[0], a[1] - 0.06, a[2] + 0.02], [b[0], b[1] - 0.14, b[2]], [0.06, -0.36, 0.5], 0.04));
  r.add('chest', move(disc('metal', 0.15, 0.1, 'z', 'accent'), a[0], a[1] - 0.02, a[2] + 0.1, -0.3, 0.3), move(disc('metal', 0.11, 0.08, 'z', 'accent'), b[0], b[1] - 0.05, b[2] + 0.06, -0.2, -0.5));
  r.add('shoulderR', move(shell('main', [{ y: 0.02, w: 0.46, f: 0.34 }, { y: 0.1, w: 0.44, f: 0.32 }, { y: 0.22, w: 0.3, f: 0.22 }]), -0.14, 0.16, 0, 0, 0, -0.2));
}

// ---- 吹き流し ----

/** 布の色。上の1枚から順に、地と縫い。色を替えるときは、ここだけを直す */
const DYES = [['#f4ecda', '#35508f'], ['#bdbab6', '#35508f'], ['#6f7178', '#f4ecda'], ['#2a2c36', '#f4ecda']].map(([c, t]) => ({ cloth: color(c), thread: color(t) }));
/** 1枚の絵の大きさ */
const BAND = { w: 64, h: 128 };
let bands: THREE.DataTexture | null = null;
/** 4枚分の布を縦に並べた絵。裾に縫いを2本と、両端に細い縫い */
const bandCloth = () => (bands ??= weave(BAND.w * 2, BAND.h * DYES.length, (u, _, x, y) => {
  const { cloth, thread } = DYES[Math.floor(y / BAND.h)];
  const v = (y % BAND.h) / BAND.h;
  const cx = x % BAND.w;
  const c = cloth.clone().multiplyScalar(u > 0.5 ? 0.72 : 0.9 + 0.1 * v);
  const edge = cx > 4 && cx < 8 || cx > BAND.w - 8 && cx < BAND.w - 4;
  if ((v > 0.9 && v < 0.935) || (v > 0.84 && v < 0.86 && cx % 10 < 7) || (edge && y % 9 < 6 && v > 0.1)) c.lerp(thread, u > 0.5 ? 0.5 : 0.9);
  return c;
}));

/**
 * 布を1枚ずつ決める。side は 1 が左、-1 が右。dye は DYES の番号。
 * root は骨の付け根（外へ、上へ）、out は真後ろから外への向き、up は出だしの上向き、fall は先までに垂れる角度、roll は布の面の傾き（0 で水平）。
 * 付け根を1点に集めたり、左右や間隔をそろえたりすると、羽か扇に見える。どれも外し、先を垂らして布の束に見せる
 */
const STRIPS = [
  { side: 1, dye: 0, root: [0.24, 0.72], out: 0.2, up: 0, fall: 1.35, long: 3.3, wide: 0.66, roll: 0.35 },
  { side: 1, dye: 1, root: [0.42, 1.12], out: 0.85, up: -0.1, fall: 1.2, long: 4.5, wide: 0.72, roll: 1.05 },
  { side: 1, dye: 2, root: [0.4, 0.36], out: 0.8, up: -0.4, fall: 0.8, long: 2.6, wide: 0.56, roll: 1.2 },
  { side: 1, dye: 3, root: [0.06, 0.95], out: 0.45, up: -0.7, fall: 0.6, long: 3.4, wide: 0.46, roll: 0.8 },
  { side: -1, dye: 0, root: [0.34, 0.98], out: 0.32, up: 0, fall: 1.5, long: 4.7, wide: 0.7, roll: 0.5 },
  { side: -1, dye: 1, root: [0.44, 0.5], out: 0.9, up: -0.3, fall: 1.1, long: 3.3, wide: 0.72, roll: 1.1 },
  { side: -1, dye: 2, root: [0.3, 0.2], out: 0.55, up: -0.6, fall: 0.6, long: 2.2, wide: 0.54, roll: 0.9 },
  { side: -1, dye: 3, root: [0.04, 0.74], out: 0.15, up: -0.7, fall: 0.6, long: 3.9, wide: 0.44, roll: 0.4 },
];
/** 布が出る順。左右で互い違いにする */
const ORDER = [0, 3, 2, 6, 1, 4, 5, 7];
/** 骨の長さと下がり。蝶番の左右の位置と、そこを軸に後ろへ開く角度（たたむ、開く） */
const RIB = { long: 0.5, dip: 0.3, hinge: 0.2, shut: 0.12, open: 0.95 };

function streamers({ at, S, scheme, material, share }: LiveParts): Live {
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const q = S.W;
  const strips: Strip[] = STRIPS.map((k) => {
    const line = [P(0, 0, 0)];
    for (let j = 1; j < STRIP_KNOTS; j++) {
      const d = (j - 0.5) / (STRIP_KNOTS - 1);
      // 後ろへ行くほど真後ろへ寄り、先は下へ垂れる。正面と狙う先を隠さないため
      const out = k.out * (1 - 0.45 * d);
      const up = k.up - k.fall * d ** 1.3;
      line.push(line[j - 1].clone().add(P(k.side * Math.cos(up) * Math.sin(out), Math.sin(up), -Math.cos(up) * Math.cos(out)).multiplyScalar(k.long / (STRIP_KNOTS - 1))));
    }
    const flat = P(-1, 0, 0.25 * k.side).normalize();
    const across = P(-Math.cos(k.out) * Math.cos(k.roll), k.side * Math.sin(k.roll), -k.side * Math.sin(k.out) * Math.cos(k.roll)).normalize();
    return { long: k.long, wide: k.wide, tip: P(0, 0, 0), line, across, flat, open: 0, back: -1.22 + k.dye * 0.09 };
  });
  const sim = new Streams(at.chest, strips, [at.shinL, at.shinR, at.footL, at.footR]);
  const sheets = strips.map(() => new Sheet(7, 18, 0.035, 1));
  const stack = new Stack(sheets, (i) => STRIPS[i].dye, DYES.length);
  const cloth = clothSkin(bandCloth());
  const mesh = clothMesh(stack.geo, cloth);
  // 骨は片側を1つの形にまとめ、背骨の横の蝶番で、門のように後ろへ開く
  const ribs = [1, -1].map((side) => {
    const list = STRIPS.filter((k) => k.side === side).map(({ root: [x, y] }) => move(loft('main', [{ y: 0, w: 0.15, f: 0.07, e: 3 }, { y: RIB.long * 0.6, w: 0.11, f: 0.06, e: 3 }, { y: RIB.long, w: 0.07, f: 0.05, e: 3 }], 8), side * (x - RIB.hinge) * q, y, 0, 0, 0, -side * (Math.PI / 2 + RIB.dip)));
    const g = join(list);
    retint(g, 'lacquer');
    const o = paint([g], scheme, material);
    o.position.set(side * RIB.hinge * q, 0, -0.84);
    mesh.add(o);
    return o;
  });
  let lift = 0;
  let since = 0;
  let was = false;
  const bones = () => {
    ribs.forEach((o, i) => {
      o.rotation.y = (i ? -1 : 1) * mix(RIB.shut, RIB.open, lift);
      o.updateMatrix();
    });
    strips.forEach((s, i) => {
      const { root: [x, y], side, dye } = STRIPS[i];
      const reach = RIB.long * 0.88;
      s.tip.set(side * ((x - RIB.hinge) * q + Math.cos(RIB.dip) * reach), y - Math.sin(RIB.dip) * reach, 0).applyMatrix4(ribs[side > 0 ? 0 : 1].matrix);
      // たたんだときは、淡い布ほど外の後ろに重なる
      s.tip.z -= (1 - lift) * (0.2 - dye * 0.05);
    });
  };
  const draw = () => {
    strips.forEach((_, i) => sim.draw(i, sheets[i], 0.055, i % 2 ? 0.55 : -0.45));
    stack.commit();
    cloth.color.copy(material.color);
  };
  return {
    mesh,
    opens: true,
    set root(o: THREE.Object3D) { sim.root = o; },
    settle() {
      lift = since = 0;
      was = false;
      for (const s of strips) s.open = 0;
      bones();
      sim.settle();
      draw();
    },
    step(dt, on) {
      if (dt <= 0) return;
      if (on !== was) since = 0;
      was = on;
      since += dt;
      lift += ((on ? 1 : 0) - lift) * (1 - Math.exp(-dt * (on ? 15 : 5)));
      strips.forEach((s, i) => {
        // 1枚ずつ遅れて出て、止まるとすぐ続けて落ちる。遅らせすぎると、片側だけが横へ張って残る
        const n = ORDER[i];
        if (since > n * (on ? 0.04 : 0.02)) s.open += ((on ? 1 : 0) - s.open) * (1 - Math.exp(-dt * (on ? 9 : 13)));
      });
      share.open = lift;
      bones();
      sim.step(dt);
      draw();
    },
  };
}

function stream(r: Rig, S: Shape) {
  const q = S.W;
  r.live.push({ joint: 'chest', make: streamers });
  // 骨の並ぶ漆の背板と、それを胸へ結ぶ白い紐
  r.add('chest', move(slab('main', [[-0.2 * q, 0.5], [-0.1 * q, 0.64], [0.1 * q, 0.64], [0.2 * q, 0.5], [0.16 * q, -0.4], [0.07 * q, -0.6], [-0.07 * q, -0.6], [-0.16 * q, -0.4]], 0.16, [0.5, 0.05]), 0, 0.62, -0.62, 0.03, Math.PI));
  r.add('chest', ...pair(move(rod('metal', [0, -0.05, 0], [0, 1.25, 0], 0.06), RIB.hinge * q, 0, -0.84)), ...pair(cable('accent', [0.2 * q, 1.2, -0.66], [0.44 * q, 1.16, 0.2], [0.06, 0.12, 0], 0.05)));
}

/** 装備の名前ごとの形。gear.ts が取り込む */
export const FINERY: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>> = { shoulder: { drape }, back: { stream } };

import * as THREE from 'three';
import { clothMesh, clothSkin, flow, Sheet, Stack, Streams, weave, type Strip } from '../cloth';
import type { Live, LiveParts, Rig, Shape } from '../frame';
import { cable, disc, loft, move, rod, type V } from '../sculpt';

/**
 * 流れ緒の冠。額に巻いた帯の後ろから、組紐と細い布の束が流れる。
 * 束は左寄りの高い所に6本、右のうなじに2本。左右をそろえず、長さも1本ずつ変える
 */
const color = (c: string) => new THREE.Color(c);
/** 糸の色。根元、先、組み目。上から、広い布、平たい組紐、丸い組紐 */
const YARN = [
  { root: color('#6e1730'), tip: color('#c93a55'), knit: color('#4e1026'), cord: false },
  { root: color('#e9e1c6'), tip: color('#f3edda'), knit: color('#a83350'), cord: true },
  { root: color('#2a1a2c'), tip: color('#47294a'), knit: color('#9a7f9c'), cord: true },
];
const BAND = { w: 48, h: 192 };
let yarn: THREE.DataTexture | null = null;
const yarnCloth = () => (yarn ??= weave(BAND.w * 2, BAND.h * YARN.length, (u, _, x, y) => {
  const { root, tip, knit, cord } = YARN[Math.floor(y / BAND.h)];
  const v = (y % BAND.h) / BAND.h;
  const cx = Math.abs((x % BAND.w) - BAND.w / 2);
  const c = root.clone().lerp(tip, Math.max(0, v * 1.5 - 0.35));
  // 組紐は山形の組み目、布は両端の細い縁。房の手前に、糸を巻いた結び目
  if (cord && v < 0.84 && (y % BAND.h + cx * 0.9) % 20 < 7) c.lerp(knit, 0.6);
  if (!cord && cx > BAND.w / 2 - 6) c.lerp(knit, 0.6);
  if (cord && v > 0.84 && v < 0.89) c.copy(knit);
  // 房は糸ごとに明るさを変える
  if (cord && v >= 0.89) c.multiplyScalar(x % 8 < 3 ? 0.72 : 1);
  return c.multiplyScalar(u > 0.5 ? 0.78 : 1);
}));

/** 束の出る所。頭の関節から見た、筒の根元と先 */
const HIGH: [V, V] = [[0.05, 0.4, -0.2], [0.17, 0.84, -0.5]];
const LOW: [V, V] = [[-0.16, 0.16, -0.24], [-0.3, 0.1, -0.46]];
/**
 * 1本ずつの決まり。at は束の先からのずれ、exit は出る向き、out、up、fall は噴かしたときに流れる線（cloth.ts の flow）。
 * 向きを等しい間隔で開くと扇に見えるので、ほぼ同じ後ろへ向けて、垂れ方と長さで分ける
 */
const LOCKS = [
  { from: HIGH, yarn: 0, long: 4.9, wide: 0.34, at: [0.02, 0.03], exit: [0.16, 0.5, -0.85], side: 1, out: 0.16, up: 0.1, fall: 0.95 },
  { from: HIGH, yarn: 0, long: 3.7, wide: 0.28, at: [0.07, -0.05], exit: [0.32, 0.36, -0.88], side: 1, out: 0.36, up: -0.05, fall: 1.15 },
  { from: HIGH, yarn: 1, long: 4.3, wide: 0.14, at: [-0.05, 0.05], exit: [0.04, 0.6, -0.8], side: 1, out: 0.05, up: 0.2, fall: 1.2 },
  { from: HIGH, yarn: 2, long: 5.2, wide: 0.16, at: [0.0, -0.06], exit: [0.15, 0.5, -0.85], side: -1, out: 0.08, up: -0.1, fall: 0.7 },
  { from: HIGH, yarn: 2, long: 2.9, wide: 0.15, at: [0.1, 0.04], exit: [0.42, 0.34, -0.84], side: 1, out: 0.5, up: 0.05, fall: 1.45 },
  { from: HIGH, yarn: 1, long: 3.1, wide: 0.14, at: [-0.08, -0.03], exit: [-0.1, 0.42, -0.85], side: -1, out: 0.24, up: -0.1, fall: 1.3 },
  { from: LOW, yarn: 0, long: 2.5, wide: 0.24, at: [-0.02, 0.02], exit: [-0.45, 0.1, -0.88], side: -1, out: 0.42, up: -0.25, fall: 0.9 },
  { from: LOW, yarn: 1, long: 3.3, wide: 0.17, at: [0.03, -0.03], exit: [-0.2, 0.15, -0.95], side: -1, out: 0.28, up: -0.3, fall: 0.7 },
] as { from: [V, V]; yarn: number; long: number; wide: number; at: [number, number]; exit: V; side: 1 | -1; out: number; up: number; fall: number }[];
/** 噴かしたとき、決まった線へ寄せる強さ。弱くして、風に流れる動きを残す */
const HELD = 0.6;
/** 布は先をしだいに細く。組紐は同じ太さのまま、先の房だけが開く */
const widthOf = (cord: boolean) => (d: number) => (cord ? (d < 0.84 ? 1 : d < 0.89 ? 0.85 : 1 + (d - 0.89) * 13) : (0.45 + 0.55 * Math.min(1, d * 4)) * (1 - 0.5 * Math.max(0, d - 0.55) / 0.45));

function locks({ at, scheme: _, material, worn }: LiveParts): Live {
  const strips: Strip[] = LOCKS.map((k, i) => ({
    long: k.long, wide: k.wide, tip: new THREE.Vector3(), line: flow(k), exit: new THREE.Vector3(...k.exit).normalize(),
    across: new THREE.Vector3(-Math.cos(0.5 + i * 0.7), k.side * Math.sin(0.5 + i * 0.7) * 0.8, 0).normalize(),
    flat: new THREE.Vector3(-1, 0, [0.3, -0.5, 0.2, 0.6, -0.3, 0.1, -0.4, 0.5][i]).normalize(),
    open: 0, back: (worn.has('back') ? -1.5 : -0.92) - (i % 4) * 0.07,
  }));
  const sim = new Streams(at.chest, strips, [at.shinL, at.shinR, at.footL, at.footR]);
  const sheets = LOCKS.map((k) => new Sheet(YARN[k.yarn].cord ? 4 : 6, 20, YARN[k.yarn].cord ? 0.11 : 0.04, 1));
  const stack = new Stack(sheets, (i) => LOCKS[i].yarn, YARN.length);
  const cloth = clothSkin(yarnCloth());
  const mesh = clothMesh(stack.geo, cloth);
  const spot = new THREE.Vector3();
  // 付け根は頭と一緒に動かし、揺れは胸の枠で計算する。頭を振っても、束が背中を突き抜けない
  const roots = () => {
    at.head.updateMatrix();
    LOCKS.forEach((k, i) => strips[i].tip.copy(spot.set(k.from[1][0] + k.at[0], k.from[1][1] + k.at[1], k.from[1][2]).applyMatrix4(at.head.matrix)));
  };
  const draw = () => {
    LOCKS.forEach((k, i) => {
      const { cord } = YARN[k.yarn];
      sim.draw(i, sheets[i], cord ? 0 : 0.035, cord ? 0 : i % 2 ? 0.3 : -0.3, widthOf(cord));
    });
    stack.commit();
    cloth.color.copy(material.color);
  };
  let open = 0;
  return {
    mesh,
    opens: true,
    set root(o: THREE.Object3D) { sim.root = o; },
    settle() {
      open = 0;
      for (const s of strips) s.open = 0;
      roots();
      sim.settle();
      draw();
    },
    step(dt, on) {
      if (dt <= 0) return;
      open += ((on ? HELD : 0) - open) * (1 - Math.exp(-dt * (on ? 7 : 5)));
      for (const s of strips) s.open = open;
      roots();
      sim.step(dt);
      draw();
    },
  };
}

export function plume(r: Rig, _S: Shape) {
  // 額に巻いた帯。右へ傾け、上に淡い紐を重ねる
  const hoop = (tone: 'main' | 'accent', y: number, h: number, k: number) => move(loft(tone, [{ y: y - h, w: 0.47 * k, f: 0.29 * k, b: 0.36 * k, e: 2.6 }, { y, w: 0.49 * k, f: 0.3 * k, b: 0.37 * k, e: 2.6 }, { y: y + h, w: 0.45 * k, f: 0.27 * k, b: 0.35 * k, e: 2.6 }], 20, 1), 0, 0, 0, -0.08, 0, 0.1);
  r.add('head', hoop('main', 0.42, 0.075, 1), hoop('accent', 0.42, 0.022, 1.05));
  // 束をくくる筒。糸を3か所に巻き、根元は帯の結び目に埋める
  for (const [[a, b], R] of [[HIGH, 0.13], [LOW, 0.1]] as const) {
    const at = (k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    r.add('head', rod('main', at(-0.1), at(0.5), R * 1.15, R * 0.8), rod('main', at(0.5), at(1.06), R * 0.8, R * 1.3));
    for (const k of [0.3, 0.46, 0.62]) r.add('head', rod('accent', at(k - 0.05), at(k + 0.05), R * 1.02));
  }
  // 結び目から横へ出る、2つの輪
  const k: V = [0.2, 0.44, -0.24];
  r.add('head', cable('accent', k, [0.44, 0.34, -0.2], [0.16, 0.34, -0.06], 0.045), cable('accent', [0.44, 0.34, -0.2], k, [0.1, -0.22, -0.02], 0.045), move(disc('accent', 0.09, 0.1, 'x', 'main'), ...k));
  r.live.push({ joint: 'chest', make: locks });
}

import * as THREE from 'three';
import enemy from '../../data/enemies/gauger.json';
import { kitOf, type Frame } from '../../core/gauge';
import { HOLES, holeOf, passes } from '../../core/foes/gauger';
import type { World } from '../../core/world';
import type { MechSpec } from '../../core/look';
import { damp } from '../../core/math';
import type { Params } from '../../core/foes';
import type { Rig, Shape } from '../frame';
import { held } from '../held';
import { ACTOR, asActor, MAIN_ONLY, overlay } from '../layers';
import type { Mech } from '../mechModel';
import { cable, disc, join, loft, move, nozzle, pair, rod, shell, slab, type Tone, type V } from '../sculpt';
import { armor, box, solid, toon } from '../shapes';
import { cutaway } from '../stage';
import { skeleton } from './skeleton';
import { Loose } from './titan';

const P = enemy.special as unknown as Params;
const PART = '#e08a34';
const BODY = '#46544c';
const RIB = '#7f8f76';
const DARK = '#1f2a24';
const LIT = '#d8f06a';
const RED = '#ff5a3c';
/** 抜ける先を教える印の色。赤は閉じる所だけに使う */
const SAFE = '#8ff7df';
/** 柱の、中心からの横の距離と、胴の高さ（どちらも大きさを掛ける前） */
const POST = 8.5;
const HUNG = 7.2;
const SCALE = enemy.scale;

export interface Gauge {
  /** core の mem をそのまま見る。枠、腕、帯の場所と秒数を読む */
  mem: Record<string, number>;
  /** 自機と、いまのカメラ。抜ける向きの印を置くのに使う */
  me: { x: number; y: number; z: number } | null;
  camera: THREE.Camera | null;
  /** 空振りした部位の番（core の種類の番号）と、残り秒数 */
  dry: { kind: number; left: number };
}
export const gaugeOf = (m: Mech) => m.root.userData.gauge as Gauge;

/** 左右の幅いっぱいの四角から、空いた所を除いた残り */
function closed(k: number): [number, number, number, number][] {
  const [x0, x1, y0, y1] = holeOf(P, k);
  const [W, T] = [P.edge, P.top];
  return ([[-W, x0, 0, T], [x1, W, 0, T], [Math.max(-W, x0), Math.min(W, x1), y1, T], [Math.max(-W, x0), Math.min(W, x1), 0, y0]] as [number, number, number, number][]).filter(([a, b, c, d]) => b - a > 0.5 && d - c > 0.5);
}
/** 枠の板。同じ大きさの板を、骨に沿って並べる */
function panels(k: number): THREE.BufferGeometry[] {
  return closed(k).flatMap(([a, b, c, d], q) => {
    const [nx, ny] = [Math.max(1, Math.round((b - a) / 5)), Math.max(1, Math.round((d - c) / 4.4))];
    const [w, h] = [(b - a) / nx, (d - c) / ny];
    return Array.from({ length: nx * ny }, (_, i) => {
      const [x, y] = [a + ((i % nx) + 0.5) * w, c + (Math.floor(i / nx) + 0.5) * h];
      return [armor((i + Math.floor(i / nx) + q) % 2 ? BODY : '#3d4a42', w - 0.3, h - 0.3, 0.9, x, y, 0), box(DARK, w * 0.5, 0.35, 1.0, x, y, 0)];
    }).flat().concat([box(DARK, b - a, d - c, 0.4, (a + b) / 2, (c + d) / 2, 0)]);
  });
}
/** 空いた所の縁。光る線で囲む。thick は線の太さ */
function rim(k: number, thick: number, deep: number): THREE.BufferGeometry {
  const [x0, x1, y0, y1] = holeOf(P, k);
  const bar = (w: number, h: number, x: number, y: number) => box('#ffffff', w, h, deep, x, y, 0);
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return solid([bar(thick, y1 - y0, x0, cy), bar(thick, y1 - y0, x1, cy), bar(x1 - x0 + thick, thick, cx, y1), ...(y0 > 0 ? [bar(x1 - x0 + thick, thick, cx, y0)] : [])], new THREE.MeshBasicMaterial()).geometry;
}
/** 板を吊る外枠。床すれすれを、2つの台車で走る */
const borderGeo = () => solid([
  ...[-1, 1].flatMap((q) => [armor(RIB, 1.5, P.top, 1.7, q * (P.edge + 0.4), P.top / 2, 0), armor(DARK, 2.6, 1.7, 4.4, q * (P.edge - 0.2), 0.95, 0), box(PART, 1.6, 0.5, 4.6, q * (P.edge - 0.2), 1.9, 0)]),
  armor(RIB, P.edge * 2 + 2.4, 1.5, 1.9, 0, P.top + 0.5, 0), box(DARK, P.edge * 2, 0.5, 2.1, 0, P.top - 0.3, 0),
  ...[-12, -4, 4, 12].map((x) => armor(PART, 1.7, 1.1, 2.4, x, P.top + 0.7, 0)),
], toon()).geometry;
/** つかむ腕の先。内側（-X）へ開いた3本の指 */
const jawGeo = () => solid([
  armor(PART, 1.6, 5.4, P.jaw * 2 - 1, 0.8, 0, 0), armor(DARK, 2.4, 2.4, 2.4, 1.9, 0, 0),
  ...[-1, 0, 1].flatMap((z) => [armor(PART, 4.2, 1.2, 1.3, -1.9, z ? 2.1 : -2.3, z * (P.jaw - 1.4), 1, 0.8), armor('#dfe6cf', 1.5, 1.6, 1.1, -4.1, z ? 1.5 : -1.7, z * (P.jaw - 1.4))]),
  box(DARK, 0.5, 3.4, P.jaw * 2 - 3, -0.1, 0, 0),
], toon()).geometry;
/** 伸びる腕の筒。長さ1で作り、+Z へ伸ばす */
const tubeGeo = (c: string, w: number) => solid([box(c, w, w, 1, 0, 0, 0.5), box(DARK, w * 1.02, w * 0.3, 1, 0, 0, 0.5)], toon()).geometry;
/** 流れの向きを教える、くの字の印。+Z へ流れる。turn は、わきの印を外（+）か内（-）へひねる角度。後ろからの視点で、板が真横を向いて線にならないように */
const finGeo = (turn: number) => solid(Array.from({ length: 9 }, (_, i) => [-1, 1].flatMap((q) => [
  box('#ffffff', 6.4, 0.9, 0.3, 0, 0.5, 0).rotateY(q * 0.55).translate(q * 2.8, 0, i * 11 - 1.7),
  // 帯の両わきに立つ、背の高い印。床が画面の下に隠れても、向きと速さが見える
  ...[-1, 1].map((v) => box('#ffffff', 0.25, 1.0, 3.6).rotateX(v * 0.72).translate(0, v * 1.05, 0).rotateY(q * turn).translate(q * (P.belt + 0.3), 5, i * 11)),
])).flat(), new THREE.MeshBasicMaterial()).geometry;
/** カメラのすぐ前へ来た所は描かない。流れてくる印が、自機と画面を隠さないように */
function notNear<T extends THREE.Material>(m: T): T {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (1.0 / gl_FragCoord.w < 21.0) discard;');
  };
  return m;
}
/** 自機とカメラのあいだへ来た所を、建物と同じようにくり抜く。動く物なので、世界の座標に直して測る */
function through<T extends THREE.Material>(m: T): T {
  cutaway(m);
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('vAt = position;', 'vAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('along < 0.86', 'along < 0.98').replace('< 7.5', '< 6.5');
  };
  return m;
}
/** 空いた所と、閉じる所の面 */
const sheets = (list: [number, number, number, number][]) => solid(list.map(([a, b, c, d]) => box('#ffffff', b - a, d - c, 0.02, (a + b) / 2, (c + d) / 2, 0)), new THREE.MeshBasicMaterial()).geometry;
/** 「ここに居ればよい」の印。自機を左右から挟む、向かい合ったかぎ括弧 */
const holdGeo = () => solid([-1, 1].flatMap((q) => [box('#ffffff', 0.4, 6.4, 0.1, q * 3.9, 0, 0), ...[-1, 1].map((v) => box('#ffffff', 1.5, 0.4, 0.1, q * 3.35, v * 3.2, 0))]), new THREE.MeshBasicMaterial()).geometry;
/** 流れの端で待つ当て板 */
const stopGeo = () => solid([armor(BODY, P.belt * 2, 7, 1.4, 0, 3.5, 0), ...[-4.6, 0, 4.6].flatMap((x) => [armor(PART, 3.2, 1.5, 0.9, x, 5, 0.5), armor(PART, 3.2, 1.5, 0.9, x, 5, -0.5), box(DARK, 3.4, 2.4, 1.7, x, 2, 0)])], toon()).geometry;
/** 抜ける向きの、先の尖った印。+Y を指す */
const arrowGeo = () => solid([0, 1.1].flatMap((y) => [-1, 1].map((x) => box('#ffffff', 1.9, 0.5, 0.1).rotateZ(-x * 0.75).translate(x * 0.62, y, 0))), new THREE.MeshBasicMaterial()).geometry;
/** つかむ所の前と後ろの縁に立つ、低い柵 */
const fenceGeo = () => solid([-1, 1].flatMap((q) => [box('#ffffff', P.edge * 2, 0.16, 0.3, 0, 0.1, q * P.jaw), ...Array.from({ length: 9 }, (_, i) => box('#ffffff', 0.3, 1, 0.3, (i - 4) * 4.6, 0.5, q * P.jaw))]), new THREE.MeshBasicMaterial()).geometry;

const beam = (tone: Tone, len: number, h: number, d: number) => loft(tone, [{ y: -len / 2, w: h * 0.9, f: d * 0.44, e: 7 }, { y: -len / 2 + 0.25, w: h, f: d / 2, e: 7 }, { y: len / 2 - 0.25, w: h, f: d / 2, e: 7 }, { y: len / 2, w: h * 0.9, f: d * 0.44, e: 7 }], 16).rotateZ(Math.PI / 2);

/** 検め手。床のレールに乗った門。梁の下に胴と枠の送り台を吊り、片方の柱につかむ腕、もう片方に帯の巻き胴が付く。前後の区別は無い */
export function body(spec: MechSpec): Mech {
  const k = skeleton(spec, { accent: PART, metal: '#b9c6a4' });
  const { parts } = k;
  const both = (g: THREE.BufferGeometry) => [g, g.clone().rotateY(Math.PI)];
  // 柱。下の台車がいちばん太く、上へ細り、梁の付け根でまた張り出す
  // 門の骨は胴と別の材質にする。胴を狙うと、門ぜんぶが橙に光って見えるため
  k.put('head', parts.core,
    ...pair(join([
      loft('main', [{ y: 1.1, w: 2.3, f: 1.9, e: 6 }, { y: 2.0, w: 2.0, f: 1.35, e: 6 }, { y: 7.4, w: 1.5, f: 0.95, e: 6 }, { y: 9.1, w: 2.3, f: 1.45, e: 6 }, { y: 9.9, w: 2.5, f: 1.5, e: 6 }], 20).translate(POST + 0.5, 0, 0),
      loft('dark', [{ y: 0.35, w: 2.9, f: 2.9, e: 7 }, { y: 1.25, w: 2.7, f: 2.6, e: 7 }], 18).translate(POST + 0.2, 0, 0),
      ...[-2.2, 2.2].map((z) => armorLoft('frame', 2.2, 0.8, 1.3).translate(POST + 0.2, 1.3, z)),
      // 斜めの突っ張り。門の角を三角に埋める
      ...[-0.9, 0.9].map((z) => rod('frame', [POST - 0.4, 6.6, z], [POST - 3.6, 9.6, z], 0.26)),
      loft('dark', [{ y: 2.4, w: 0.5, f: 1.5, e: 6 }, { y: 7.2, w: 0.5, f: 1.1, e: 6 }], 10).translate(POST - 0.4, 0, 0),
    ])),
    // 梁。柱より外へ張り出し、胴を吊る所が下へ垂れる
    move(beam('main', 21.4, 2.1, 2.9), 0, 10.3, 0), move(beam('dark', 20.2, 0.6, 3.1), 0, 9.1, 0),
    loft('frame', [{ y: 8.6, w: 5.2, f: 1.1, e: 6 }, { y: 9.3, w: 6.4, f: 1.5, e: 6 }], 18));
  const wheels = [-1, 1].flatMap((q) => [-1.9, 0, 1.9].map((z) => {
    const w = new THREE.Group();
    w.position.set(q * POST, 0.62, z);
    parts.core.add(w);
    k.put('head', w, disc('frame', 0.62, 0.9, 'x', 'dark'), box2('metal', 0.95, 0.9, 0.16));
    return w;
  }));
  for (const [x, w] of [[-7.4, 4.6], [-2.5, 4.6], [2.5, 4.6], [7.4, 4.6]]) k.plate('head', parts.core, ...both(slab(Math.abs(x) > 5 ? 'sub' : 'main', [[-w / 2, 0.75], [w / 2, 0.75], [w / 2, -0.5], [w / 2 - 0.5, -0.85], [-w / 2 + 0.5, -0.85], [-w / 2, -0.5]], 0.24).translate(x, 10.35, 1.42)));
  for (const q of [-1, 1]) k.plate('head', parts.core, ...both(slab('sub', [[-0.85, 2.2], [0.85, 2.2], [0.95, -2.0], [0.5, -2.5], [-0.5, -2.5], [-0.95, -2.0]], 0.22, [0.05, 0]).translate(q * (POST + 0.5), 4.9, 1.12)));
  for (const q of [-1, 1]) for (const z of [-1, 1]) k.lamp(parts.core, new THREE.BoxGeometry(17.2, 0.13, 0.1), 0, 9.1, z * 1.58), k.lamp(parts.core, new THREE.BoxGeometry(0.13, 4.6, 0.1), q * (POST - 0.62), 4.8, z * 1.42);

  // 梁から吊った胴。確かめる間は上がり、次を待つ間は下りて止まる
  const hung = new THREE.Group();
  parts.core.add(hung);
  k.put('core', hung,
    loft('main', [{ y: -1.9, w: 1.9, f: 0.95, e: 6, c: 'dark' }, { y: -1.7, w: 2.5, f: 1.25, e: 6 }, { y: -0.6, w: 3.5, f: 1.75, e: 6 }, { y: 1.2, w: 3.5, f: 1.75, e: 6 }, { y: 1.7, w: 2.6, f: 1.3, e: 6 }], 24),
    ...[-1, 1].flatMap((x) => [-0.8, 0.8].map((z) => rod('metal', [x * 1.1, 1.4, z], [x * 1.1, 3.4, z], 0.17))),
    loft('dark', [{ y: 0.2, w: 3.62, f: 1.81, e: 6 }, { y: 0.42, w: 3.62, f: 1.81, e: 6 }], 24));
  for (const a of [0, 1, 2, 3]) k.plate('core', hung, slab(a % 2 ? 'sub' : 'main', [[-1.2, 0.5], [1.2, 0.5], [1.1, -0.6], [0.6, -1.1], [-0.6, -1.1], [-1.1, -0.6]], 0.2, [0.03, 0]).rotateX(0).translate(0, -0.35, 1.72).rotateY((a * Math.PI) / 2));
  for (const a of [0, 1, 2, 3]) {
    const g = new THREE.BoxGeometry(2.2, 0.16, 0.1).translate(0, 0.95, 1.77).rotateY((a * Math.PI) / 2);
    k.lamp(hung, g, 0, 0, 0);
  }

  // 枠の送り台。梁の下に吊った、2つの巻き胴。梁の上に置くと、狙ったときに視点が上を向き、床の印が見えなくなる
  const winch = parts.armR;
  winch.position.set(-4.3, 8.0, 0);
  winch.scale.setScalar(0.72);
  k.put('armR', winch,
    loft('dark', [{ y: -0.4, w: 5.6, f: 1.5, e: 7 }, { y: 0.1, w: 5.2, f: 1.35, e: 7 }], 18),
    ...[-1, 1].map((q) => loft('accent', [{ y: -0.2, w: 1.0, f: 1.2, e: 6 }, { y: 1.3, w: 0.9, f: 0.75, e: 6 }, { y: 1.5, w: 0.7, f: 0.5, e: 6 }], 14).translate(q * 2.3, 0, 0)),
    loft('accent', [{ y: -0.2, w: 1.1, f: 1.25, e: 6 }, { y: 1.2, w: 1.0, f: 0.9, e: 6 }, { y: 1.45, w: 0.7, f: 0.6, e: 6 }], 14));
  const drums = [-1, 1].map((q) => {
    const d = new THREE.Group();
    d.position.set(q * 1.2, 0.75, 0);
    winch.add(d);
    k.put('armR', d, disc('accent', 0.95, 1.1, 'x', 'dark'), ...[0, 1, 2].map((i) => box2('metal', 1.16, 1.5, 0.2).rotateX((i * Math.PI) / 3)));
    return d;
  });

  // つかむ腕。ふだんは柱の内側に、畳んで下げてある
  const arm = parts.armL;
  arm.position.set(POST - 0.1, 6.2, 0);
  k.put('armL', arm,
    loft('accent', [{ y: -0.3, w: 1.7, f: 1.35, e: 6 }, { y: 1.2, w: 1.9, f: 1.5, e: 6 }, { y: 1.5, w: 1.5, f: 1.2, e: 6 }], 18).translate(-0.3, 0, 0),
    disc('metal', 0.75, 3.3, 'z', 'dark').translate(-0.5, 0.6, 0),
    loft('dark', [{ y: -1.5, w: 0.9, f: 0.7, e: 6 }, { y: -0.2, w: 1.0, f: 0.8, e: 6 }], 12).translate(-0.4, 0, 0));
  const claw = new THREE.Group();
  claw.position.set(-0.4, -1.4, 0);
  arm.add(claw);
  k.put('armL', claw, ...[-1, 1].map((z) => loft('accent', [{ y: -1.8, w: 0.9, f: 0.16, z: z * 0.45, e: 6, c: 'metal' }, { y: -1.2, w: 1.1, f: 0.24, z: z * 0.95, e: 6 }, { y: 0.1, w: 1.2, f: 0.32, z: z * 0.6, e: 6 }], 12)), disc('frame', 0.5, 1.4, 'x', 'dark'));

  // 帯の巻き胴。もう片方の柱の根元に据わる
  const drum = new THREE.Group();
  drum.position.set(-POST + 0.1, 2.6, 0);
  parts.legs.add(drum);
  const roll = new THREE.Group();
  drum.add(roll);
  k.put('legs', roll, disc('dark', 1.5, 3.3, 'z', 'dark'), ...[-1.55, 1.55].map((z) => disc('accent', 1.95, 0.5, 'z', 'accent').translate(0, 0, z)), ...[0, 1, 2].map((i) => box2('metal', 3.1, 0.36, 3.75).rotateZ((i * Math.PI) / 3)), disc('dark', 0.6, 4.1, 'z', 'metal'));
  k.put('legs', drum, ...[-1, 1].map((z) => loft('frame', [{ y: -2.2, w: 1.6, f: 0.14, e: 6 }, { y: 0.1, w: 0.7, f: 0.14, e: 6 }], 10).translate(0, 0, z * 2.15)));

  // ── 世界の座標に置く物。枠、つかむ腕、帯、印 ──
  const plain = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const real = () => toon();
  const border = new Loose(borderGeo(), real(), ACTOR);
  const walls = Array.from({ length: HOLES }, (_, i) => new Loose(solid(panels(i), toon()).geometry, real(), ACTOR));
  const rims = Array.from({ length: HOLES }, (_, i) => new Loose(rim(i, 0.5, 1.3), new THREE.MeshBasicMaterial({ color: LIT, fog: false }), ACTOR));
  const marks = Array.from({ length: HOLES }, (_, i) => new Loose(rim(i, 0.22, 0.12), overlay(plain(SAFE, 0.9)), MAIN_ONLY));
  // 空いた所は青緑、閉じる所は赤で、面ごと薄く塗る。上と下、左と右のどちらへ行けばよいかを、同じ読み方で見せる
  const [open, shutIn] = [overlay(plain(SAFE, 0.1)), overlay(plain(RED, 0.06))];
  const safes = Array.from({ length: HOLES }, (_, i) => new Loose(sheets([holeOf(P, i)]), open, MAIN_ONLY));
  const bans = Array.from({ length: HOLES }, (_, i) => new Loose(sheets(closed(i)), shutIn, MAIN_ONLY));
  const stay = Object.assign(new Loose(holdGeo(), Object.assign(plain(SAFE, 0.95), { depthTest: false }), MAIN_ONLY), { renderOrder: 9 });
  const jaw = jawGeo();
  const [thick, thin] = [tubeGeo(BODY, 2.1), tubeGeo(RIB, 1.35)];
  const arms = [1, -1].map((q) => ({ q, hand: new Loose(jaw, through(real()), ACTOR), a: new Loose(thick, real(), ACTOR), b: new Loose(thin, real(), ACTOR) }));
  const fence = new Loose(fenceGeo(), overlay(plain(RED, 0.8)), MAIN_ONLY);
  const band = new Loose(new THREE.PlaneGeometry(P.edge * 2, P.jaw * 2).rotateX(-Math.PI / 2), overlay(plain(RED, 0.22)), MAIN_ONLY);
  const finMat = notNear(overlay(plain('#ffa050', 0.72)));
  const fins = [0.85, -0.85].map((turn) => new Loose(finGeo(turn), finMat, MAIN_ONLY));
  const len = P.stop1 - P.stop0;
  const bed = new Loose(new THREE.PlaneGeometry(P.belt * 2 - 1.4, len).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#141a17' }), 0);
  const curbs = new Loose(solid([-1, 1].map((q) => box('#ffffff', 0.4, 1, len, q * (P.belt + 0.2), 0.5, 0)), new THREE.MeshBasicMaterial()).geometry, overlay(plain(RED, 0.5)), MAIN_ONLY);
  const stop = new Loose(stopGeo(), real(), ACTOR);
  const arrows = Array.from({ length: 3 }, () => Object.assign(new Loose(arrowGeo(), Object.assign(plain(SAFE, 0.9), { depthTest: false }), MAIN_ONLY), { renderOrder: 9 }));
  const loose = [border, ...walls, ...rims, ...marks, ...safes, ...bans, stay, ...arms.flatMap((a) => [a.hand, a.a, a.b]), fence, band, ...fins, bed, curbs, stop, ...arrows];
  for (const l of [border, ...walls, stop, ...arms.flatMap((a) => [a.hand, a.a, a.b])]) l.castShadow = true;

  const pos = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const from = new THREE.Vector3();
  const way = new THREE.Vector3();
  const FORE = new THREE.Vector3(0, 0, 1);
  const lay = (l: Loose, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ry = 0) => l.matrix.compose(pos.set(x, y, z), turn.setFromEuler(new THREE.Euler(0, ry, 0)), size.set(sx, sy, sz));
  /** 自機のまわりから、抜ける向きへ印を向ける。横と前後は世界の向き、上下はそのまま */
  const point = (l: Loose, g: Gauge, dx: number, dy: number, dz: number, beat: number) => {
    const q = g.camera!.getWorldQuaternion(new THREE.Quaternion());
    way.set(dx, dy, dz).applyQuaternion(q.clone().invert());
    const a = dy ? (dy > 0 ? 0 : Math.PI) : Math.atan2(way.x, -way.z);
    pos.set(Math.sin(a) * 4.6 * beat, Math.cos(a) * 3.4 * beat + 0.3, 0).applyQuaternion(q);
    pos.add(from.set(g.me!.x, g.me!.y + 5.6, g.me!.z));
    // 画面の端で切れたり、下の体力の欄に重なったりしない所まで寄せる
    pos.project(g.camera!);
    pos.set(Math.max(-0.8, Math.min(0.8, pos.x)), Math.max(-0.36, pos.y), pos.z).unproject(g.camera!);
    l.matrix.compose(pos, q.multiply(turn.setFromAxisAngle(FORE, -a)), size.setScalar(0.85));
    l.show(true);
  };

  const gauge: Gauge = { mem: {}, me: null, camera: null, dry: { kind: -1, left: 0 } };
  let spin = 0;
  let drop = 0;
  let scroll = 0;
  let fold = 0;
  let lift = 0;
  /** 撃たれて揺れる強さ。門は傾かず、吊った胴が振れて、台車ごとレールの上を少し下がる */
  const sway = { x: 0, z: 0 };
  const m = k.done(k.limb(), k.limb(), (mech, s, dt) => {
    mech.breath += dt;
    const { root } = mech;
    root.rotation.set(0, 0, 0);
    const { mem: g, dry, me } = gauge;
    dry.left = Math.max(0, dry.left - dt);
    const idle = dry.left > 0 ? Math.sin(mech.breath * 40) * 0.04 : 0;
    // 台車の車輪、胴の上げ下げ
    for (const w of wheels) w.rotation.x += (s.forward * dt) / (0.62 * SCALE);
    const act = g.phase === 1;
    drop += ((act ? 0.25 : g.phase === 2 ? (g.lull ? -1.7 : -0.55) : 0) - drop) * damp(act ? 9 : 5, dt);
    hung.position.y = HUNG + drop + Math.sin(mech.breath * 1.3) * 0.03;
    hung.rotation.set(sway.x * 0.7, 0, Math.sin(mech.breath * 1.3) * 0.006 + idle * 0.3 + sway.z * 0.7);
    k.body.position.z = sway.x * 1.3;
    const pulling = !!g.g && g.gt > 0;
    const sizing = !!g.s && g.st > 0;
    for (const d of drums) d.rotation.x += dt * (sizing ? 14 : dry.left > 0 && dry.kind === 0 ? 22 : 0);
    winch.position.y = 8.0 + (dry.kind === 0 ? idle : 0);
    claw.rotation.x = pulling ? Math.sin(mech.breath * 20) * 0.05 : Math.sin(mech.breath * 1.1) * 0.05;
    claw.scale.setScalar(pulling ? 0.01 : 1);
    spin += dt * ((g.run ?? 0) * 0.35 + 0.4);
    roll.rotation.z = spin;

    // 枠。板が下りて空いた所が決まり、少し置いてから走り出す
    const hole = g.hole ?? 0;
    fold += ((sizing && !g.sh ? 1 : 0) - fold) * damp(sizing && !g.sh ? 11 : 26, dt);
    if (!sizing) fold = 0;
    const up = sizing ? Math.min(1, g.st / 0.3) : 0;
    border.show(sizing);
    if (sizing) lay(border, 0, 0, g.sz, 1, Math.max(0.05, up), 1);
    walls.forEach((w, i) => {
      const on = sizing && i === hole && fold > 0.02;
      for (const l of [w, rims[i]]) {
        l.show(on);
        // 板は、外枠の上の縁から下りてくる
        if (on) lay(l, 0, P.top * (1 - fold), g.sz, 1, fold, 1);
      }
      const near = on && !!me && g.sh !== 1;
      for (const l of [marks[i], safes[i], bans[i]]) l.show(near);
      if (near) {
        // 空いた所の形を、自機の少し先にも立てる
        const ahead = me!.z - g.sd * 7;
        const at = (g.sz - ahead) * g.sd > 0 ? g.sz : ahead;
        for (const l of [marks[i], safes[i], bans[i]]) lay(l, 0, 0, at);
        open.opacity = passes(P, i, me!) ? 0.1 : 0.1 + 0.04 * Math.sin(mech.breath * 18);
        (marks[i].material as THREE.MeshBasicMaterial).opacity = passes(P, i, me!) ? 0.45 : 0.75 + 0.25 * Math.sin(mech.breath * 18);
      }
    });

    // つかむ腕。柱から伸びて、相手の横で止まり、両わきから閉じる
    const t = g.gt ?? 0;
    const close = P.follow + P.set;
    for (const a of arms) {
      for (const l of [a.hand, a.a, a.b]) l.show(pulling);
      if (!pulling) continue;
      const out = Math.min(1, t / (P.follow * 0.8));
      const shut = t < close ? -0.06 * Math.max(0, 1 - (close - t) / 0.25) : Math.min(1, (t - close) / 0.07) * (t > close + P.grip - 0.18 ? Math.max(0, (close + P.grip - t) / 0.18) : 1);
      const y = (g.gy ?? 0) + 5;
      from.set(a.q * (POST - 0.4) * SCALE, 13, root.position.z);
      const end = new THREE.Vector3(a.q * (P.edge - 1.8 - shut * (P.edge - 8.4)), y, g.gz);
      end.z = from.z + (end.z - from.z) * out;
      way.copy(end).sub(from);
      const l = Math.max(0.1, way.length());
      turn.setFromUnitVectors(FORE, way.divideScalar(l));
      a.a.matrix.compose(from, turn, size.set(1, 1, l * 0.58));
      pos.copy(from).addScaledVector(way, l * 0.5);
      a.b.matrix.compose(pos, turn, size.set(1, 1, l * 0.5));
      lay(a.hand, end.x, end.y, end.z, 1, 1, 1, a.q > 0 ? 0 : Math.PI);
    }
    const warn = pulling && t < close;
    fence.show(warn);
    band.show(warn);
    if (warn) {
      const u = t / close;
      lay(fence, 0, 0, g.gz, 1, 1.4 + 4.6 * u, 1);
      lay(band, 0, 0.16, g.gz);
      (fence.material as THREE.MeshBasicMaterial).opacity = t > P.follow && Math.sin(t * 46) < -0.1 ? 0.35 : 0.5 + 0.45 * u;
      (band.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.22 * u;
    }

    // 帯。くの字の板が起き、少し逆へ戻ってから、急に走り出す
    const flow = !!g.f && g.ft > 0;
    const torn = !act && !flow && !legsOn(mech, drum);
    lift += ((flow ? 1 : 0) - lift) * damp(flow ? 6 : 12, dt);
    scroll += (g.run ?? 0) * dt;
    bed.show(lift > 0.03 || torn);
    lay(bed, 0, 0.13, (P.stop0 + P.stop1) / 2);
    const d = g.fd < 0 ? -1 : 1;
    // 自機の側へ流れてくるときは外へ、遠ざかるときは内へひねる。どちらも、流れる先へ尖って見える
    const toward = !me || Math.sign(me.z - root.position.z) === d;
    fins[0].show(lift > 0.03 && toward);
    fins[1].show(lift > 0.03 && !toward);
    const shift = (((scroll * d) % 11) + 11) % 11;
    for (const l of fins) lay(l, 0, 0.05, d > 0 ? P.stop0 + shift : P.stop1 - shift, 1, Math.max(0.02, lift), 1, d > 0 ? 0 : Math.PI);
    curbs.show(lift > 0.05);
    lay(curbs, 0, 0, (P.stop0 + P.stop1) / 2, 1, 0.2 + 1.5 * lift, 1);
    (curbs.material as THREE.MeshBasicMaterial).opacity = g.ft < P.stir ? 0.35 + 0.35 * Math.sin(mech.breath * 20) : 0.6;
    stop.show(lift > 0.03);
    lay(stop, 0, -7 * (1 - lift), d > 0 ? P.stop1 - 1 : P.stop0 + 1);

    // 抜ける向きの印。もう抜けている間は出さない
    for (const a of [...arrows, stay]) a.show(false);
    if (!me || !gauge.camera) return false;
    const beat = 1 + Math.sin(mech.breath * 14) * 0.07;
    if (sizing && !g.sh && passes(P, hole, me)) {
      // もう空いた所に居れば、動かなくてよいと分かる印に替える
      stay.matrix.compose(pos.set(me.x, me.y + 4.8, me.z), gauge.camera.getWorldQuaternion(turn), size.setScalar(1));
      stay.show(true);
    } else if (sizing && !g.sh) {
      const [x0, x1] = holeOf(P, hole);
      const off = (x0 + x1) / 2 - me.x;
      if (hole === 2) point(arrows[0], gauge, 0, me.y > 8 ? -1 : 1, 0, beat);
      else if (hole === 3) point(arrows[0], gauge, 0, -1, 0, beat);
      else point(arrows[0], gauge, Math.sign(off), 0, 0, beat);
    }
    if (warn && t > P.follow * 0.6 && Math.abs(me.z - g.gz) < P.jaw + 0.5) {
      const z = Math.abs(me.z - g.gz) < 1 ? Math.sign(me.z - root.position.z) || -1 : Math.sign(me.z - g.gz);
      point(arrows[1], gauge, 0, 0, z, beat);
    }
    if (flow && Math.abs(me.x) < P.belt + 0.5 && me.y < 1.2) point(arrows[2], gauge, Math.sign(me.x) || 1, 0, 0, beat);
    return false;
  });
  Object.assign(m.legL, { thigh: drum });
  // enemyView は撃たれるたびに upper を傾ける。門の足がレールから浮くので、傾きは読むだけにして、胴の揺れへ回す
  const { upper } = m;
  upper.updateMatrix = () => {
    Object.assign(sway, { x: upper.rotation.x, z: upper.rotation.z });
    upper.matrix.makeTranslation(upper.position.x, upper.position.y, upper.position.z);
    upper.matrixWorldNeedsUpdate = true;
  };
  m.root.add(...loose);
  for (const list of Object.values(m.plates)) for (const p of list) p.userData.keep = true;
  // 梁と柱の板も、胴が傷むと落ちる
  m.plates.core.push(...m.plates.head.splice(0));
  m.root.userData.gauge = gauge;
  return Object.assign(m, { kneels: true, limbs: [], stumps: { armR: [-4.3, 8.7, 0] as V, armL: [POST - 0.5, 6.6, 0] as V, legs: [-POST + 0.2, 2.6, 0] as V }, stumpSize: { armR: 2, armL: 1.4, legs: 1.6 } });
}
/** 巻き胴が、まだ体に付いているか */
function legsOn(m: Mech, drum: THREE.Object3D) {
  let p: THREE.Object3D | null = drum;
  while (p && p !== m.root) p = p.parent;
  return p === m.root;
}
/** 角の立った小さな塊 */
const box2 = (tone: Tone, w: number, h: number, d: number) => loft(tone, [{ y: -h / 2, w, f: d / 2, e: 24 }, { y: h / 2, w, f: d / 2, e: 24 }], 4);
/** 角を落とした、低い塊 */
const armorLoft = (tone: Tone, w: number, h: number, d: number) => loft(tone, [{ y: -h / 2, w: w * 0.92, f: d * 0.45, e: 7 }, { y: -h / 4, w, f: d / 2, e: 7 }, { y: h / 4, w, f: d / 2, e: 7 }, { y: h / 2, w: w * 0.9, f: d * 0.42, e: 7 }], 14);

// ── 自機の「通し枠」 ──

const own = { w: 6, h: 12 };
const passGeo = () => solid([
  ...[-1, 1].map((q) => armor('#8f9c84', 0.8, own.h, 0.9, q * own.w, own.h / 2, 0)), armor('#8f9c84', own.w * 2 + 1, 0.8, 1, 0, own.h, 0),
  ...[-1, 1].flatMap((q) => [armor(PART, 1.5, 1.5, 1.5, q * own.w, own.h, 0), armor(PART, 1.6, 1.1, 2.4, q * own.w, 0.6, 0)]),
], toon()).geometry;
const edgeGeo = () => solid([...[-1, 1].map((q) => box('#ffffff', 0.3, own.h - 1, 0.2, q * (own.w - 0.7), own.h / 2, 0)), box('#ffffff', own.w * 2 - 1.4, 0.3, 0.2, 0, own.h - 0.8, 0), box('#ffffff', own.w * 2 - 1.4, 0.2, 0.2, 0, 0.2, 0)], new THREE.MeshBasicMaterial()).geometry;
const sheetGeo = () => new THREE.PlaneGeometry(own.w * 2 - 1.4, own.h - 1).translate(0, own.h / 2, 0);

/** 送り出した枠の一覧を、そのまま形にする */
export class PassView extends THREE.Group {
  private readonly pool: THREE.Group[] = [];
  private geo: THREE.BufferGeometry[] | null = null;
  constructor(private readonly world: () => World) {
    super();
  }
  private entry(i: number): THREE.Group {
    if (this.pool[i]) return this.pool[i];
    this.geo ??= [passGeo(), edgeGeo(), sheetGeo()];
    const g = new THREE.Group();
    const glow = new THREE.Mesh(this.geo[1], new THREE.MeshBasicMaterial({ color: LIT, fog: false }));
    const sheet = new THREE.Mesh(this.geo[2], new THREE.MeshBasicMaterial({ color: LIT, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    g.add(new THREE.Mesh(this.geo[0], toon()), glow);
    asActor(g);
    sheet.layers.set(MAIN_ONLY);
    g.add(sheet);
    for (const o of g.children) o.frustumCulled = false;
    this.add(g);
    return (this.pool[i] = g);
  }
  override updateMatrixWorld(force?: boolean) {
    const list: Frame[] = kitOf({ world: this.world() }).frames;
    list.forEach((f, i) => {
      const g = this.entry(i);
      const k = Math.min(1, (f.w.life - f.left) / 0.14) * Math.min(1, f.left / 0.16);
      g.visible = true;
      g.position.set(f.x, 0, f.z);
      g.rotation.y = f.yaw;
      g.scale.set(0.3 + 0.7 * k, 0.15 + 0.85 * k, 1);
    });
    for (const g of this.pool.slice(list.length)) g.visible = false;
    super.updateMatrixWorld(force);
  }
}

export const gear = {
  armR: {
    /** 四角い枠を、銃の先に横たえて持つ。枠は前へ向き、覗き穴のように奥が見える */
    passFrame: (r: Rig, S: Shape) => {
      const [w, h] = [0.82, 1.02];
      held(r, S, 'R', join([
        loft('frame', [{ y: -1.0, w: 0.6, f: 0.36, e: 6, c: 'dark' }, { y: -0.85, w: 0.78, f: 0.46, e: 6 }, { y: 0.5, w: 0.72, f: 0.42, e: 6 }, { y: 0.9, w: 0.42, f: 0.24, e: 6 }, { y: 2.1, w: 0.36, f: 0.2, e: 6 }], 16),
        loft('loot', [{ y: -0.6, w: 0.9, f: 0.54, e: 6 }, { y: -0.1, w: 0.98, f: 0.58, e: 6 }, { y: 0.35, w: 0.84, f: 0.5, e: 6 }], 16),
        // 枠。断面のある梁を四辺に回し、角に橙の締め具を噛ませる
        ...[-1, 1].map((q) => loft('loot', [{ y: -h, w: 0.24, f: 0.2, e: 6 }, { y: h, w: 0.24, f: 0.2, e: 6 }], 10).rotateX(Math.PI / 2).translate(q * w, 2.2, 0)),
        ...[-1, 1].map((q) => loft('loot', [{ y: -w, w: 0.34, f: 0.14, e: 6 }, { y: w, w: 0.34, f: 0.14, e: 6 }], 10).rotateZ(Math.PI / 2).translate(0, 2.2, q * h)),
        ...[-1, 1].flatMap((x) => [-1, 1].map((z) => loft('lootMark', [{ y: -0.28, w: 0.42, f: 0.24, e: 5 }, { y: 0.28, w: 0.42, f: 0.24, e: 5 }], 10).translate(x * w, 2.2, z * h))),
        ...[-1, 1].map((q) => rod('metal', [q * 0.28, 0.6, 0], [q * w, 2.1, 0], 0.075)), ...[-1, 1].map((q) => rod('dark', [0, 0.9, q * 0.2], [0, 2.1, q * h], 0.06)),
        disc('metal', 0.24, 0.9, 'x', 'dark').translate(0, 0.1, -0.52),
      ]).rotateX(Math.PI / 2), 0.25, 0.25, 2.2);
    },
  },
  armL: {
    /** 伸び縮みする筒と、先の大きな3本指 */
    graspArm: (r: Rig, S: Shape) => {
      const finger = (a: number) => join([
        loft('loot', [{ y: 0.9, w: 0.42, f: 0.2, z: 0.34, e: 6 }, { y: 1.5, w: 0.5, f: 0.2, z: 0.68, e: 6 }, { y: 2.05, w: 0.44, f: 0.17, z: 0.62, e: 6 }, { y: 2.6, w: 0.26, f: 0.08, z: 0.26, e: 6, c: 'metal' }], 12),
        disc('dark', 0.19, 0.52, 'x', 'metal').translate(0, 1.0, 0.38),
      ]).rotateY(a);
      held(r, S, 'L', join([
        loft('frame', [{ y: -1.1, w: 0.56, f: 0.28, e: 5, c: 'dark' }, { y: -0.95, w: 0.66, f: 0.34, e: 5 }, { y: 0.9, w: 0.6, f: 0.3, e: 5 }], 14),
        shell('loot', [{ y: -0.75, w: 0.9, f: 0.48, b: 0.44, e: 5 }, { y: 0.1, w: 1.05, f: 0.56, b: 0.5, e: 5 }, { y: 0.5, w: 0.86, f: 0.46, b: 0.42, e: 5 }], 18),
        loft('lootMark', [{ y: -0.42, w: 1.0, f: 0.53, e: 5 }, { y: -0.22, w: 1.03, f: 0.55, e: 5 }], 18),
        disc('metal', 0.42, 0.36, 'y', 'dark').translate(0, 0.82, 0),
        finger(0), finger(2.1), finger(-2.1),
        ...pair(rod('metal', [0.44, -0.8, 0.1], [0.34, 0.8, 0.1], 0.07)), cable('dark', [0, -0.9, -0.3], [0, 0.6, -0.4], [0, 0, -0.35], 0.06),
      ]).rotateX(Math.PI / 2), 0.36, 0.25, 1.9);
    },
  },
  legs: {
    /** すねの外に巻き胴、足の裏に回る帯。前へ長く、後ろに噴射口 */
    haulLegs: (r: Rig, S: Shape) => {
      const [L, K] = [S.limb, S.shin];
      r.both('shin',
        shell('loot', [{ y: -K * 0.96, w: 0.8 * L, f: 0.5 * L, b: 0.42 * L, e: 4 }, { y: -K * 0.6, w: 0.78 * L, f: 0.5 * L, b: 0.42 * L, e: 4, k: 0.06 }, { y: -K * 0.12, w: 0.58 * L, f: 0.34 * L, b: 0.3 * L, e: 4 }], 18),
        move(disc('lootMark', 0.4 * L, 0.26, 'x', 'dark'), 0.5 * L, -K * 0.56, -0.02), move(disc('metal', 0.18 * L, 0.34, 'x', 'dark'), 0.52 * L, -K * 0.56, -0.02),
        // 巻き胴から足先へ渡る帯
        ...[0.34, -0.3].map((z) => rod('dark', [0.5 * L, -K * 0.62, z * L], [0.44 * L, -K * 0.98, z * 1.9 * L], 0.07)),
        move(slab('loot', [[-0.2, 0.34], [0.2, 0.34], [0.26, -0.3], [0, -0.52], [-0.26, -0.3]], 0.1, [0.3, 0.05]), 0, -K * 0.42, 0.48 * L),
        nozzle([0, -K * 0.5, -0.46 * L], [0, -0.3, -0.26], 0.16 * L));
      r.both('foot',
        loft('dark', [{ y: -0.72, w: 0.86 * L, f: 0.15, e: 3 }, { y: -0.45, w: 0.92 * L, f: 0.2, e: 4 }, { y: 0.9, w: 0.92 * L, f: 0.2, e: 4 }, { y: 1.2, w: 0.84 * L, f: 0.13, e: 3 }], 14).rotateX(Math.PI / 2).translate(0, -0.06, 0),
        ...[-0.4, 0.05, 0.5, 0.95].map((z) => disc('metal', 0.13, 0.98 * L, 'x', 'dark').translate(0, -0.06, z)),
        loft('loot', [{ y: -0.4, w: 0.6 * L, f: 0.24, e: 5 }, { y: 0.35, w: 0.66 * L, f: 0.2, e: 5 }, { y: 0.95, w: 0.5 * L, f: 0.08, e: 5 }], 12).rotateX(Math.PI / 2).translate(0, 0.18, 0));
    },
  },
};

/** 素材の絵。空いた所のある、四角い枠 */
export const mat = ([a, b, c]: string[]): THREE.BufferGeometry[] => [
  ...[-0.95, 0.95].map((x) => armor(a, 0.34, 2.2, 0.5, x, 0, 0)), ...[-0.95, 0.95].map((y) => armor(a, 2.2, 0.34, 0.5, 0, y, 0)),
  armor(b, 0.95, 1.6, 0.26, -0.42, 0, 0), ...[-0.95, 0.95].flatMap((x) => [-0.95, 0.95].map((y) => armor(c, 0.52, 0.52, 0.66, x, y, 0))),
];

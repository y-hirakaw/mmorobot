import * as THREE from 'three';
import { hurtable } from './wounds';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 面を削り出すように形を作る道具。箱を並べる代わりに、断面を変えながらつないだ曲面と、
 * 自由な輪郭の板を使う。塗装と金属で光り方を変える。
 */
export type V = [number, number, number];
export interface Paint {
  /** 色の役割。実際の色は配色で決まる */
  c: 'main' | 'sub' | 'accent' | 'frame' | 'metal' | 'dark' | 'loot' | 'lootMark';
}
export type Tone = Paint['c'];
export interface Scheme {
  name: string;
  main: string;
  sub: string;
  accent: string;
  frame: string;
  metal: string;
  dark: string;
  /** 奪った部品の色。配色を変えても元の持ち主の色のまま */
  loot: string;
  lootMark: string;
  glow: string;
}
/** 土地や階級で色の決まる装備の、外装と印の色 */
const TINTS = { leader: ['#3a3038', '#c9352c'], salt: ['#e4ddd0', '#6fb3ac'], strong: ['#4a4f63', '#d9a63a'], water: ['#c3d0cc', '#3b9a9b'], haul: ['#5b6b5c', '#d9b33f'], harbor: ['#3f4a66', '#cfc8ba'], indigo: ['#31478c', '#ece6d6'], lacquer: ['#47261f', '#ece6d6'], porcelain: ['#eceeed', '#cfae5c'], silver: ['#8fa2b6', '#e6eef5'], crimson: ['#6e1730', '#ecdfc6'], sumi: ['#2c2e38', '#ab8538'], iron: ['#57504a', '#d2692c'], brass: ['#514d47', '#c9964a'], hull: ['#3f474c', '#cfd3cc'], jig: ['#55645a', '#d9b33f'] } as const;
export type Tint = keyof typeof TINTS;
/** 塗りの番号。役割の番号の続きに、塗りごとに2色ずつ置く */
const TINT_IDS = Object.keys(TINTS) as Tint[];
const GLOSS: Record<Tone, number> = { main: 0.4, sub: 0.35, accent: 0.45, frame: 0.6, metal: 1, dark: 0.25, loot: 0.7, lootMark: 0.45 };

/** 断面。y は高さ、w は幅、f と b は前と後ろへの厚み、e は角ばり具合（2で楕円、大きいほど箱に近い）、k は前の稜線 */
export interface Cut {
  y: number;
  w: number;
  f: number;
  b?: number;
  x?: number;
  z?: number;
  e?: number;
  k?: number;
  c?: Tone;
}

/** 役割を番号で頂点に持たせ、配色を後から塗れるようにする */
const TONES: Tone[] = ['main', 'sub', 'accent', 'frame', 'metal', 'dark', 'loot', 'lootMark'];

/** この番号から後ろは、配色を変えても変わらない色（元の持ち主の色と、塗り） */
export const FOREIGN = TONES.indexOf('loot');

function finish(pos: number[], tone: number[], shade: number[], crease: number): THREE.BufferGeometry {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1));
  g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
  g = toCreasedNormals(g, crease);
  return g;
}

/** 三角形を並べて形にする。点ごとの明るさも渡せる。断面をつなぐだけでは作れない、穴のある面や反った刃に使う */
export function facets(tone: Tone, tris: V[][], shade: (p: V) => number = () => 1, crease = 0.62): THREE.BufferGeometry {
  const all = tris.flat();
  return finish(all.flat(), all.map(() => TONES.indexOf(tone)), all.map(shade), crease);
}

/** 断面を下から上へつないだ立体 */
export function loft(tone: Tone, cuts: Cut[], sides = 14, crease = 0.62): THREE.BufferGeometry {
  return weave(tone, [...cuts].sort((a, b) => a.y - b.y), sides, crease);
}

/** 並べた順のままつなぐ。縁を内側へ折り返すときに使う */
function weave(tone: Tone, rows: Cut[], sides: number, crease: number): THREE.BufferGeometry {
  const ring = (c: Cut) => Array.from({ length: sides }, (_, i): V => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    const q = 2 / (c.e ?? 3.2);
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    const x = Math.sign(sn) * Math.abs(sn) ** q;
    const z = Math.sign(cs) * Math.abs(cs) ** q;
    const ridge = z > 0 ? (c.k ?? 0) * Math.max(0, 1 - Math.abs(x) * 1.15) : 0;
    return [(c.x ?? 0) + (x * c.w) / 2, c.y, (c.z ?? 0) + z * (z > 0 ? c.f : (c.b ?? c.f)) + ridge];
  });
  const rings = rows.map(ring);
  const pos: number[] = [];
  const t: number[] = [];
  const s: number[] = [];
  const tri = (a: V, b: V, c: V, k: number, d: number) => {
    pos.push(...a, ...b, ...c);
    t.push(k, k, k);
    s.push(d, d, d);
  };
  for (let r = 0; r < rows.length - 1; r++) {
    const k = TONES.indexOf(rows[r].c ?? tone);
    // 細い段は継ぎ目とみなして沈める
    const thin = Math.abs(rows[r + 1].y - rows[r].y) < 0.045;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const d = thin && rows[r].c === undefined ? 0.86 : 1;
      tri(rings[r][i], rings[r][j], rings[r + 1][j], k, d);
      tri(rings[r][i], rings[r + 1][j], rings[r + 1][i], k, d);
    }
  }
  for (const [r, up] of [[0, false], [rows.length - 1, true]] as const) {
    const c = rows[r];
    const m: V = [c.x ?? 0, c.y, (c.z ?? 0) + (c.f - (c.b ?? c.f)) / 2];
    const k = TONES.indexOf(up ? (rows[r - 1].c ?? tone) : (c.c ?? tone));
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      if (up) tri(m, rings[r][i], rings[r][j], k, 0.92);
      else tri(m, rings[r][j], rings[r][i], k, 0.6);
    }
  }
  return finish(pos, t, s, crease);
}

/** 縁を折り返した装甲。両端に厚みと影を付ける */
export function shell(tone: Tone, cuts: Cut[], sides = 14): THREE.BufferGeometry {
  const rows = [...cuts].sort((a, b) => a.y - b.y);
  const lo = rows[0];
  const hi = rows[rows.length - 1];
  const tuck = (c: Cut, y: number, s: number): Cut => ({ ...c, y, w: c.w * s, f: c.f * s, b: (c.b ?? c.f) * s, k: (c.k ?? 0) * s, c: 'dark' });
  const h = hi.y - lo.y;
  return weave(tone, [
    tuck(lo, lo.y + h * 0.1, 0.78),
    { ...lo, w: lo.w * 0.93, f: lo.f * 0.93, b: (lo.b ?? lo.f) * 0.93, c: tone },
    { ...lo, y: lo.y + Math.min(0.05, h * 0.08) },
    ...rows.slice(1, -1),
    { ...hi, y: hi.y - Math.min(0.05, h * 0.08) },
    { ...hi, w: hi.w * 0.9, f: hi.f * 0.9, b: (hi.b ?? hi.f) * 0.9, k: (hi.k ?? 0) * 0.9, c: 'dark' },
    tuck(hi, hi.y - h * 0.08, 0.74),
  ], sides, 0.62);
}

/** 自由な輪郭の板。XY平面に描き、手前（+Z）へ厚みを付ける。bend は左右と上下の反り */
export function slab(tone: Tone, pts: [number, number][], thick: number, bend: [number, number] = [0, 0], edge = 0.035, face: Tone | null = null): THREE.BufferGeometry {
  let area = 0;
  pts.forEach(([x, y], i) => {
    const [p, q] = pts[(i + 1) % pts.length];
    area += x * q - p * y;
  });
  const p = area < 0 ? [...pts].reverse() : pts;
  const cx = p.reduce((v, k) => v + k[0], 0) / p.length;
  const cy = p.reduce((v, k) => v + k[1], 0) / p.length;
  const inset = (n: number): [number, number][] => p.map(([x, y]) => {
    const l = Math.hypot(x - cx, y - cy) || 1;
    return [x - ((x - cx) / l) * n, y - ((y - cy) / l) * n];
  });
  const at = ([x, y]: [number, number], z: number): V => [x, y, z - x * x * bend[0] - (y - cy) * (y - cy) * bend[1]];
  const pos: number[] = [];
  const t: number[] = [];
  const s: number[] = [];
  const add = (a: V, b: V, c: V, k: Tone, d: number) => {
    pos.push(...a, ...b, ...c);
    const n = TONES.indexOf(k);
    t.push(n, n, n);
    s.push(d, d, d);
  };
  const outer = p.map((k) => at(k, 0));
  const lip = p.map((k) => at(k, thick - edge));
  const top = inset(edge * 1.4).map((k) => at(k, thick));
  const mid = inset(edge * 5).map((k) => at(k, thick));
  const n = p.length;
  const C = at([cx, cy], thick);
  const D = at([cx, cy], 0);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    add(outer[i], outer[j], lip[j], tone, 0.72);
    add(outer[i], lip[j], lip[i], tone, 0.72);
    add(lip[i], lip[j], top[j], tone, 1.16);
    add(lip[i], top[j], top[i], tone, 1.16);
    add(top[i], top[j], mid[j], tone, 1);
    add(top[i], mid[j], mid[i], tone, 1);
    add(mid[i], mid[j], C, face ?? tone, face ? 0.95 : 1);
    add(D, outer[j], outer[i], 'dark', 0.8);
  }
  return finish(pos, t, s, 0.5);
}

/** 軸。向きは X、Y、Z から選ぶ。段を付けて機械らしくする */
export function disc(tone: Tone, r: number, len: number, axis: 'x' | 'y' | 'z' = 'x', cap: Tone = 'dark'): THREE.BufferGeometry {
  const h = len / 2;
  const g = loft(tone, [
    { y: -h, w: r * 1.5, f: r * 0.75, e: 2, c: cap }, { y: -h + 0.012, w: r * 1.62, f: r * 0.81, e: 2 }, { y: -h * 0.86, w: r * 2, f: r, e: 2 },
    { y: h * 0.86, w: r * 2, f: r, e: 2 }, { y: h - 0.012, w: r * 1.62, f: r * 0.81, e: 2, c: cap }, { y: h, w: r * 1.5, f: r * 0.75, e: 2 },
  ], 14, 0.7);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return g;
}

/** 2点を結ぶ棒。伸縮する軸は sleeve を付ける */
export function rod(tone: Tone, a: V, b: V, r: number, r2 = r, sleeve = 0): THREE.BufferGeometry {
  const l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const list = [loft(tone, [{ y: -l / 2, w: r * 2, f: r, e: 2 }, { y: l / 2, w: r2 * 2, f: r2, e: 2 }], 8, 1)];
  if (sleeve) list.push(loft('frame', [{ y: -l / 2, w: sleeve * 2, f: sleeve, e: 2 }, { y: l * 0.08, w: sleeve * 2, f: sleeve, e: 2 }, { y: l * 0.12, w: sleeve * 1.5, f: sleeve * 0.75, e: 2 }], 8, 1));
  return along(join(list), a, b);
}

/** たるんだ配線 */
export function cable(tone: Tone, a: V, b: V, sag: V, r = 0.035): THREE.BufferGeometry {
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2 + sag[0], (a[1] + b[1]) / 2 + sag[1], (a[2] + b[2]) / 2 + sag[2]), new THREE.Vector3(...b));
  const q = c.getPoints(7);
  return join(q.slice(1).map((p, i) => rod(tone, q[i].toArray() as V, p.toArray() as V, r)));
}

/** 噴射口。内側が暗く、縁が焼けた金属 */
export function nozzle(p: V, dir: V, r: number): THREE.BufferGeometry {
  const l = Math.hypot(...dir);
  const g = loft('frame', [
    { y: 0, w: r * 1.1, f: r * 0.55, e: 2 }, { y: l * 0.3, w: r * 1.3, f: r * 0.65, e: 2, c: 'metal' }, { y: l * 0.36, w: r * 1.5, f: r * 0.75, e: 2 },
    { y: l * 0.9, w: r * 2, f: r, e: 2, c: 'metal' }, { y: l, w: r * 2, f: r, e: 2, c: 'dark' }, { y: l * 0.985, w: r * 1.6, f: r * 0.8, e: 2, c: 'dark' },
  ], 14, 0.7);
  g.translate(0, -l / 2, 0);
  return along(g, p, [p[0] + dir[0], p[1] + dir[1], p[2] + dir[2]]);
}

/** Y方向に作った部品を、a から b の向きへ置く。正面はできるだけ +Z に残す */
export function along(g: THREE.BufferGeometry, a: V, b: V): THREE.BufferGeometry {
  const y = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const x = new THREE.Vector3().crossVectors(y, new THREE.Vector3(0, 0, 1));
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
}

export const move = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
export const flip = (g: THREE.BufferGeometry) => {
  const c = g.clone().applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
  // 裏返った面の向きを戻す
  for (const k of Object.keys(c.attributes)) {
    const a = c.getAttribute(k);
    for (let i = 0; i < a.count; i += 3) {
      for (let q = 0; q < a.itemSize; q++) {
        const v = a.getComponent(i + 1, q);
        a.setComponent(i + 1, q, a.getComponent(i + 2, q));
        a.setComponent(i + 2, q, v);
      }
    }
  }
  return c;
};
export const join = (list: THREE.BufferGeometry[]) => mergeGeometries(list);
export const pair = (g: THREE.BufferGeometry) => [g, flip(g)];

const ramp = new THREE.DataTexture(new Uint8Array([92, 128, 196, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

/** 塗装と金属を描き分ける材質。段の付いた照り返しと、輪郭に沿った淡い光を足す */
export function skin(): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss; varying vec3 vRaw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss; vRaw = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGloss; varying vec3 vRaw;')
      .replace('#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 V = normalize(vViewPosition);
          vec3 Lk = directionalLights[0].direction;
          float sp = max(dot(normal, normalize(Lk + V)), 0.0);
          float hot = smoothstep(0.0, 0.02, pow(sp, 30.0) - 0.5) + 0.45 * smoothstep(0.0, 0.02, pow(sp, 9.0) - 0.5);
          outgoingLight += (diffuseColor.rgb * 0.75 + 0.18) * hot * vGloss * 0.5;
          // 逆光の後ろ姿でも形が沈まないよう、見ている側から弱く照らす
          outgoingLight += diffuseColor.rgb * 0.2 * smoothstep(0.25, 0.3, dot(normal, V)) + diffuseColor.rgb * 0.12 * smoothstep(0.7, 0.72, dot(normal, V));
          float rim = 1.0 - max(dot(normal, V), 0.0);
          outgoingLight += vec3(0.16, 0.2, 0.22) * smoothstep(0.62, 0.7, rim) * (0.25 + vGloss * 0.45);
        }
        #endif
        #include <opaque_fragment>`);
  };
  return hurtable(m, 'skin');
}

/** 撃たれると穴が開く外装の色 */
const ARMORED = new Set<Tone>(['main', 'sub', 'accent', 'loot', 'lootMark']);

/** 外装と印だけを、決まった塗りに替える。骨組みと金属はそのまま */
export function retint(g: THREE.BufferGeometry, tint: Tint) {
  const to = TONES.length + TINT_IDS.indexOf(tint) * 2;
  const t = g.getAttribute('tone');
  for (let i = 0; i < t.count; i++) {
    const n = TONES[t.getX(i)];
    if (n === 'main' || n === 'loot') t.setX(i, to);
    else if (n === 'accent' || n === 'lootMark') t.setX(i, to + 1);
  }
}

/** 役割の番号を、配色の色と光沢に直して1つの部品にまとめる */
export function paint(list: THREE.BufferGeometry[], s: Scheme, material: THREE.Material): THREE.Mesh {
  const g = mergeGeometries(list);
  const tone = g.getAttribute('tone');
  const shade = g.getAttribute('shade');
  const col = new Float32Array(tone.count * 3);
  const gloss = new Float32Array(tone.count);
  const plate = new Float32Array(tone.count);
  const table = [...TONES.map((t) => s[t]), ...TINT_IDS.flatMap((t) => [...TINTS[t]])].map((c) => new THREE.Color(c));
  for (let i = 0; i < tone.count; i++) {
    const n = tone.getX(i);
    const k = shade.getX(i);
    const c = table[n];
    col.set([Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)], i * 3);
    gloss[i] = GLOSS[TONES[n]] ?? 0.65;
    plate[i] = n >= TONES.length || ARMORED.has(TONES[n]) ? 1 : 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('gloss', new THREE.BufferAttribute(gloss, 1));
  g.setAttribute('plate', new THREE.BufferAttribute(plate, 1));
  g.deleteAttribute('tone');
  g.deleteAttribute('shade');
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

import * as THREE from 'three';
import { clothMesh, clothSkin, girth, Sheet, Stack, weave } from '../cloth';
import type { Live, LiveParts, Rig, Shape } from '../frame';
import { loft, move, disc, type V } from '../sculpt';

/**
 * 花びらの裳。木蓮の花を伏せたような、漆の花びらを腰に重ねる。
 * 閉じている間はつぼみのように脚を包み、噴かすと1枚ずつ開く
 */
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const color = (c: string) => new THREE.Color(c);

/** 色。表の根元、中ほど、先と、裏。上が外の花びら、下が内の花びら */
const DYES = [
  { root: color('#4a1c3a'), mid: color('#9c4a78'), tip: color('#f0d3d6'), back: color('#f4e9dd') },
  { root: color('#7a3a60'), mid: color('#d79fb4'), tip: color('#f8efe4'), back: color('#f4e9dd') },
];
const LEAF = { w: 64, h: 128 };
let tissue: THREE.DataTexture | null = null;
const petalSkin = () => (tissue ??= weave(LEAF.w * 2, LEAF.h * DYES.length, (u, _, x, y) => {
  const d = DYES[Math.floor(y / LEAF.h)];
  const v = (y % LEAF.h) / LEAF.h;
  const q = Math.abs(((x % LEAF.w) + 0.5) / LEAF.w - 0.5) * 2;
  // 根元の濃い色は、真ん中の筋に沿って先へ伸びる
  const k = clamp(v * 1.25 - (1 - q) * 0.22, 0, 1);
  const c = k < 0.5 ? d.root.clone().lerp(d.mid, k * 2) : d.mid.clone().lerp(d.tip, k * 2 - 1);
  if (u > 0.5) c.lerp(d.back, 0.35 + 0.6 * Math.min(1, v * 2.2));
  // 筋は5本。先へ行くほど消える
  if (q * 2.5 % 1 < 0.13 && v < 0.75) c.multiplyScalar(0.86 + 0.14 * (v / 0.75));
  return c;
}));

/**
 * 花びら1枚ずつの決まり。a は正面から左への向き、y は付け根の高さ、out は外への張り出し、shut と open は真下から外へ開く角度、
 * lay は脚から余分に離す幅で、重なる順。となりと同じ値にすると、脚に押された2枚が同じ面に重なってちらつく。curl は先の反り、roll は面のねじれ、rate は開く速さ。
 * 向き、高さ、長さ、開き方のどれも等しい間隔にしない。そろえると扇に見える
 */
const PETALS = [
  // 内。淡く、外のすき間からのぞく
  { dye: 1, a: 3.0, y: 0.02, out: 0, lay: 0, long: 3.1, wide: 1.0, shut: 0.16, open: 0.72, curl: 0.9, roll: 0.1, rate: 9 },
  { dye: 1, a: 1.92, y: 0.04, out: 0, lay: 0.03, long: 2.5, wide: 0.95, shut: 0.14, open: 0.66, curl: 1.1, roll: -0.16, rate: 11 },
  { dye: 1, a: -2.12, y: 0.0, out: 0, lay: 0.03, long: 2.75, wide: 0.9, shut: 0.12, open: 0.6, curl: 0.8, roll: 0.14, rate: 10 },
  { dye: 1, a: 0.78, y: 0.03, out: 0, lay: 0, long: 1.9, wide: 0.8, shut: 0.14, open: 0.5, curl: 0.9, roll: 0.1, rate: 12 },
  { dye: 1, a: -1.06, y: 0.02, out: 0, lay: 0, long: 2.1, wide: 0.8, shut: 0.12, open: 0.52, curl: 0.9, roll: -0.1, rate: 12 },
  // 外。濃く、左の後ろがいちばん長い
  { dye: 0, a: 2.45, y: 0.12, out: 0.07, lay: 0.15, long: 3.45, wide: 1.12, shut: 0.2, open: 1.02, curl: 1.0, roll: -0.12, rate: 8 },
  { dye: 0, a: -2.72, y: 0.1, out: 0.1, lay: 0.25, long: 2.6, wide: 1.2, shut: 0.26, open: 1.12, curl: 1.25, roll: 0.1, rate: 9 },
  { dye: 0, a: 1.38, y: 0.12, out: 0.1, lay: 0.25, long: 2.05, wide: 1.0, shut: 0.24, open: 0.92, curl: 1.2, roll: 0.13, rate: 11 },
  { dye: 0, a: -1.6, y: 0.13, out: 0.07, lay: 0.15, long: 2.9, wide: 1.0, shut: 0.18, open: 0.84, curl: 0.9, roll: -0.14, rate: 9 },
  { dye: 0, a: -0.6, y: 0.12, out: 0.1, lay: 0.25, long: 1.5, wide: 0.86, shut: 0.24, open: 0.72, curl: 1.1, roll: 0.12, rate: 13 },
  { dye: 0, a: 0.24, y: 0.12, out: 0.06, lay: 0.14, long: 1.3, wide: 0.86, shut: 0.16, open: 0.55, curl: 1.0, roll: -0.08, rate: 14 },
];
/** 開く順。となりどうしを続けて開かない */
const ORDER = [3, 6, 1, 8, 5, 0, 4, 7, 2, 9, 10];
const [NU, NV] = [7, 14];
/** 付け根から先までの、面の向きの変わり方。つぼみは、ふくらんでから脚へ寄り、先だけわずかに反る。開くと、全体がゆるく反る */
const BUD = [0.3, 0.2, 0.02, -0.12, -0.14, 0.16];
const BLOOM = [-0.1, 0.02, 0.06, 0.04, 0.12, 0.62];
const along = (k: number[], v: number) => {
  const f = Math.min(k.length - 1.001, v * (k.length - 1));
  const i = Math.floor(f);
  const t = f - i;
  return mix(k[i], k[i + 1], t * t * (3 - 2 * t));
};
/** 花びらの幅。細い付け根から、半ばを過ぎた所がいちばん広く、先は丸みのあるとがり */
const widthAt = (v: number) => (v < 0.6 ? 0.46 + 0.54 * Math.sin((v / 0.6) * Math.PI * 0.5) : Math.max(0.03, Math.cos(((v - 0.6) / 0.4) * Math.PI * 0.5) ** 0.72));

/** 花びらと腕の間に空ける幅と、よけるときの速さの上限（1秒あたり） */
const GAP = 0.09;
const QUICK = 12;
/** 根元の角度が、脚に押されて1秒に変わってよい量 */
const TURN = 4;
/** 横へ逃げる長さを探す刻み */
const STEP = 0.24;
/** 刃がこれより速く動いていたら、振っている途中とみなす（1秒あたり） */
const SWING = 6;
/** 当たりを調べる列。全部の列で調べなくても、幅の広い脚と腕は見つかる */
const COLS = [0, 2, 4, 6];

interface State { open: number; pitch: number; turn: number; lean: number; swing: number; tip: number }

/** 腕と腕の武器の一部を囲む箱。関節から見た端と、関節 */
interface Cell { joint: THREE.Object3D; min: THREE.Vector3; max: THREE.Vector3; to: THREE.Matrix4; /** 刃のある武器。速く動いている間はよけない */ blade: boolean; was: THREE.Vector3; /** 箱を包む球。当たらない箱を先に外す */ r: number }
/** 1つの関節に付いた形を、長い向きに切り分けて箱で囲む。武器の大きさや形は、いま付いている物から測る */
function cellsOf(joint: THREE.Object3D, n: number, blade = false): Cell[] {
  const list: THREE.Vector3[] = [];
  for (const o of joint.children) if (o instanceof THREE.Mesh) {
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) list.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrix));
  }
  if (!list.length) return [];
  const all = new THREE.Box3().setFromPoints(list);
  const size = all.getSize(new THREE.Vector3());
  const long = size.y > size.x && size.y > size.z ? 'y' : size.z > size.x ? 'z' : 'x';
  const step = size[long] / n;
  return Array.from({ length: n }, (_, k) => {
    const box = new THREE.Box3();
    const from = all.min[long] + k * step;
    // 三角形の大きい所は、区切りの中に点が無いことがある。区切りをまたぐ三角形の点も入れる
    for (let i = 0; i + 2 < list.length; i += 3) {
      const t = [list[i], list[i + 1], list[i + 2]];
      if (Math.min(...t.map((v) => v[long])) <= from + step && Math.max(...t.map((v) => v[long])) >= from) for (const v of t) box.expandByPoint(v);
    }
    box.min[long] = Math.max(box.min[long], from);
    box.max[long] = Math.min(box.max[long], from + step);
    return { joint, min: box.min, max: box.max, to: new THREE.Matrix4(), blade, was: new THREE.Vector3(NaN), r: box.min.distanceTo(box.max) / 2 };
  }).filter((c) => c.max.x > c.min.x);
}

function petalsLive({ at, S, material, worn }: LiveParts, hold: Rig['hold']): Live {
  const W = S.W;
  const sheets = PETALS.map(() => new Sheet(NU, NV, 0.065, 1));
  for (const s of sheets) (s.geo.getAttribute('gloss').array as Float32Array).fill(0.4);
  const stack = new Stack(sheets, (i) => PETALS[i].dye, DYES.length);
  const cloth = clothSkin(petalSkin());
  const mesh = clothMesh(stack.geo, cloth);
  const way = PETALS.map(({ a }) => ({ o: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), s: new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)) }));
  const roots = PETALS.map(({ a, y, out }) => new THREE.Vector3(Math.sin(a) * (0.42 + out) * W, y, Math.cos(a) * (0.36 + out)));
  const state: State[] = PETALS.map((k) => ({ open: 0, pitch: k.shut, turn: 0, lean: 0, swing: 0, tip: 0 }));
  /** 左肩に布や盾があるときは、左の花びらを開きすぎない */
  const room = PETALS.map(({ a }) => (worn.has('shoulder') && a > 0.3 && a < 2.7 ? 0.55 : 1));
  let root: THREE.Object3D;
  const was = new THREE.Vector3(NaN);
  const speed = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const inv = new THREE.Matrix4();
  const legs = [[at.thighL, at.shinL, at.footL], [at.thighR, at.shinR, at.footR]];
  let since = 0;
  let wasOn = false;
  let fresh = 2;

  /** 脚に当たらない、いちばん小さい開き。脚の上の点ごとに、外へ逃げる角度を求める */
  const clear = () => {
    inv.copy(at.pelvis.matrixWorld).invert();
    const spots = legs.flatMap((l) => {
      const [hip, knee, foot] = l.map((o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv));
      return [hip.clone().lerp(knee, 0.45), hip.clone().lerp(knee, 0.75), knee, knee.clone().lerp(foot, 0.3), knee.clone().lerp(foot, 0.65)];
    });
    return PETALS.map((k, i) => {
      let need = -1;
      for (const p of spots) {
        v3.copy(p).sub(roots[i]);
        const down = -v3.y;
        if (down < 0.4 || down > k.long + 0.35) continue;
        const side = Math.abs(v3.dot(way[i].s)) / (k.wide * 0.4 + 0.3 * S.limb);
        if (side > 1) continue;
        // 横へ外れるほど、なめらかに効かなくする
        need = Math.max(need, mix(Math.atan2(v3.dot(way[i].o) + 0.32 * S.limb, down), -0.4, side ** 3));
      }
      return need;
    });
  };

  /** 花びらの点を、脚の表より外へ、花びらの向く側へ出す。傾きだけでは、体の細かい形までは避けられない */
  const caps = legs.flatMap(([hip, knee, foot]) => [
    { a: hip, b: knee, r: girth(hip, -0.3, -S.thigh + 0.3) + 0.1 },
    { a: knee, b: foot, r: girth(knee, -0.2, -S.shin * 0.6) + 0.1 },
  ]);
  const pins = caps.map(() => ({ a: new THREE.Vector3(), d: new THREE.Vector3() }));
  const away = new THREE.Vector3();
  const aim = () => {
    inv.copy(at.pelvis.matrixWorld).invert();
    caps.forEach((c, i) => {
      pins[i].a.setFromMatrixPosition(c.a.matrixWorld).applyMatrix4(inv);
      pins[i].d.setFromMatrixPosition(c.b.matrixWorld).applyMatrix4(inv).sub(pins[i].a);
    });
  };
  /** 点が脚の中にあれば、表まで出す向きと長さを out に足す */
  const shove = (at: THREE.Vector3, o: THREE.Vector3, lay: number, out: THREE.Vector3) => {
    for (let i = 0; i < caps.length; i++) {
      const { a, d } = pins[i];
      const R = caps[i].r + lay;
      const px = at.x + out.x, py = at.y + out.y, pz = at.z + out.z;
      const dd = d.lengthSq() || 1;
      const t = clamp(((px - a.x) * d.x + (py - a.y) * d.y + (pz - a.z) * d.z) / dd, 0, 1);
      // ももの付け根は帯と花びらに隠れる。ここをよけると、根元が折れる
      if (i % 2 === 0 && t < 0.1) continue;
      const x = px - a.x - d.x * t, y = py - a.y - d.y * t, z = pz - a.z - d.z * t;
      const q = x * x + y * y + z * z - R * R;
      if (q >= 0) continue;
      // 立った脚からは外へ、前へ水平に上げた脚からは上へ逃がす
      away.copy(o).setY(0.5).addScaledVector(d, -(o.x * d.x + o.z * d.z + 0.5 * d.y) / dd).normalize();
      const b = x * away.x + y * away.y + z * away.z;
      out.addScaledVector(away, -b + Math.sqrt(b * b - q));
    }
  };
  /** 段ごとに逃がす量 */
  const need = Array.from({ length: NV }, () => new THREE.Vector3());
  const bend = Array.from({ length: NV }, () => new THREE.Vector3());
  const base = Array.from({ length: NV }, () => new THREE.Vector3());
  const goal = Array.from({ length: NV }, () => new THREE.Vector3());
  /** いま逃がしている量と、腕をよける向きの番号。1枚ずつ */
  const now = PETALS.map(() => Array.from({ length: NV }, () => new THREE.Vector3()));
  const side = PETALS.map(() => 0);
  const means = PETALS.map(() => [0, 0, 0]);
  /** 当たった段の量を、根元へ向けてなだらかに減らし、その先は一緒に運ぶ。goal に足す */
  const spread = () => {
    for (let j = 0; j < NV; j++) {
      bend[j].set(0, 0, 0);
      for (let k = 2; k < NV; k++) {
        const f = j < k ? (j / k) ** 1.5 : 1;
        if (need[k].length() * f > bend[j].length()) bend[j].copy(need[k]).multiplyScalar(f);
      }
    }
    for (let j = 1; j < NV; j++) goal[j].addScaledVector(bend[j - 1], 0.25).addScaledVector(bend[j], 0.5).addScaledVector(bend[Math.min(NV - 1, j + 1)], 0.25);
  };
  const legsNeed = (p: Float32Array, o: THREE.Vector3, lay: number) => {
    let most = 0;
    for (let j = 0; j < NV; j++) {
      need[j].set(0, 0, 0);
      if (j > 1) for (const n of COLS) {
        push.set(0, 0, 0);
        shove(spot.fromArray(p, (n * NV + j) * 3).add(goal[j]), o, lay, push);
        if (push.lengthSq() > need[j].lengthSq()) need[j].copy(push);
      }
      most = Math.max(most, need[j].length());
    }
    return most;
  };
  const armsNeed = (p: Float32Array, i: number, k: number) => {
    const way = aside[i][k];
    let most = 0;
    for (let j = 0; j < NV; j++) {
      let far = 0;
      if (j > 1) for (const n of COLS) far = Math.max(far, within(spot.fromArray(p, (n * NV + j) * 3).add(goal[j]), way, k > 0));
      need[j].copy(way).multiplyScalar(far);
      most = Math.max(most, far);
    }
    return most;
  };
  /**
   * 1枚を、脚と腕から逃がす。点ごとに動かすと面がつぶれるので、段ごとに同じだけ動かす。
   * 腕からは、内、左、右のうち、いちばん少ない動きで済む向きへ逃がす。dt が無限大なら、その場で落ち着いた形にする
   */
  const dodge = (i: number, p: Float32Array, dt: number) => {
    const fixed = Number.isFinite(dt);
    // 当たりを調べるのは1枚につき2コマに1回。半分ずつ交代で調べ、間は前の答えへ動かす
    if (!fixed || (beat + i) % 2 === 0) {
      seek(i, p, fixed ? dt * 2 : 0);
      goal.forEach((g, j) => want[i][j].copy(g));
    }
    for (let j = 1; j < NV; j++) {
      now[i][j].add(push.copy(want[i][j]).sub(now[i][j]).clampLength(0, QUICK * dt));
      for (let n = 0; n < NU; n++) {
        const q = (n * NV + j) * 3;
        p[q] += now[i][j].x;
        p[q + 1] += now[i][j].y;
        p[q + 2] += now[i][j].z;
      }
    }
  };
  let beat = 0;
  const want = PETALS.map(() => Array.from({ length: NV }, () => new THREE.Vector3()));
  /** 1枚の逃がす量を goal に求める。dt が 0 なら、腕をよける向きをその場で決める */
  const seek = (i: number, p: Float32Array, dt: number) => {
    const { o } = way[i];
    for (const g of goal) g.set(0, 0, 0);
    const clearLegs = () => { if (legsNeed(p, o, PETALS[i].lay) > 0) spread(); };
    clearLegs();
    clearLegs();
    if (close.length && armsNeed(p, i, side[i]) > 0) {
      // ほかの向きと比べるのは、4回に1回
      if (!dt || (beat >> 1) % 4 === i % 4) {
        goal.forEach((g, j) => base[j].copy(g));
        const costs = aside[i].map((_, k) => {
          goal.forEach((g, j) => g.copy(base[j]));
          const far = armsNeed(p, i, k);
          spread();
          // 逃げた先で脚に当たる向きは、高くつくとみなす
          const leg = legsNeed(p, o, 0.05);
          return far + (leg > 0.04 ? 1.5 + leg : 0);
        });
        goal.forEach((g, j) => g.copy(base[j]));
        // 向きは、しばらくの平均で、はっきり得なときだけ替える。歩くたびに替えると、腕の中を行ったり来たりする
        const mean = means[i];
        costs.forEach((c, k) => { mean[k] += (c - mean[k]) * (dt ? Math.min(1, dt * 12) : 1); });
        const best = mean.indexOf(Math.min(...mean));
        if (mean[best] < mean[side[i]] * 0.7) side[i] = best;
      }
      for (let pass = 0; pass < 2; pass++) {
        if (armsNeed(p, i, side[i]) > 0) spread();
        clearLegs();
      }
      if (armsNeed(p, i, side[i]) > 0) spread();
    }
  };
  /** 腕をよける向き。内、左回り、右回り */
  const aside = way.map(({ o, s }) => [o.clone().negate().setY(-0.25).normalize(), s.clone(), s.clone().negate()]);
  const push = new THREE.Vector3();
  const spot = new THREE.Vector3();

  /** 腕の箱。1コマ目に、いま付いている武器から測る */
  let cells: Cell[] | null = null;
  let close: Cell[] = [];
  const arms = (dt: number) => {
    cells ??= (['L', 'R'] as const).flatMap((q) => {
      return [...cellsOf(at[`forearm${q}`], 3), ...cellsOf(at[`hand${q}`], 1), ...cellsOf(at[`grip${q}`], 6, ['sword', 'axe', 'great'].includes(hold[q]))];
    });
    const mid = new THREE.Vector3();
    close = cells.filter((c) => {
      c.to.multiplyMatrices(inv, c.joint.matrixWorld);
      mid.addVectors(c.min, c.max).multiplyScalar(0.5).applyMatrix4(c.to);
      c.to.invert();
      const fast = c.was.distanceTo(mid) > SWING * dt;
      c.was.copy(mid);
      // 剣や斧が振り抜く一瞬に花びらを横切るのは、よけない
      if (c.blade && fast) return false;
      // 花びらの届かない所の箱は、先に外す
      return mid.y < 1.2 && Math.hypot(mid.x, mid.y, mid.z) < 5;
    });
  };
  const local = new THREE.Vector3();
  const ray = new THREE.Vector3();
  /** 点から way の向きへ伸ばした線が、腕の箱を抜けるまでの長さ。reach までに当たらなければ 0 */
  const through = (p: THREE.Vector3, way: THREE.Vector3, reach: number) => {
    let far = 0;
    for (const c of close) {
      const x = c.was.x - p.x, y = c.was.y - p.y, z = c.was.z - p.z;
      const along = x * way.x + y * way.y + z * way.z;
      const R = c.r + GAP * 1.8;
      if (along < -R || along > reach + R || x * x + y * y + z * z - along * along > R * R) continue;
      local.copy(p).applyMatrix4(c.to);
      ray.copy(way).applyMatrix3(turn.setFromMatrix4(c.to));
      let [from, to] = [0, reach + 3];
      for (const k of ['x', 'y', 'z'] as const) {
        const [lo, hi] = [c.min[k] - GAP - local[k], c.max[k] + GAP - local[k]];
        if (Math.abs(ray[k]) < 1e-5) {
          if (lo > 0 || hi < 0) to = -1;
          continue;
        }
        const [a, b] = [lo / ray[k], hi / ray[k]];
        from = Math.max(from, Math.min(a, b));
        to = Math.min(to, Math.max(a, b));
      }
      if (to > from && from < reach) far = Math.max(far, to);
    }
    return far;
  };
  const inward = new THREE.Vector3();
  const moved = new THREE.Vector3();
  /**
   * 点が腕の中か、腕より外側にあれば、way の向きへ逃げる長さ。
   * 腕に当たっていなくても、外へ回り込んだ花びらは、武器を隠してしまう
   */
  const within = (p: THREE.Vector3, way: THREE.Vector3, sideways: boolean) => {
    const covers = (q: THREE.Vector3) => {
      const d = Math.hypot(q.x, q.z);
      return d > 0.3 ? through(q, inward.set(-q.x / d, 0, -q.z / d), d - 0.3) : 0;
    };
    if (!covers(p)) return 0;
    if (!sideways) return through(p, way, 3);
    for (let t = STEP; t < 2; t += STEP) if (!covers(moved.copy(p).addScaledVector(way, t))) return covers(moved.copy(p).addScaledVector(way, t - STEP / 2)) ? t : t - STEP / 2;
    return 2;
  };
  const turn = new THREE.Matrix3();

  const draw = (dt = Infinity) => {
    beat++;
    aim();
    arms(dt);
    const nor = new THREE.Vector3();
    PETALS.forEach((k, i) => {
      const { o, s } = way[i];
      const st = state[i];
      const { at: p, shade } = sheets[i];
      const mid = roots[i].clone();
      const step = k.long / (NV - 1);
      const b = clamp(st.open, 0, 1);
      for (let j = 0; j < NV; j++) {
        const v = j / (NV - 1);
        const a = st.pitch + mix(along(BUD, v), along(BLOOM, v), b) * k.curl + st.tip * v * v;
        nor.copy(o).multiplyScalar(Math.cos(a)).setY(Math.sin(a));
        if (j) mid.addScaledVector(o, Math.sin(a) * step).addScaledVector(s, Math.sin(st.lean) * v * step * 1.6).setY(mid.y - Math.cos(a) * step);
        const w = k.wide * widthAt(v);
        const twist = k.roll * v * (1 + b);
        for (let n = 0; n < NU; n++) {
          const u = n / (NU - 1) - 0.5;
          // 両端を脚の側へ丸め、先の縁だけを外へめくる
          const cup = -u * u * w * mix(1.5, 0.95, b) * (1 - v * 0.55) + Math.abs(u) ** 3 * v ** 3 * 1.1 * k.curl * w;
          const wave = Math.sin(u * 7 + i * 2.1) * 0.035 * v * v;
          spot.copy(mid).addScaledVector(s, u * w * Math.cos(twist)).addScaledVector(nor, u * w * Math.sin(twist) + cup + wave);
          const q = n * NV + j;
          spot.toArray(p, q * 3);
          // 内の花びらと付け根は、上に重なる花びらの陰に沈める
          shade[q] = (k.dye ? 0.86 : 0.95) * mix(0.72, 1.08, Math.min(1, v * 1.7)) - Math.abs(u) * 0.06;
        }
      }
      dodge(i, p, dt);
    });
    stack.commit();
    cloth.color.copy(material.color);
  };

  const rest = () => {
    const need = clear();
    PETALS.forEach((k, i) => Object.assign(state[i], { open: 0, pitch: Math.max(k.shut, need[i]), turn: 0, lean: 0, swing: 0, tip: 0 }));
    speed.set(0, 0, 0);
    was.setFromMatrixPosition(root.matrixWorld);
    since = 0;
    wasOn = false;
  };
  return {
    mesh,
    opens: true,
    get root() { return root; },
    set root(o: THREE.Object3D) { root = o; },
    settle() {
      rest();
      draw();
    },
    step(dt, on) {
      if (dt <= 0) return;
      if (fresh > 0 && fresh--) return rest(), draw();
      v3.setFromMatrixPosition(root.matrixWorld);
      const move = v3.clone().sub(was).divideScalar(dt);
      was.copy(v3);
      // 飛ぶ場所で移ったときは、風にしない
      if (move.length() < 140) speed.lerp(move, 1 - Math.exp(-dt * 14));
      const wind = speed.clone().negate().transformDirection(inv.copy(at.pelvis.matrixWorld).invert()).multiplyScalar(Math.min(60, speed.length()));
      if (on !== wasOn) since = 0;
      wasOn = on;
      since += dt;
      const need = clear();
      const n = Math.min(4, Math.ceil(dt * 90));
      const h = Math.min(dt, 0.06) / n;
      PETALS.forEach((k, i) => {
        const s = state[i];
        if (since > ORDER[i] * (on ? 0.028 : 0.018)) s.open += ((on ? 1 : 0) - s.open) * (1 - Math.exp(-dt * (on ? k.rate : k.rate * 0.7)));
        // 前からの風は、後ろの花びらを持ち上げ、前の花びらを脚へ押さえる。落ちている間は、みな下からふくらむ
        // 開いた後ろの花びらが水平を越えて裏返らないよう、開くほど風を弱める
        const push = clamp(wind.dot(way[i].o) * 0.011, -0.2, 0.34) * (1 - 0.75 * s.open) + clamp(wind.y * 0.016, -0.12, 0.5);
        const goal = mix(k.shut, k.open * room[i], s.open) + push;
        const pull = k.rate * k.rate * 1.5;
        for (let q = 0; q < n; q++) {
          s.turn += ((goal - s.pitch) * pull - s.turn * k.rate * 0.85) * h;
          s.pitch += s.turn * h;
          s.swing += ((clamp(wind.dot(way[i].s) * 0.006, -0.22, 0.22) - s.lean) * pull - s.swing * k.rate * 0.8) * h;
          s.lean += s.swing * h;
        }
        if (s.pitch < need[i]) {
          s.pitch = Math.min(need[i], s.pitch + TURN * dt);
          s.turn = Math.max(0, s.turn);
        }
        // 先は、根元の動きに遅れてしなう
        s.tip += (clamp(-s.turn * 0.09, -0.4, 0.4) - s.tip) * (1 - Math.exp(-dt * 18));
      });
      draw(dt);
    },
  };
}

export function petals(r: Rig, S: Shape) {
  const q = S.W;
  // 花びらの内に隠れる、前と後ろの板を外す。股の円い軸は腰の横へ張り出すので、細い物に替える
  for (const k of ['rump', 'frontPlate', 'axle', 'hipL', 'hipR']) r.drop(k);
  r.add('pelvis', move(disc('dark', 0.15 * S.limb, S.hip * 2 + 0.2), 0, -0.05, 0));
  r.live.push({ joint: 'pelvis', make: (p) => petalsLive(p, r.hold) });
  // 花びらの付け根を覆う漆の帯と、左の前で結んだ紐
  const knot: V = [0.2 * q, 0.17, 0.54];
  r.add('pelvis', loft('main', [{ y: -0.04, w: 1.1 * q, f: 0.5, e: 2.2 }, { y: 0.1, w: 1.14 * q, f: 0.53, e: 2.2 }, { y: 0.24, w: 0.98 * q, f: 0.46, e: 2.2 }, { y: 0.34, w: 0.8 * q, f: 0.38, e: 2.2 }], 24, 1), loft('accent', [{ y: 0.13, w: 1.15 * q, f: 0.535, e: 2.2 }, { y: 0.19, w: 1.08 * q, f: 0.505, e: 2.2 }], 24, 1));
  r.add('pelvis', move(disc('accent', 0.1, 0.1, 'z', 'main'), ...knot));
}

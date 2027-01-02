import * as THREE from 'three';
import { belts, sheds, type Yard } from '../core/belts';
import { makeRng } from '../core/math';
import { mapDef, type Block, type World } from '../core/world';
import { mouth } from './passage';
import { armor, box, solid, toon } from './shapes';
import type { Still } from './still';

/**
 * 動き続ける工場の街。同じ棟のあいだを床の帯が走り、作りかけの機械と部品を運び続ける。
 * 人の工場と違い、扉も窓も札も無い。見慣れない物は3つだけ：動く床、棟の口から伸びて働く腕、吊られて流れる作りかけの体
 */
type Geo = THREE.BufferGeometry;
const REACH = 620;
/** 帯の流れの時計。棟の中の部屋（passage.ts）も同じ物を進める */
export const time = { value: 0 };
/** 吊り荷を高く上げてよける所（x、z と半径）。下で大事な物を見せる戦いで使う。r が 0 なら、よけない */
export const raised = { x: 0, z: 0, r: 0 };
/** 継ぎ目の無い、釉薬のような外皮。棟ごとに明るさだけを変える */
const SKIN = ['#dcdcc6', '#cbd0b6', '#e6e3d0'];
const DARK = '#27332c';
const RIB = '#66756a';
const LIT = '#d8f06a';
/** 新しい型の体と、体に付ける部品の色。部品だけが橙なので、帯でも体でも目に入る */
const BODY = '#46544c';
const PART = '#e08a34';
const WARM = '#f2a63c';
/** 棟の1段の高さと、口の並ぶ高さ */
const STORY = 9;
const MOUTH = 10.5;

/** 棟に掘る大きな口。x を中心に w の幅、高さ h、奥行き deep。dir は口から奥への向き（Z） */
interface Gape { x: number; w: number; h: number; deep: number; dir: number }
/** 棟1つ。同じ段を積み、継ぎ目だけが光る。通り側に口が並ぶ。far は遠くの物で、細部を省く */
function shed(b: Block, far: boolean, rng: () => number, gape?: Gape): { hard: Geo[]; lit: Geo[] } {
  const hard: Geo[] = [];
  const lit: Geo[] = [];
  const skin = SKIN[Math.floor(rng() * SKIN.length)];
  const n = Math.max(2, Math.round(b.h / STORY));
  const s = b.h / n;
  for (let i = 0; i < n; i++) {
    const inset = i % 2 ? 0.9 : 0;
    const cut = gape && i * s < gape.h ? gape : null;
    if (!cut) hard.push((far ? box : armor)(skin, (b.hx - inset) * 2, s - 0.7, (b.hz - inset) * 2, b.x, i * s + s / 2, b.z));
    else {
      // 口の左右と、突き当たりの奥だけを建てる。口の中は、段の継ぎ目の隙間も埋める
      for (const q of [-1, 1]) {
        const [from, to] = [cut.x + (q * cut.w) / 2, b.x + q * (b.hx - inset)];
        hard.push(armor(skin, Math.abs(to - from), s - 0.7, (b.hz - inset) * 2, (from + to) / 2, i * s + s / 2, b.z), box('#1b2520', 0.5, s, cut.deep, from + q * 0.1, i * s + s / 2, b.z - cut.dir * (b.hz - cut.deep / 2 - 1)));
      }
      hard.push(box(DARK, cut.w + 1, s, b.hz * 2 - cut.deep - 2, cut.x, i * s + s / 2, b.z + (cut.dir * cut.deep) / 2));
    }
    // 継ぎ目は外まわりの細い縁だけ。中まで板にすると、カメラの前で壁が切れたときに黒い面が宙に残る
    const edge = (c: string, t: number, out: number) => [-1, 1].flatMap((q) => [
      box(c, 0.5, t, (b.hz - 2.4) * 2, b.x + q * (b.hx - 1.5 + out), (i + 1) * s - 0.35, b.z),
      ...(cut && q === -cut.dir && (i + 1) * s < cut.h + 2
        ? [-1, 1].map((w) => { const [from, to] = [cut.x + w * (cut.w / 2 + 1), b.x + w * (b.hx - 2.4)]; return box(c, Math.max(0.1, Math.abs(to - from)), t, 0.5, (from + to) / 2, (i + 1) * s - 0.35, b.z + q * (b.hz - 1.5 + out)); })
        : [box(c, (b.hx - 2.4) * 2, t, 0.5, b.x, (i + 1) * s - 0.35, b.z + q * (b.hz - 1.5 + out))]),
      ...(far ? [] : [-1, 1].map((w) => box(c, 1.7, t, 0.5).rotateY(q * w * Math.PI / 4).translate(b.x + q * (b.hx - 2 + out), (i + 1) * s - 0.35, b.z + w * (b.hz - 2 + out)))),
    ]);
    hard.push(...edge(DARK, 0.8, 0));
    if (i % 2 === 0) lit.push(...edge(LIT, 0.24, 0.1));
  }
  // 屋根。熱を吐く筒が、同じ間隔で並ぶ
  for (const z of [-0.5, 0, 0.5]) hard.push(box(RIB, b.hx * 1.1, 2.6, 3.2, b.x, b.h + 1.1, b.z + z * b.hz, 0.86));
  if (far) return { hard, lit };
  for (const q of [-1, 1]) {
    const face = b.x + q * b.hx;
    for (const z of [-0.56, 0, 0.56]) {
      const at = b.z + z * b.hz;
      // 口。人の戸口に見えないよう、地面から離して横に長く開ける。奥で炉が光り、手前に組みかけの胴と脚の影が並ぶ
      hard.push(box(DARK, 0.5, 8.4, 11, face, MOUTH, at), box(RIB, 2.2, 1, 12.4, face, MOUTH + 4.5, at), box(RIB, 2.8, 1.2, 12.4, face, MOUTH - 4.5, at),
        ...[-2.7, 2.3].flatMap((d, n) => [box(DARK, 1, 2.3, 3.1, face, MOUTH + 0.5 + n * 0.5, at + d), box(DARK, 1, 4, 0.4, face, MOUTH + 2.6, at + d), ...[-1.05, 1.05].map((w) => box(DARK, 1, 2.2, 0.8, face, MOUTH - 1.6 + n * 0.5, at + d + w))]));
      lit.push(box('#8a4a1c', 0.6, 5.6, 9.6, face, MOUTH - 0.6, at), box(WARM, 0.72, 1.5, 9.6, face, MOUTH - 3.1, at));
    }
  }
  return { hard, lit };
}

/** 床。棟の下まで続く同じ升目。溝だけが暗い */
export function ground(): THREE.Mesh {
  const m = toon({ vertexColors: false, color: '#ffffff' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        float odd(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 g = vGround / 5.0;
        float px = length(fwidth(g));
        vec2 e = abs(fract(g) - 0.5);
        float seam = step(0.47, max(e.x, e.y)) * (1.0 - smoothstep(0.05, 0.3, px));
        float tone = odd(floor(g)) * (1.0 - smoothstep(0.1, 0.5, px));
        vec3 c = mix(vec3(0.17, 0.215, 0.18), vec3(0.215, 0.265, 0.215), step(0.7, tone));
        // こぼれた油ではなく、磨かれて光る跡。帯に沿って縦に伸びる
        float worn = step(0.8, odd(vec2(floor(g.x * 2.0), floor(g.y * 0.25))));
        c += vec3(0.035, 0.045, 0.03) * worn;
        diffuseColor.rgb *= c * (1.0 - seam * 0.5);`);
  };
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), m);
  f.receiveShadow = true;
  return f;
}

/** 動く床の帯。板の継ぎ目と矢羽根が、運ぶ速さのまま流れる */
export function moving(list: ReturnType<typeof belts>): THREE.Mesh {
  const geos = list.map((b) => {
    const g = new THREE.PlaneGeometry(b.hx * 2, b.hz * 2).rotateX(-Math.PI / 2).toNonIndexed();
    const n = g.getAttribute('position').count;
    // r に横の位置（-1〜1）、g に流れる速さを入れる
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set([Math.sign(g.getAttribute('position').getX(i)) * 0.5 + 0.5, b.vz / 40 + 0.5, 1], i * 3);
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g.translate(b.x, 0.09, b.z);
  });
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time; varying vec2 vGround;').replace('#include <color_fragment>', `
      float side = (vColor.r - 0.5) * 2.0;
      float v = (vColor.g - 0.5) * 40.0;
      float run = vGround.y - v * time;
      float px = fwidth(run);
      float clear_ = 1.0 - smoothstep(0.5, 2.6, px);
      // 板の継ぎ目が、流れる先へ尖った形。印を描かなくても、向きが読める
      float fold = run + sign(v) * abs(side) * 4.5;
      float plate = step(0.9, fract(fold / 3.0));
      float mark = step(0.86, fract(fold / 12.0)) * step(abs(side), 0.86);
      vec3 c = mix(vec3(0.085, 0.11, 0.095), vec3(0.045, 0.06, 0.052), plate * clear_);
      c = mix(c, vec3(0.42, 0.5, 0.2), mark * clear_ * 0.9);
      float rim = step(0.9, abs(side));
      c = mix(c, vec3(0.62, 0.74, 0.26), rim);
      diffuseColor = vec4(c, 1.0);`);
  };
  const mesh = solid(geos, m);
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

/** 吊られて流れる、作りかけの体。組みかけ（view/foes/halfling.ts）と同じ胴と4本の脚で、まだ光っていない */
export const husk = (): Geo[] => [
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box('#7f8f76', 0.5, 4.2, 0.5, x * 1.9, 0.4, z * 1.4))),
  ...[-1.7, 2.5].map((y) => armor(BODY, 4.8, 0.8, 3.9, 0, y, 0)),
  armor(BODY, 2.7, 3, 2.4, 0, 0.4, 0), ...[-1, 1].map((z) => armor(BODY, 3.2, 2.2, 0.4, 0, 1, z * 1.75)),
  // 力の入っていない脚が、ばらばらに垂れる
  ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [armor(BODY, 1.2, 2.3, 1.2, x * 1.8, -3, z * 1.2), box('#7f8f76', 0.6, 1.7, 0.6, x * 1.8, -4.9, z * 1.35), box(DARK, 1.5, 0.5, 1.7, x * 1.8, -5.9, z * 1.45)])),
];

export function buildYard(world: World, y: Yard, cutaway: <T extends THREE.Material>(m: T) => T): Still {
  const rng = makeRng(41);
  const group = new THREE.Group();
  const near = world.blocks.filter((b) => b.kind === 'shed');
  // ダンジョンへ入る、棟に開いた大きな口。扉は無く、帯の幅に合わせた枠が奥へ続く
  const frame: { bare: Geo[]; lit: Geo[] } = { bare: [], lit: [] };
  const gapes = new Map<Block, Gape>();
  for (const p of (world.portals ?? []).filter((q) => mapDef(q.to).dungeon)) {
    const b = near.filter((k) => Math.abs(k.x - p.x) < k.hx).sort((m, n) => Math.abs(m.z - p.z) - m.hz - (Math.abs(n.z - p.z) - n.hz) || n.h - m.h)[0];
    if (!b) continue;
    const dir = Math.sign(b.z - p.z);
    gapes.set(b, { x: p.x, w: 24, h: 24, deep: 26, dir });
    mouth(frame, p.x, b.z - dir * (b.hz - 0.5), dir, 24, 24, LIT, 24);
    frame.bare.push(box('#141c18', 24, 0.14, 15, p.x, 0.12, p.z + dir * 6), ...[-1, 1].map((q) => box(RIB, 1, 0.5, 15, p.x + q * 12.5, 0.25, p.z + dir * 6)));
  }
  const all = [...near.map((b) => shed(b, false, rng, gapes.get(b))), ...sheds(y, world.radius, REACH).map((b) => shed(b, true, rng))];
  all.push({ hard: frame.bare, lit: frame.lit });
  const walls = solid(all.flatMap((k) => k.hard), cutaway(toon()));
  walls.name = 'walls';
  walls.frustumCulled = false;
  const lit = solid(all.flatMap((k) => k.lit), cutaway(new THREE.MeshBasicMaterial({ vertexColors: true })));
  lit.castShadow = lit.receiveShadow = false;
  lit.frustumCulled = false;
  const lanes = belts(y, world.radius, REACH);
  group.add(ground(), moving(lanes), walls, lit);

  // 通りをまたぐ梁。棟の列のあいだごとに1本
  const rails: Geo[] = [];
  const rows = Math.floor(world.radius / y.pitch[1]);
  const HIGH = 27;
  const GATE = 5;
  /** 大きな口の前には、柱を立てない */
  const holed = (x: number, z: number) => (world.portals ?? []).some((p) => mapDef(p.to).dungeon && Math.hypot(p.x - x, p.z - z) < 20);
  for (let k = -rows; k <= rows; k++) {
    rails.push(box(DARK, world.radius * 2.6, 1.1, 1.4, 0, HIGH, k * y.pitch[1]), box(RIB, world.radius * 2.6, 0.5, 2.4, 0, HIGH - 0.8, k * y.pitch[1]));
    // 柱は、吊られた体の通り道の両脇に立てて門にする
    for (let i = -4; i <= 4; i++) if (i && !holed((i - Math.sign(i) * 0.5) * y.pitch[0], k * y.pitch[1])) for (const q of [-1, 1]) rails.push(box(RIB, 1.3, HIGH, 1.3, (i - Math.sign(i) * 0.5) * y.pitch[0], HIGH / 2, k * y.pitch[1] + q * GATE), ...(q > 0 ? [box(DARK, 1.6, 1.2, GATE * 2, (i - Math.sign(i) * 0.5) * y.pitch[0], HIGH, k * y.pitch[1])] : []));
  }
  const rail = solid(rails, cutaway(toon()));
  rail.frustumCulled = false;
  group.add(rail);

  const put = new THREE.Object3D();
  const many = (geos: Geo[], n: number) => {
    // 腕や吊られた体が、カメラと自機のあいだを通っても、自機を隠さない
    const one = solid(geos, cutaway(toon()));
    const m = new THREE.InstancedMesh(one.geometry, one.material, n);
    m.castShadow = true;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  // 吊られて流れる体。棟の列のあいだを、横へ運ばれていく
  const span = world.radius * 2.4;
  const hung = Array.from({ length: (rows * 2 + 1) * 7 }, (_, n) => ({ row: Math.floor(n / 7) - rows, at: ((n % 7) / 7) * span, sway: rng() * 6 }));
  const bodies = many([...husk(), box(DARK, 0.4, 6.4, 0.4, 0, 5.9, 0)], hung.length);
  // 帯に載って流れる部品。踏んでも当たらない、低い板
  const own = belts(y, world.radius);
  const loads = own.flatMap((b) => Array.from({ length: Math.floor(b.hz / 14) }, (_, n) => ({ b, at: n * 28 + rng() * 9, x: (rng() - 0.5) * b.hx * 1.1, turn: Math.floor(rng() * 4) * (Math.PI / 2) })));
  const parts = many([armor(PART, 2.9, 0.9, 1.9, 0, 0.5, 0), box(DARK, 0.7, 0.7, 3, 0.7, 0.4, 0)], loads.length);
  // 口から伸びて、帯へ部品を下ろす腕。口の奥で受け取り、振り出し、下ろした所で火花を散らして、空で戻る
  const arms = near.flatMap((b) => [-1, 1].map((q) => ({ x: b.x + q * (b.hx - 0.4), z: b.z + (q * b.x > 0 ? 0.56 : 0) * b.hz, q, t: rng() * 9 })));
  const ARM = y.pitch[0] / 2 - y.half[0] - 3;
  const ROOT = MOUTH + 1;
  const booms = many([box('#8f9c84', ARM, 1, 1.3, ARM / 2, 0, 0, 1, 1), box(DARK, 2.6, 2.4, 2.4, 0.6, 0, 0), box(DARK, 1.8, 1.8, 1.8, ARM, 0, 0)], arms.length);
  const hands = many([box(RIB, 0.7, 6, 0.7, 0, -1.4, 0), box(DARK, 2, 1, 2, 0, -4.8, 0), ...[-0.9, 0.9].map((x) => box('#b9c6a4', 0.3, 1.9, 1.4, x, -5.9, 0))], arms.length);
  const held = many([armor(PART, 2.9, 1.5, 1.9, 0, -6.9, 0), box(DARK, 0.7, 0.9, 3, 0.7, -6.9, 0)], arms.length);
  const glint = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), arms.length * 3);
  glint.frustumCulled = false;
  group.add(glint);

  const update = (t: number, p?: { x: number; y: number; z: number }) => {
    time.value = t;
    hung.forEach((h, n) => {
      const x = ((h.at + t * 5) % span) - span / 2;
      const [hx, hz] = [h.row % 2 ? -x : x, h.row * y.pitch[1]];
      const up = raised.r ? Math.max(0, Math.min(1, (raised.r + 14 - Math.hypot(hx - raised.x, hz - raised.z)) / 14)) : 0;
      put.position.set(hx, HIGH - 9 + up * 8.5, hz);
      put.rotation.set(0, 0, Math.sin(t * 1.3 + h.sway) * 0.05);
      put.updateMatrix();
      bodies.setMatrixAt(n, put.matrix);
    });
    loads.forEach((l, n) => {
      const len = l.b.hz * 2;
      const z = (((l.at + l.b.vz * t) % len) + len) % len - l.b.hz;
      put.position.set(l.b.x + l.x, 0.05, z);
      put.rotation.set(0, l.turn, 0);
      put.updateMatrix();
      parts.setMatrixAt(n, put.matrix);
    });
    arms.forEach((a, n) => {
      // 4秒で1回。機械の動きなので、なめらかにつながない
      const k = ((t + a.t) % 4) / 4;
      const turn = k < 0.3 ? k / 0.3 : k < 0.65 ? 1 : k < 0.9 ? 1 - (k - 0.65) / 0.25 : 0;
      const dip = k > 0.32 && k < 0.63 ? Math.min(1, (k - 0.32) / 0.08, (0.63 - k) / 0.08) : 0;
      const yaw = (1 - turn) * 1.45 + (a.q < 0 ? Math.PI : 0);
      const [x, z] = [a.x + Math.cos(yaw) * ARM, a.z - Math.sin(yaw) * ARM];
      // 自機が下に居る間は、上へよける
      const room = p && p.y < ROOT + 4 ? Math.max(0, Math.min(1, (Math.hypot(p.x - x, p.z - z) - 5) / 5)) : 1;
      const high = ROOT + (1 - room) * 8;
      put.position.set(a.x, ROOT, a.z);
      put.rotation.set(0, yaw, Math.atan2(high - ROOT, ARM), 'YXZ');
      put.updateMatrix();
      booms.setMatrixAt(n, put.matrix);
      put.rotation.set(0, yaw, 0);
      put.position.set(x, high - dip * room * 3.6, z);
      put.updateMatrix();
      hands.setMatrixAt(n, put.matrix);
      put.scale.setScalar(k < 0.52 ? 1 : 0);
      put.updateMatrix();
      held.setMatrixAt(n, put.matrix);
      for (let i = 0; i < 3; i++) {
        const b = k > 0.4 && k < 0.52 && room === 1 ? ((k - 0.4) / 0.12 * 3 + i / 3) % 1 : 1;
        const w = a.t + i * 2.1 + Math.floor(k * 25);
        put.position.set(x + Math.cos(w) * (1.6 + b * 2.4), 1 + b * 2.6 - b * b * 2.4, z + Math.sin(w) * (1.6 + b * 2.4));
        put.scale.set(0.42 * (1 - b), 0.7 * (1 - b), 0.42 * (1 - b));
        put.updateMatrix();
        glint.setMatrixAt(n * 3 + i, put.matrix);
      }
      put.scale.setScalar(1);
    });
    for (const m of [bodies, parts, booms, hands, held, glint]) m.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update };
}

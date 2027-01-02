import * as THREE from 'three';
import type { LiveParts, Rig, Shape } from '../frame';
import { held } from '../held';
import { along, cable, disc, flip, join, loft, move, pair, rod, shell, slab, type Tone, type V } from '../sculpt';
import { ease, piece, working } from './work';

/** 表裏のある板 */
const both = (g: THREE.BufferGeometry) => join([g, flip(g.clone().rotateY(Math.PI))]);
/** 右腕は外側が -x。左右対称でない形を、右へ写す */
const right = (...g: THREE.BufferGeometry[]) => g.map(flip);

// ---- 引き爪 ----

/** 爪の頭。根元の座から、指が3本。指は蝶番で開き、閉じる */
const CLAW = { seat: 0.62, root: 0.4, shut: 0.06, open: 0.66 };
/** 爪1本。角ばった腕の先に関節を置き、そこから鋼の鉤が内側（-y）へ折れる */
function talon(k: number) {
  const plate = (tone: Tone, pts: [number, number][], t: number) => both(slab(tone, pts.map(([x, y]): [number, number] => [x * k, y * k]), t, [0, 0], 0.035));
  return join([
    // 根元の軸、腕、腕の背の当て板
    disc('metal', 0.2, 0.52, 'z', 'dark'),
    loft('loot', [{ y: -0.1, w: 0.34, f: 0.17, e: 6 }, { y: 0.12, w: 0.42, f: 0.2, e: 6 }, { y: 0.8 * k, w: 0.36, f: 0.18, e: 6, x: 0.1 }, { y: 0.95 * k, w: 0.28, f: 0.14, e: 6, x: 0.12 }], 12),
    move(slab('lootMark', [[-0.11, 0.3], [0.11, 0.3], [0.08, -0.3], [-0.08, -0.3]], 0.07).rotateY(Math.PI / 2), 0.22, 0.46 * k, 0, 0, 0, -0.1),
    // 中ほどの関節と、鉤。刃の側だけ薄い鋼にする
    disc('metal', 0.17, 0.44, 'z', 'dark').translate(0.12, 0.98 * k, 0),
    plate('frame', [[-0.06, 0.86], [0.3, 0.9], [0.3, 1.22], [0.08, 1.66], [-0.04, 1.3]], 0.14),
    plate('metal', [[-0.05, 1.16], [0.3, 1.2], [0.1, 1.7], [-0.46, 2.08], [-0.2, 1.64]], 0.075),
  ]).rotateY(-Math.PI / 2).rotateX(Math.PI / 2);
}

function clawHead(p: LiveParts): { mesh: THREE.Mesh; work: (d: { dt: number; out: boolean }) => void } {
  const seat = piece(p, 'iron', [join([
    loft('frame', [{ y: -0.5, w: 0.34, f: 0.17, e: 3, c: 'dark' }, { y: -0.36, w: 0.5, f: 0.25, e: 4 }, { y: -0.02, w: 0.6, f: 0.3, e: 4 }, { y: 0.02, w: 0.84, f: 0.42, e: 3, c: 'loot' }, { y: 0.2, w: 0.92, f: 0.46, e: 3, c: 'loot' }, { y: 0.24, w: 0.74, f: 0.37, e: 3, c: 'dark' }, { y: 0.42, w: 0.58, f: 0.29, e: 3, c: 'metal' }, { y: 0.56, w: 0.26, f: 0.13, e: 2, c: 'dark' }], 16),
    ...[0, 1, 2].map((i) => move(loft('frame', [{ y: -0.16, w: 0.3, f: 0.2, e: 5 }, { y: 0.2, w: 0.24, f: 0.16, e: 5 }], 10), 0, 0.2, 0.44).rotateY((i / 3) * Math.PI * 2)),
  ]).rotateX(Math.PI / 2)]);
  const fingers = [0, 1, 2].map((i) => {
    // 上に2本、下に1本
    const turn = new THREE.Group();
    turn.rotation.z = (i / 3) * Math.PI * 2 + Math.PI;
    const o = piece(p, 'iron', [talon(i ? 1 : 0.92)]);
    o.position.set(0, CLAW.root, 0.2);
    turn.add(o);
    seat.add(turn);
    return o;
  });
  let open = CLAW.shut;
  const set = () => fingers.forEach((o) => (o.rotation.x = -open));
  set();
  seat.position.z = CLAW.seat;
  seat.name = 'claw-head';
  return { mesh: seat, work: () => set() };
}
/** 飛んでいる爪の指を開く。k は 0 で閉じ、1 で開く */
export const spread = (head: THREE.Object3D, k: number) => head.children.forEach((t) => (t.children[0].rotation.x = -(CLAW.shut + (CLAW.open - CLAW.shut) * k)));

function hookClaw(r: Rig, S: Shape) {
  const [L, F] = [S.limb, S.fore];
  r.drop('foreR');
  r.geo.handR = [];
  // 前腕は鎖を巻く機械。外に巻き胴、上に鎖の通る溝、ひじ側に巻き取りの駆動
  const y = -F * 0.46;
  r.add('forearmR', ...right(
    loft('dark', [{ y: -F, w: 0.4 * L, f: 0.22 * L }, { y: 0.06, w: 0.32 * L, f: 0.2 * L }]),
    shell('loot', [{ y: -F * 0.98, w: 0.66 * L, f: 0.4 * L, b: 0.34 * L, e: 4.5 }, { y: -F * 0.66, w: 0.74 * L, f: 0.44 * L, b: 0.38 * L, e: 4.5 }, { y: -F * 0.62, w: 0.68 * L, f: 0.4 * L, b: 0.35 * L, e: 4.5, c: 'dark' }, { y: -F * 0.58, w: 0.74 * L, f: 0.44 * L, b: 0.38 * L, e: 4.5 }, { y: -F * 0.08, w: 0.52 * L, f: 0.3 * L, b: 0.3 * L, e: 4 }], 18),
    // 巻き胴を受ける腕と、軸の蓋
    move(slab('loot', [[-0.2, 0.5], [0.16, 0.56], [0.26, 0.1], [0.2, -0.44], [-0.24, -0.44], [-0.3, 0.1]], 0.1), 0.84 * L, y, 0, 0, Math.PI / 2),
    disc('metal', 0.14, 0.24, 'x', 'dark').translate(0.98 * L, y, 0),
    rod('frame', [0.3 * L, y + 0.42, 0.12], [0.86 * L, y + 0.4, 0.06], 0.08), rod('frame', [0.3 * L, y - 0.38, 0.12], [0.86 * L, y - 0.36, 0.06], 0.08),
    move(slab('lootMark', [[-0.07, 0.4], [0.07, 0.44], [0.07, -0.34], [-0.07, -0.4]], 0.05), 0.9 * L + 0.05, y, -0.17, 0, Math.PI / 2),
    // 駆動の筒
    move(loft('metal', [{ y: -0.34, w: 0.26, f: 0.13, e: 2, c: 'dark' }, { y: -0.28, w: 0.32, f: 0.16, e: 2 }, { y: 0.22, w: 0.32, f: 0.16, e: 2 }, { y: 0.3, w: 0.2, f: 0.1, e: 2, c: 'dark' }], 12), 0.1, -F * 0.3, -0.36 * L),
  ));
  working(r, 'forearmR', (p) => {
    // 巻き胴。鎖の巻きを段にし、つばの穴で回っているのが分かる
    const drum = piece(p, 'iron', [
      ...[-0.2, 0.2].map((x) => disc('loot', 0.44, 0.07, 'x', 'lootMark').translate(x, 0, 0)),
      ...[-0.12, 0, 0.12].map((x) => disc('metal', 0.33 + 0.02 * (1 - Math.abs(x) * 8), 0.11, 'x', 'dark').translate(x, 0, 0)),
      ...[0, 1, 2, 3].map((i) => disc('dark', 0.085, 0.5, 'x').translate(0, 0.27, 0).applyMatrix4(new THREE.Matrix4().makeRotationX((i / 4) * Math.PI * 2 + 0.4))),
    ]);
    drum.position.set(-0.58 * L, y, 0);
    return { mesh: drum, work: (d) => void drum.rotateX(d.feed * d.dt * 0.9) };
  });
  // 手の代わりの、撃ち出す座。2本の案内棒の間から爪が出る
  r.add('gripR',
    join([
      shell('loot', [{ y: -0.7, w: 0.56, f: 0.34, b: 0.3, e: 5 }, { y: -0.3, w: 0.84, f: 0.42, b: 0.4, e: 5 }, { y: 0.02, w: 0.88, f: 0.44, b: 0.42, e: 5 }, { y: 0.06, w: 0.8, f: 0.39, b: 0.37, e: 5, c: 'dark' }, { y: 0.1, w: 0.88, f: 0.44, b: 0.42, e: 5 }, { y: 0.34, w: 0.74, f: 0.36, b: 0.36, e: 5 }], 18),
      ...pair(rod('metal', [0.47, -0.45, -0.1], [0.47, 0.62, -0.1], 0.07, 0.07, 0.11)),
      ...pair(move(disc('lootMark', 0.14, 0.1, 'x', 'metal'), 0.47, -0.1, 0)),
    ]).rotateX(Math.PI / 2),
    cable('metal', [-0.5, 0.06, -0.9], [-0.1, 0.34, 0.1], [-0.02, 0.3, 0], 0.07));
  working(r, 'gripR', clawHead);
  r.hold.R = 'mount';
  r.muzzles.R = [0, 0, 2.3];
  r.trail = 'claw';
}

// ---- すぼめ散弾 ----

/** 銃口の絞り。噴射口と同じく、幅の広い板を内と外の2重にすき間なく並べ、角度で口の広さを変える。板を細くすると花に見える */
const IRIS = { n: 10, ring: 0.37, y: 2.0, long: 0.9, open: 0.42, shut: -0.17 };
function chokeScatter(r: Rig, S: Shape) {
  held(r, S, 'R', join([
    // 機関部。上に厚く、下へ絞る
    shell('loot', [{ y: -0.95, w: 0.34, f: 0.2, b: 0.26, e: 5 }, { y: -0.55, w: 0.5, f: 0.26, b: 0.36, e: 5 }, { y: 0.1, w: 0.56, f: 0.28, b: 0.4, e: 5, k: 0.04 }, { y: 0.14, w: 0.5, f: 0.25, b: 0.36, e: 5, c: 'dark' }, { y: 0.18, w: 0.56, f: 0.28, b: 0.4, e: 5, k: 0.04 }, { y: 0.72, w: 0.46, f: 0.24, b: 0.3, e: 4 }], 18),
    // 太い銃身と、放熱の輪
    loft('frame', [{ y: 0.6, w: 0.5, f: 0.25, e: 2.4 }, { y: 1.0, w: 0.54, f: 0.27, e: 2.4 }, { y: 1.04, w: 0.44, f: 0.22, e: 2.4, c: 'dark' }, { y: 1.1, w: 0.54, f: 0.27, e: 2.4 }, { y: 1.3, w: 0.54, f: 0.27, e: 2.4 }, { y: 1.34, w: 0.44, f: 0.22, e: 2.4, c: 'dark' }, { y: 1.4, w: 0.56, f: 0.28, e: 2.4 }, { y: 1.62, w: 0.6, f: 0.3, e: 2.4 }], 16),
    // 弾倉の胴を、横に抱える
    move(disc('loot', 0.36, 0.6, 'x', 'lootMark'), 0, -0.18, 0.44), move(disc('metal', 0.15, 0.7, 'x', 'dark'), 0, -0.18, 0.44),
    // 絞りを動かす2本の押し棒
    ...pair(rod('metal', [0.31, 0.2, -0.16], [0.38, 1.66, -0.1], 0.045, 0.045, 0.085)),
    move(slab('lootMark', [[-0.06, 0.34], [0.06, 0.34], [0.06, -0.34], [-0.06, -0.34]], 0.04), 0, -0.15, -0.42, 0, Math.PI),
    move(slab('loot', [[-0.1, 0.3], [0.1, 0.36], [0.16, -0.3], [-0.12, -0.4]], 0.14), 0.02, -0.8, 0.1, Math.PI / 2 - 0.1),
  ]).rotateX(Math.PI / 2), 0.34, 0.25, 2.9);
  const up = 0.34;
  const ahead = 0.25;
  r.hold.R = 'gun';
  working(r, 'gripR', (p) => {
    // 回る輪。歯が板の尻を押し、絞りを閉じる
    const ring = piece(p, 'brass', [join([
      loft('lootMark', [{ y: -0.16, w: 0.78, f: 0.39, e: 2 }, { y: -0.12, w: 0.9, f: 0.45, e: 2 }, { y: 0.1, w: 0.9, f: 0.45, e: 2 }, { y: 0.14, w: 0.78, f: 0.39, e: 2 }], 18),
      ...Array.from({ length: IRIS.n }, (_, i) => move(loft('metal', [{ y: -0.14, w: 0.16, f: 0.08, e: 4 }, { y: 0.12, w: 0.16, f: 0.08, e: 4 }], 8), 0, 0, 0.47).rotateY((i / IRIS.n) * Math.PI * 2)),
    ]).rotateX(Math.PI / 2)]);
    const hub = new THREE.Group();
    const leaves = Array.from({ length: IRIS.n }, (_, i) => {
      const turn = new THREE.Group();
      turn.rotation.z = (i / IRIS.n) * Math.PI * 2;
      const l = IRIS.long;
      const outer = i % 2 === 0;
      // 外の板には補強の筋と、先を締める縁を付ける。内の板は、開いたときのすき間をふさぐ
      const o = piece(p, 'brass', [join(outer ? [
        slab('loot', [[-0.25, -0.06], [0.25, -0.06], [0.21, l], [-0.21, l]], 0.1, [0.25, 0], 0.03),
        move(slab('frame', [[-0.045, 0.06], [0.045, 0.06], [0.045, l * 0.7], [-0.045, l * 0.7]], 0.07), 0, 0, 0.09),
        move(slab('metal', [[-0.2, l * 0.8], [0.2, l * 0.8], [0.2, l * 0.96], [-0.2, l * 0.96]], 0.05, [0.25, 0], 0.02), 0, 0, 0.09),
        disc('metal', 0.075, 0.4, 'x', 'dark').translate(0, -0.02, 0.06),
      ] : [slab('frame', [[-0.24, -0.06], [0.24, -0.06], [0.23, l * 0.96], [-0.23, l * 0.96]], 0.05, [0.2, 0], 0.02)]).rotateX(Math.PI / 2).rotateZ(Math.PI)]);
      o.position.set(0, IRIS.ring - (outer ? 0 : 0.07), 0);
      turn.add(o);
      hub.add(turn);
      return o;
    });
    // 閉じきると奥で灯る
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 6, 20), new THREE.MeshBasicMaterial({ color: '#ffb640' }));
    eye.position.z = 0.02;
    ring.add(hub, eye);
    hub.position.z = 0.16;
    ring.position.set(0, up, ahead + IRIS.y - 0.22);
    let k = 0;
    const set = () => {
      ring.rotation.z = k * 1.1;
      hub.rotation.z = -k * 0.55;
      for (const o of leaves) o.rotation.x = -(IRIS.open + (IRIS.shut - IRIS.open) * k);
      eye.visible = k > 0.985;
    };
    set();
    return { mesh: ring, work: (d) => { k = ease(k, d.tight, 26, d.dt); set(); } };
  });
}

// ---- 束ね筒 ----

/** 発射口1つ。筒の厚い縁と、暗い穴と、奥の弾の頭。向きは +y */
const port = (x: number, z: number, top: number, long: number, R = 0.19) => [
  loft('frame', [{ y: top - long, w: R * 2.1, f: R * 1.05, e: 4 }, { y: top - 0.08, w: R * 2.1, f: R * 1.05, e: 4 }, { y: top - 0.05, w: R * 2.3, f: R * 1.15, e: 4, c: 'metal' }, { y: top, w: R * 2.3, f: R * 1.15, e: 4 }], 12).translate(x, 0, z),
  loft('dark', [{ y: top - 0.04, w: R * 1.7, f: R * 0.85, e: 2 }, { y: top + 0.012, w: R * 1.66, f: R * 0.83, e: 2 }], 12).translate(x, 0, z),
  loft('metal', [{ y: top, w: R * 0.9, f: R * 0.45, e: 2 }, { y: top + 0.07, w: 0.05, f: 0.025, e: 2 }], 8).translate(x, 0, z),
];
function packArm(r: Rig, S: Shape) {
  const [L, F] = [S.limb, S.fore];
  r.drop('foreR');
  r.geo.handR = [];
  r.add('forearmR', ...right(
    loft('dark', [{ y: -F, w: 0.42, f: 0.23 }, { y: 0.1, w: 0.34, f: 0.22 }]),
    shell('loot', [{ y: -F * 0.96, w: 0.62 * L, f: 0.36 * L, b: 0.36 * L, e: 6 }, { y: -F * 0.5, w: 0.58 * L, f: 0.34 * L, b: 0.36 * L, e: 6 }, { y: -F * 0.14, w: 0.46 * L, f: 0.28 * L, e: 6 }], 16),
    disc('metal', 0.22, 0.58), cable('dark', [0.24, 0, -0.2], [0.3, -F * 0.8, -0.4], [0.12, 0, -0.18], 0.05)));
  r.muzzles.R = [-0.15, 0.3, 1.1];
}
/** 起き上がる台。根元の軸から k だけ起き、撃つたびに少し沈む */
const rising = (r: Rig, at: V, high: number, parts: () => THREE.BufferGeometry[], rest = 0) => working(r, 'gripR', (p) => {
  const deck = piece(p, 'hull', [join(parts())]);
  deck.position.set(...at);
  let k = 0;
  let t = 0;
  const set = () => {
    deck.rotation.x = -rest - k * high;
    deck.position.z = at[2] - (k > 0.5 ? Math.max(0, Math.sin(t * 52)) * 0.05 : 0);
  };
  set();
  return { mesh: deck, work: (d) => { t += d.dt; k = ease(k, d.open ? 1 : 0, d.open ? 20 : 6, d.dt); set(); } };
});
const lay = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);

/**
 * 腕の外に立てた、縦長の発射器。前に2列5段の口、後ろに同じ並びの噴き口が抜ける。
 * 坂に並べる形と、3段に重ねる形も作って見比べた。腰の前を横切らず、後ろからも口の並びが見えるのは、この形だけだった（docs/memo/arms.md）
 */
function tubePack(r: Rig, S: Shape) {
  packArm(r, S);
  const rows = [0.78, 0.4, 0.02, -0.36, -0.74];
  // 横から見た側板。上の前と下の後ろを斜めに落とす
  const cheek: [number, number][] = [[-0.5, 0.62], [-0.28, 1.08], [0.62, 1.08], [0.9, 0.78], [0.9, -0.92], [0.66, -1.06], [-0.12, -1.06], [-0.5, -0.6]];
  rising(r, [-0.5, 0.06, -0.45], 0.26, () => [
    // 芯
    lay(loft('frame', [{ y: -0.42, w: 0.5, f: 0.86, b: 0.86, e: 9 }, { y: 0.84, w: 0.56, f: 0.96, b: 0.98, e: 9 }], 14)),
    // 両側の厚い側板。外の1枚は、さらに当て板を重ねて段を付ける
    ...[-1, 1].map((q) => move(slab('loot', cheek.map(([z, y]): [number, number] => [-z * q, y]), 0.12, [0, 0], 0.05), q * 0.27, 0, 0, 0, q * Math.PI / 2)),
    move(slab('loot', [[-0.3, 0.56], [0.5, 0.72], [0.66, 0.5], [0.66, -0.5], [0.4, -0.8], [-0.3, -0.62]], 0.1, [0, 0], 0.05), -0.38, 0, 0, 0, -Math.PI / 2),
    // 白は、当て板の上の細長い1枚だけ
    move(slab('lootMark', [[-0.16, 0.46], [0.0, 0.52], [0.0, -0.4], [-0.16, -0.5]], 0.05), -0.47, 0, 0, 0, -Math.PI / 2),
    ...[0.34, -0.34].map((y) => disc('metal', 0.09, 0.14, 'x', 'dark').translate(-0.47, y, 0.42)),
    // 前の口と、後ろの噴き口
    ...rows.flatMap((y) => [-0.14, 0.14].flatMap((x) => port(x, 0, 0.98, 0.3, 0.128).map((g) => lay(g).translate(0, y, 0)))),
    ...rows.slice(0, 5).flatMap((y) => [-0.14, 0.14].map((x) => lay(loft('metal', [{ y: -0.66, w: 0.25, f: 0.125, e: 2, c: 'dark' }, { y: -0.645, w: 0.27, f: 0.135, e: 2 }, { y: -0.52, w: 0.24, f: 0.12, e: 2 }, { y: -0.3, w: 0.2, f: 0.1, e: 2, c: 'dark' }], 12)).translate(x, y * 0.94, 0))),
    // 起こす軸と、前を押し上げる筒
    disc('metal', 0.19, 0.9, 'x', 'dark').translate(0.2, 0, 0.12), rod('metal', [0.4, -0.2, 0.2], [0.34, 0.5, 0.62], 0.06, 0.06, 0.1),
  ]);
}

// ---- 繋ぎ糸 ----

/** 腕の外の糸巻き。中心の位置 */
const SPOOL = { x: 0.58, k: 0.5 };
function tieThread(r: Rig, S: Shape) {
  const [L, F] = [S.limb, S.fore];
  const y = -F * SPOOL.k;
  r.add('forearmL',
    shell('loot', [{ y: -F * 0.94, w: 0.66 * L, f: 0.34 * L, b: 0.36 * L, e: 4 }, { y: -F * 0.8, w: 0.7 * L, f: 0.36 * L, b: 0.38 * L, e: 4 }], 16), shell('loot', [{ y: -F * 0.26, w: 0.6 * L, f: 0.32 * L, b: 0.34 * L, e: 4 }, { y: -F * 0.12, w: 0.56 * L, f: 0.3 * L, b: 0.32 * L, e: 4 }], 16),
    // 糸巻きを、上下から挟む受け
    ...[-1, 1].map((q) => move(slab('loot', [[-0.26, 0.12], [0.3, 0.12], [0.46, 0], [0.3, -0.12], [-0.26, -0.12]], 0.16), SPOOL.x * L, y + q * 0.52, -0.02, Math.PI / 2, 0, 0).translate(0, q * 0.08, 0)),
    ...[-1, 1].map((q) => disc('metal', 0.16, 0.14, 'y', 'dark').translate(SPOOL.x * L, y + q * 0.64, 0)),
    rod('frame', [0.2 * L, y + 0.5, 0], [SPOOL.x * L, y + 0.5, 0], 0.09), rod('frame', [0.2 * L, y - 0.5, 0], [SPOOL.x * L, y - 0.5, 0], 0.09));
  working(r, 'forearmL', (p) => {
    const spool = piece(p, 'jig', [
      // つばは暗い鋼。黄色は外の縁の細い線だけにする
      ...[-1, 1].flatMap((q) => [
        loft('dark', [{ y: -0.07, w: 0.58, f: 0.29, e: 3 }, { y: -0.03, w: 0.72, f: 0.36, e: 3 }, { y: 0.05, w: 0.72, f: 0.36, e: 3 }, { y: 0.07, w: 0.6, f: 0.3, e: 3 }], 12).translate(0, q * 0.37, 0),
        loft('lootMark', [{ y: -0.018, w: 0.735, f: 0.3675, e: 3 }, { y: 0.018, w: 0.735, f: 0.3675, e: 3 }], 12).translate(0, q * 0.37, 0),
      ]),
      loft('dark', [{ y: -0.34, w: 0.34, f: 0.17, e: 2 }, { y: 0.34, w: 0.34, f: 0.17, e: 2 }], 12),
      // 糸の外を囲む6本の柱。光は、この奥の溝から漏れる
      ...Array.from({ length: 6 }, (_, i) => loft('frame', [{ y: -0.34, w: 0.12, f: 0.07, e: 5 }, { y: 0.34, w: 0.12, f: 0.07, e: 5 }], 8).translate(0, 0, 0.27).rotateY((i / 6) * Math.PI * 2)),
      ...[-0.16, 0.0, 0.16].map((h) => loft('frame', [{ y: -0.03, w: 0.5, f: 0.25, e: 2 }, { y: 0.03, w: 0.5, f: 0.25, e: 2 }], 12).translate(0, h, 0)),
    ]);
    // 巻いた糸。柱と輪の奥の溝だけで光らせる
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.56, 12), new THREE.MeshBasicMaterial({ color: p.scheme.glow }));
    spool.add(coil);
    spool.position.set(SPOOL.x * L, y, 0);
    let v = 0.4;
    return { mesh: spool, work: (d) => { v = ease(v, d.tied ? 5 : 0, 3, d.dt); spool.rotateY(v * d.dt); } };
  });
  // 先は、糸を張る二股。根元の輪から開いて、先で内へ寄る
  const prong = (q: number): V[] => [[0.2 * q, 0.35, 0], [0.5 * q, 0.85, 0], [0.46 * q, 1.5, 0], [0.2 * q, 2.0, 0]];
  r.geo.handL = [loft('frame', [{ y: -0.14 * L, w: 0.3 * L, f: 0.15 * L }, { y: 0.04, w: 0.26 * L, f: 0.14 * L }])];
  r.add('gripL', join([
    loft('frame', [{ y: -0.34, w: 0.34, f: 0.17, e: 3, c: 'dark' }, { y: -0.28, w: 0.5, f: 0.25, e: 3 }, { y: 0.1, w: 0.54, f: 0.27, e: 3 }], 14),
    shell('loot', [{ y: -0.06, w: 0.62, f: 0.3, e: 4 }, { y: 0.24, w: 0.76, f: 0.36, e: 4 }, { y: 0.48, w: 0.66, f: 0.3, e: 4 }], 16),
    loft('lootMark', [{ y: 0.19, w: 0.775, f: 0.367, e: 4 }, { y: 0.24, w: 0.785, f: 0.372, e: 4 }], 16),
    ...[-1, 1].flatMap((q) => {
      const p = prong(q);
      return [
        ...p.slice(1).map((b, i) => along(loft(i === 2 ? 'metal' : 'loot', [{ y: -0.36 + (i === 2 ? 0.06 : 0), w: 0.24 - i * 0.05, f: 0.17 - i * 0.03, e: 4 }, { y: 0.36, w: 0.2 - i * 0.06, f: 0.15 - i * 0.04, e: 4 }], 10), p[i], b)),
        // 糸の通る輪
        move(disc('metal', 0.13, 0.32, 'z', 'dark'), p[1][0], p[1][1], 0), move(disc('lootMark', 0.1, 0.26, 'z', 'metal'), p[2][0], p[2][1], 0),
      ];
    }),
  ]).rotateX(Math.PI / 2));
  // 張ってある糸。二股の間を斜めに渡る
  const at = (v: V): V => [v[0], -v[2], v[1]];
  for (const [a, b] of [[[0.5, 0.85, 0], [-0.46, 1.5, 0]], [[-0.5, 0.85, 0], [0.46, 1.5, 0]], [[0.2, 2, 0], [-0.2, 2, 0]]] as [V, V][]) r.streak('gripL', at(a), at(b), 0.05);
  r.hold.L = 'cannon';
  r.muzzles.L = [0, 0, 2.1];
}

export const ARMS = { armR: { hookClaw, chokeScatter, tubePack }, armL: { tieThread } };

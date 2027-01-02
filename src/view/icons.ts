import * as THREE from 'three';
import schemes from '../data/schemes.json';
import { itemDef, type ChipId, type ItemId } from '../core/inventory';
import type { Cell } from '../core/storage';
import { enemyDef, foeKey, type EnemyType, type Power } from '../core/enemy';
import { buildMech } from './mechModel';
import type { MatId } from '../core/materials';
import type { SupplyId } from '../core/supplies';
import { dispose } from './debris';
import { buildFrame, link, Rig } from './frame';
import { FOE_MATS } from './foes';
import type { Human } from '../core/human';
import { buildBust, HumanView } from './human';
import { wear } from './gear';
import { dress } from './encrust';
import { makeRng } from '../core/math';
import { LOOT } from './machine';
import { armor, axle, box, solid, toon, tube } from './shapes';

/** 絵の一辺（画素） */
const SIZE = 144;
const FLESH = { head: 'visor', build: 'middle', arms: 'plain', legs: 'reverse' } as const;

/** 装備だけを、体に付いているときの形のまま取り出す */
function gearModel(id: ItemId, glow: string): THREE.Object3D {
  const d = itemDef(id);
  const r = new Rig();
  const S = buildFrame(r, { ...FLESH });
  // 標準の頭と脚は、付ける物が無いので素体の部位を見せる
  const bare = !d.gear;
  for (const [j, list] of Object.entries(r.geo)) {
    const keep = bare && (d.slot === 'head' ? j === 'head' : /^(shin|foot|toe)L$/.test(j));
    if (!keep) list.length = 0;
  }
  if (!bare || d.slot !== 'head') r.lights.length = 0;
  if (d.gear) wear(r, S, d.slot, d.gear);
  // すねの装備は左右で同じなので、片方を大きく見せる
  if (d.slot === 'legs') for (const [j, list] of Object.entries(r.geo)) if (j.endsWith('R')) list.length = 0;
  return link(r, S, 'reverse', { ...schemes.bone, ...LOOT, glow }).root;
}

/** 縦に立てた筒。tube は前後に寝ているので、起こして使う */
const pole = (color: string, r: number, len: number, x = 0, y = 0, z = 0, r2 = r, sides = 8) =>
  tube(color, r, len, 0, 0, 0, r2, sides).rotateX(-Math.PI / 2).translate(x, y, z);

/** 土地の等級ごとの色。錆、鍛えた鋼、深い色 */
const GRADE = [['#8c6a50', '#5b4a40', '#c98b52'], ['#8f9aa0', '#4c5559', '#d9d2ba'], ['#3f5f8c', '#262c3a', '#ff5a4a']];
const MATS: Record<string, (c: string[]) => THREE.BufferGeometry[]> = {
  howitzer: ([a, b, c]) => [axle(a, 0.62, 1.7, 0, 0, 0), axle(b, 0.4, 1.74, 0, 0, 0), axle(c, 0.7, 0.24, 0, 0, 0.45), box(b, 0.5, 0.5, 0.5, 0.5, 0.45, -0.8, 0.4)],
  watcher: ([a, b, c]) => [axle(b, 0.85, 0.5), axle(a, 0.95, 0.2, 0, 0, -0.1), axle(c, 0.62, 0.56), axle('#fff3d8', 0.16, 0.6, -0.24, 0.26, 0)],
  crawler: ([a, b, c]) => [armor(a, 1.7, 0.3, 1.5, 0, 0, 0, 0.8), armor(b, 1, 0.34, 1.1, 0.35, 0.22, -0.2, 0.7), box(c, 0.2, 0.36, 0.2, -0.5, 0.1, 0.3)],
  colossus: ([a, b, c]) => [pole(a, 0.75, 1.5, 0, 0, 0, 0.6, 6), pole(b, 0.9, 0.3, 0, -0.75, 0, 0.9, 6), pole(b, 0.8, 0.3, 0, 0.75, 0, 0.65, 6), pole(c, 0.82, 0.32, 0, 0, 0, 0.78, 6)],
  jammer: ([a, b, c]) => [...[-0.5, -0.25, 0, 0.25, 0.5].map((y, i) => pole(i % 2 ? c : a, 0.8 - Math.abs(y) * 0.2, 0.2, 0, y, 0, 0.8 - Math.abs(y) * 0.2, 14)), pole(b, 0.3, 1.7, 0, 0, 0, 0.3, 10)],
};
const matModel = (id: MatId) => {
  const [type, grade] = id.split('.');
  return solid((FOE_MATS[type] ?? MATS[type] ?? MATS.crawler)(GRADE[Number(grade)] ?? GRADE[0]), toon());
};
const SUPPLY: Record<SupplyId, () => THREE.BufferGeometry[]> = {
  patch: () => [pole('#d8d2bd', 0.6, 1.3, 0, 0, 0, 0.6, 14), pole('#d9622b', 0.62, 0.5, 0, 0, 0, 0.62, 14), pole('#3a4140', 0.3, 0.4, 0, 0.8, 0, 0.2, 10)],
  // 光る芯を、細い支柱と厚いふたで挟んだ筒
  cell: () => [
    pole('#7ff2d8', 0.4, 1.3, 0, 0, 0, 0.4, 12), ...[-0.2, 0.2].map((y) => pole('#e6fff8', 0.44, 0.1, 0, y, 0, 0.44, 12)),
    ...[0, 1, 2, 3].map((i) => pole('#b99a55', 0.09, 1.3, Math.sin(i * 1.57 + 0.6) * 0.54, 0, Math.cos(i * 1.57 + 0.6) * 0.54)),
    ...[-1, 1].flatMap((k) => [pole('#2f3a3b', 0.7, 0.3, 0, k * 0.75, 0, 0.7, 8), pole('#b99a55', 0.4, 0.16, 0, k * 0.96, 0, 0.4, 8)]),
  ],
  // 四隅に羽根を回す輪、真ん中に目の付いた胴
  drone: () => [
    box('#3a4140', 0.9, 0.42, 0.9), pole('#7ff2d8', 0.24, 0.2, 0, -0.26, 0.2, 0.24, 10), box('#d8d2bd', 0.5, 0.16, 0.6, 0, 0.26, 0),
    ...[-0.72, 0.72].map((z) => box('#57615f', 1.5, 0.12, 0.2, 0, 0.1, z)), box('#57615f', 0.2, 0.12, 1.5, 0, 0.08, 0),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([x, z]) => [pole('#8d9794', 0.48, 0.1, x * 0.72, 0.18, z * 0.72, 0.48, 14), pole('#d9622b', 0.16, 0.3, x * 0.72, 0.14, z * 0.72, 0.16, 8)]),
  ],
};
/** チップは種類ごとに、中央の色と切り欠きの数だけを変える */
const chipModel = (id: ChipId) => {
  const h = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
  const c = `#${new THREE.Color().setHSL(h / 360, 0.62, 0.58).getHexString()}`;
  const pins = [-0.5, -0.17, 0.17, 0.5].flatMap((v) => [box('#d8c27a', 0.14, 0.1, 1.9, v, -0.05, 0), box('#d8c27a', 1.9, 0.1, 0.14, 0, -0.05, v)]);
  return solid([box('#15323a', 1.5, 0.24, 1.5), box(c, 0.85, 0.3, 0.85, 0, 0.04, 0), ...pins], toon());
};

/** 持ち物の絵。形はゲームの中と同じ物を使い、初めて見せるときに1回だけ描く */
export class Icons {
  private readonly made = new Map<string, string>();
  private readonly target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.camera.layers.enableAll();
    const sun = new THREE.DirectionalLight('#fff0d6', 2.9);
    sun.position.set(-3, 6, 7);
    sun.layers.enableAll();
    this.scene.add(sun, new THREE.HemisphereLight('#e6ece8', '#6b655a', 2.1));
  }

  of(c: Cell): string {
    return c.kind === 'part' ? this.item(c.part.item) : this.get(`${c.kind}:${c.id}`, () => (c.kind === 'mat' ? matModel(c.id) : c.kind === 'chip' ? chipModel(c.id) : solid(SUPPLY[c.id](), toon())), c.kind === 'chip' ? 0.95 : 0.5);
  }
  /** 乗り手の光の色。杖のように光る装備の絵を、付けたときと同じ色にする */
  glow: string = schemes.bone.glow;
  item(id: ItemId): string {
    const { slot, staff } = itemDef(id);
    // 長い武器は斜めに、背中の物は裏から見せる
    const arm = slot === 'armR' || slot === 'armL';
    return this.get(`item:${id}${staff ? this.glow : ''}`, () => gearModel(id, this.glow), 0.32, arm ? 1.05 : slot === 'back' || slot === 'focus' ? 2.6 : 0.6, arm);
  }

  /** 敵の姿。地図の手帳で使う */
  foe(e: { type: EnemyType; power?: Power }): string {
    const { hang, parts, look } = enemyDef(e);
    // 吊られている敵は、長い索を枠から切って本体を見せる
    const roof = hang ? parts.core.offset[1] * 1.55 : Infinity;
    const make = () => {
      const m = buildMech(look);
      dress(m, e, makeRng(3));
      return m.root;
    };
    return this.get(`foe:${foeKey(e)}`, make, 0.18, 0.55, false, -Infinity, roof);
  }

  face(h: Human, behind = false): string {
    return this.get(`face${behind ? 'Back' : ''}:${Object.values(h).join()}`, () => buildBust(h), 0.05, behind ? 2.45 : 0.42, false, behind ? -0.3 : -0.05);
  }
  person(h: Human): string {
    return this.get(`person:${Object.values(h).join()}`, () => new HumanView(h).root, 0.06, 0.4);
  }

  private get(key: string, make: () => THREE.Object3D, high: number, turn = 0.6, tilt = false, floor = -Infinity, roof = Infinity): string {
    let url = this.made.get(key);
    if (!url) this.made.set(key, (url = this.draw(make(), high, turn, tilt, floor, roof)));
    return url;
  }

  private draw(o: THREE.Object3D, high: number, turn: number, tilt: boolean, floor: number, roof: number): string {
    const { renderer, scene, camera, target } = this;
    const hold = new THREE.Group().add(o);
    scene.add(hold);
    camera.position.set(Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high)).multiplyScalar(40);
    camera.up.set(tilt ? 0.55 : 0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    hold.updateMatrixWorld(true);
    // 見えている形の端を測り、枠いっぱいに収める。floor より下と roof より上は、はみ出してよい
    const b = new THREE.Box3();
    const v = new THREE.Vector3();
    hold.traverse((m) => {
      // 床の印や光線のように、いまは見えていない形は測らない
      const p = m.visible ? (m as THREE.Mesh).geometry?.getAttribute('position') : undefined;
      if (p) for (let i = 0; i < p.count; i += 2) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        if (v.y >= floor && v.y <= roof) b.expandByPoint(v.applyMatrix4(camera.matrixWorldInverse));
      }
    });
    const c = b.getCenter(new THREE.Vector3());
    const half = (Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2) * 1.12 || 1;
    Object.assign(camera, { left: c.x - half, right: c.x + half, top: c.y + half, bottom: c.y - half });
    camera.updateProjectionMatrix();

    const was = renderer.getRenderTarget();
    const color = renderer.getClearColor(new THREE.Color());
    const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    const px = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px);
    renderer.setRenderTarget(was);
    renderer.setClearColor(color, alpha);
    scene.remove(hold);
    dispose(hold);

    const el = document.createElement('canvas');
    el.width = el.height = SIZE;
    const ctx = el.getContext('2d')!;
    const img = ctx.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = ((SIZE - 1 - y) * SIZE + x) * 4;
      const j = (y * SIZE + x) * 4;
      const a = px[i + 3];
      // 描いた色は光の量のままなので、画面の明るさに直す
      for (let k = 0; k < 3; k++) img.data[j + k] = a ? 255 * Math.min(1, (px[i + k] / a)) ** (1 / 2.2) : 0;
      img.data[j + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
    return el.toDataURL();
  }
}

import type { Enemy, KinId, Power } from './enemy';
import type { Plate } from './plates';
import maps from '../data/maps';
import crate from '../data/crate.json';
import ruins from '../data/ruins.json';
import shops from '../data/shops.json';
import type { GameEvent } from './events';
import playerCfg from '../data/player.json';
import { belts, sheds, type Belt, type Yard } from './belts';
import { plates, pools, prow, salts, type Lattice, type Pools } from './lattice';
import { clamp, makeRng, type Vec3 } from './math';
import { keepOnTerrace, terraceAt, type Terrace } from './terrace';

/** 軸に沿った直方体の障害物。上に乗れる */
export interface Block {
  x: number;
  z: number;
  hx: number;
  hz: number;
  h: number;
  /** 見た目と結びつける番号と、残りの耐久。耐久の無い建物は壊れない */
  id?: number;
  hp?: number;
  /** 演出用。元の耐久と、傷んだ見た目にしたか */
  most?: number;
  /** 街の建物の種類。見た目を選ぶ */
  kind?: string;
  scarred?: boolean;
  /** 宙に浮いた物の、下の面の高さ。下はくぐれる */
  base?: number;
  /** 床から起こした板（core/plates.ts） */
  plate?: Plate;
}

export type MapId = keyof typeof maps;
export type ShopId = keyof typeof shops;
export const SHOP_IDS = Object.keys(shops) as ShopId[];
export const shopDef = (id: ShopId) => shops[id];

/** at は移動先での立ち位置 [x, z, 向き] */
export interface Portal {
  x: number;
  z: number;
  to: MapId;
  at: number[];
}

export interface Site {
  x: number;
  z: number;
  cost: number;
}

/** ダンジョンの形ごとに違う所。同じ土地の共通の中身に足す。主は共通の側に書く */
export type Pattern = Partial<Pick<MapDef, 'buildings' | 'groups' | 'belts'>>;

export interface MapDef {
  name: string;
  /** 街。敵がいない、撃てない、修理と付け替えができる */
  safe?: boolean;
  seed: number;
  radius: number;
  clusters: number;
  blocksPerCluster: number[];
  blockHalfSize: number[];
  blockHeight: number[];
  /** この土地に居る敵の姿（data/kin.json）。書くと、どこにでも居る型も、この土地の見た目になる */
  kin?: KinId;
  /** この場所の敵の強さと、部品の個体差への上乗せ */
  power: { grade: number; hp: number; damage: number; roll: number; /** 倒したときの経験の倍率。書かなければ hp と同じ */ exp?: number };
  /** reach は霧の始まりと終わり。stars を書くと、空気の無い黒い空になる */
  look: { haze: string; sky: string; ground: string; reach?: number[]; stars?: boolean; /** 太陽のまわりの色 */ glow?: string };
  /** とても強い土地。最初から行けるが、街の門で確かめてから入る（W33） */
  deadly?: boolean;
  /** 景色を試しているだけの土地。地図に載せず、どこからもつながない */
  trial?: boolean;
  /** 作り替えの終わった土地の、板の並べ方 */
  lattice?: Lattice;
  /** 人ではなく、熱に反応する土地（core/heat.ts） */
  heat?: boolean;
  /** 海の水を積み上げた土地の、塊の並べ方 */
  pools?: Pools;
  /** 動く床が走る工場の街の、棟の並べ方 */
  yard?: Yard;
  /** brood は、その敵（母機）が送り出す仲間。同じ群れになる */
  /** once は、倒したら、同じダンジョンにいる間は出直さない主 */
  /** leader は群れの1体めをリーダーに、elite は続く何体かを精鋭にする */
  groups: { type: string; x: number; z: number; count: number; leader?: boolean; elite?: number; once?: boolean; /** 熱に反応する土地（heat）で、初めから持ち場に居る。書かないと、熱に呼ばれたときだけ組み上がる */ stay?: boolean; /** 組みかけの、初めに付いている数と、部品を外されていくか（core/foes/halfling.ts） */ make?: Power['make']; brood?: { type: string; count: number } }[];
  /** 全体の地図での位置。左上からの%。ダンジョンの奥の部屋には書かず、入口の印にまとめる */
  chart?: number[];
  /** 全体の地図に出す、ダンジョンぜんたいの名前。書かなければ入口の部屋の名前 */
  area?: string;
  /** BGMの場面。data/music.json の scenes から選ぶ。書かなければ鳴らさない */
  music?: string;
  portals: Portal[];
  /** 同じ名前のマップどうしで1つのダンジョン。主を倒したことを、出るまで覚えている */
  dungeon?: string;
  /** ダンジョンの形。外から入るたびに、どれか1つになる。同じダンジョンの土地は、主の部屋を除いて同じ名前の形を持つ */
  patterns?: Record<string, Pattern>;
  /** 水の塊の中の部屋。壁も天井も水になる */
  hollow?: boolean;
  /** 屋内の天井の高さ */
  ceiling?: number;
  /** 帰還ポイントを建てられる場所 */
  site?: Site;
  /** 街へ運ばれたときの立ち位置 */
  arrive?: number[];
  /** ほかの乗り手の機体が待つ場所。reach まで近づくと交代でき、size は機体の太さ */
  /** 街の施設。壁の寸法は半分の幅。扉は街の中心の通り（x = 0）の側にあり、reach まで近づくと入れる */
  shops?: Record<ShopId, Omit<Block, 'id'>>;
  reach?: number;
  /** 町を覆う幕。縁の高さと、そこから天井までの高さ */
  roof?: { base: number; rise: number };
  /** 街の外側の段 */
  terrace?: Terrace;
  /** 施設のほかに、決まった場所に置く建物 */
  buildings?: Block[];
  /** 決まった場所に敷く、動く床の帯。yard の土地では、通りの帯に足す */
  belts?: Belt[];
  berth?: { at: number[][]; reach: number; size: number };
  /** 街の、建てた帰還ポイントへ飛ぶ場所 */
  hub?: { x: number; z: number };
}

/** 形を足し終えた土地。毎コマ何度も引くので、1回作った物を使い回す */
const formed = new WeakMap<Pattern, MapDef>();
/** 土地の中身。pattern を渡すと、その形の物を足した土地になる。渡さなければ、どの形にも共通の所だけ */
export function mapDef(id: MapId, pattern?: string): MapDef {
  const def = (maps as unknown as Record<MapId, MapDef>)[id];
  const own = pattern ? def.patterns?.[pattern] : undefined;
  if (!own) return def;
  let full = formed.get(own);
  if (!full) {
    // 共通の群れを先に並べ、群れの番号が形で変わらないようにする
    const join = <T>(a: T[] = [], b: T[] = []) => [...a, ...b];
    full = { ...def, groups: join(def.groups, own.groups), buildings: join(def.buildings, own.buildings), belts: join(def.belts, own.belts) };
    formed.set(own, full);
  }
  return full;
}
/** その土地が取りうる中身のすべて。形が無ければ1つ */
export const formsOf = (id: MapId): MapDef[] => {
  const names = Object.keys(mapDef(id).patterns ?? {});
  return names.length ? names.map((k) => mapDef(id, k)) : [mapDef(id)];
};
/** その土地が入っているダンジョンの、形の名前。形を持たない主の部屋でも、ダンジョン全体の物を返す */
export function patternsOf(id: MapId): string[] {
  const { dungeon } = mapDef(id);
  return dungeon ? [...new Set((Object.keys(maps) as MapId[]).filter((k) => mapDef(k).dungeon === dungeon).flatMap((k) => Object.keys(mapDef(k).patterns ?? {})))] : [];
}
/** 同じダンジョンの中か。ダンジョンでない土地は、いつも外 */
export const sameDungeon = (a: MapId, b: MapId) => !!mapDef(a).dungeon && mapDef(a).dungeon === mapDef(b).dungeon;
/** ダンジョンの主がいる部屋か */
export const isLair = (id: MapId) => mapDef(id).groups.some((g) => g.once);
export const PORTAL_RADIUS = 6;
/** ダンジョンの主と戦う間、移動ポイントに立ち止まらないと出られない秒数 */
export const PORTAL_HOLD = 1.2;
export const SITE_RADIUS = 11;

export interface World {
  radius: number;
  blocks: Block[];
  safe?: boolean;
  portals?: Portal[];
  terrace?: Terrace;
  site?: Site;
  ceiling?: number;
  /** 上に立つ物を運ぶ、動く床 */
  belts?: Belt[];
  /** 床に自分の帯を敷く敵（core/foes/reeler.ts） */
  reels?: Enemy[];
  /** 床から起こした板。立っている間は blocks にも入る */
  plates?: Plate[];
}

export function createWorld(id: MapId, pattern?: string): World {
  const cfg = mapDef(id, pattern);
  // 街は建物を詰めて、通りと広場だけ空ける
  const clear = [
    { x: 0, z: 0, r: cfg.safe ? 19 : 26 },
    ...cfg.groups.map((g) => ({ x: g.x, z: g.z, r: 16 })),
    ...cfg.portals.map((p) => ({ x: p.x, z: p.z, r: cfg.safe ? 13 : 30 })),
    ...(cfg.site ? [{ x: cfg.site.x, z: cfg.site.z, r: 24 }] : []),
  ];
  const rng = makeRng(cfg.seed);
  const range = ([a, b]: number[]) => a + rng() * (b - a);
  const blocks: Block[] = [];
  const inner = cfg.safe ? 22 : 40;
  for (let i = 0; i < cfg.clusters; i++) {
    const angle = rng() * Math.PI * 2;
    const r = inner + Math.sqrt(rng()) * (cfg.radius - inner - 14);
    const cx = Math.sin(angle) * r;
    const cz = Math.cos(angle) * r;
    const n = Math.round(range(cfg.blocksPerCluster));
    for (let k = 0; k < n; k++) {
      const b: Block = {
        x: cx + (rng() - 0.5) * 34,
        z: cz + (rng() - 0.5) * 34,
        hx: range(cfg.blockHalfSize),
        hz: range(cfg.blockHalfSize),
        h: cfg.blockHeight[0] + rng() ** 2 * (cfg.blockHeight[1] - cfg.blockHeight[0]),
      };
      const size = Math.hypot(b.hx, b.hz);
      if (clear.every((s) => Math.hypot(b.x - s.x, b.z - s.z) - size > s.r)) blocks.push(b);
    }
  }
  if (cfg.lattice) blocks.push(...plates(cfg.lattice, 0, cfg.radius));
  if (cfg.pools) {
    const water = pools(cfg.pools, 0, cfg.radius);
    blocks.push(...water, ...salts(cfg.pools, water), ...prow(cfg.pools, water));
  }
  // 移動ポイントのまわりの棟は除き、着いた所を広場にする
  // 棟の中のダンジョンへ入る口は、その棟の前に開くので、棟を残す
  const clearOf = (p: Portal) => (mapDef(p.to).dungeon ? PORTAL_RADIUS : 24);
  if (cfg.yard) blocks.push(...sheds(cfg.yard, 0, cfg.radius).filter((b) => cfg.portals.every((p) => Math.abs(b.x - p.x) > b.hx + clearOf(p) || Math.abs(b.z - p.z) > b.hz + clearOf(p))));
  for (const id of SHOP_IDS) if (cfg.shops) blocks.push({ ...cfg.shops[id], kind: id });
  // 決まった場所の建物が、散らばった建物に埋もれないようにする
  for (const b of cfg.buildings ?? []) {
    for (let i = blocks.length - 1; i >= 0; i--) if (!blocks[i].kind && Math.abs(blocks[i].x - b.x) < blocks[i].hx + b.hx + 6 && Math.abs(blocks[i].z - b.z) < blocks[i].hz + b.hz + 6) blocks.splice(i, 1);
    blocks.push({ ...b });
  }
  // 街の建物は壊れない
  blocks.forEach((b, id) => Object.assign(b, { id }, b.kind === 'crate' ? { hp: crate.hp } : cfg.safe || b.kind ? {} : { hp: ruins.hp.base + ruins.hp.perSize * Math.sqrt(4 * b.hx * b.hz * b.h) }));
  const moving = [...(cfg.yard ? belts(cfg.yard, cfg.radius) : []), ...(cfg.belts ?? [])];
  return { radius: cfg.radius, blocks, safe: cfg.safe, portals: cfg.portals, ...(cfg.terrace ? { terrace: cfg.terrace } : {}), site: cfg.site, ceiling: cfg.ceiling, ...(cfg.yard || moving.length ? { belts: moving } : {}) };
}

/** 施設の扉の前 */
export function doorOf(id: ShopId): { x: number; z: number } {
  const s = mapDef('town').shops![id];
  return { x: s.x - Math.sign(s.x) * (s.hx + playerCfg.radius), z: s.z };
}

/** 話を聞ける、塔の前 */
export function towerDoor(): { x: number; z: number } {
  const s = mapDef('town').buildings!.find((b) => b.kind === 'spire')!;
  return { x: s.x, z: s.z + s.hz + playerCfg.radius };
}

/** 中心から r 離れた所の天井。街は町を覆う幕、屋内は平ら、外は無限 */
export function roofAt(world: World, r: number): number {
  if (!world.safe) return world.ceiling ?? Infinity;
  const { roof, radius } = mapDef('town');
  return roof!.base + roof!.rise * Math.sqrt(Math.max(0, 1 - (r / (radius + 7)) ** 2));
}

/** 乗り上げられる段差 */
export const STEP = 0.8;

/** 足元の床の高さ。少しの段差は乗り上げる */
export function floorAt(world: World, p: Vec3): number {
  const step = world.terrace ? terraceAt(world, p.x, p.z) : 0;
  let floor = p.y >= step - STEP ? step : 0;
  for (const b of world.blocks) {
    if (Math.abs(p.x - b.x) < b.hx && Math.abs(p.z - b.z) < b.hz && p.y >= b.h - STEP) {
      floor = Math.max(floor, b.h);
    }
  }
  return floor;
}

/** 宙の物をくぐれるかを見る、機体のおよその高さ */
const BODY = 16;
/** 壁と外周から押し戻す。pos と vel を書き換える */
/** under は、その高さより低い建物を無視する（飛んでいる敵） */
export function collide(world: World, pos: Vec3, vel: Vec3, radius: number, under = -Infinity): void {
  for (const b of world.blocks) {
    if (Math.abs(pos.x - b.x) >= b.hx + radius || Math.abs(pos.z - b.z) >= b.hz + radius) continue;
    if (pos.y >= b.h - STEP || b.h <= under || pos.y + BODY < (b.base ?? 0)) continue;
    const nx = clamp(pos.x, b.x - b.hx, b.x + b.hx);
    const nz = clamp(pos.z, b.z - b.hz, b.z + b.hz);
    let dx = pos.x - nx;
    let dz = pos.z - nz;
    let d = Math.hypot(dx, dz);
    if (d >= radius) continue;
    let push = radius - d;
    if (d < 1e-6) {
      // 中心がめり込んでいるときは、いちばん近い面へ出す
      const ox = b.hx - Math.abs(pos.x - b.x);
      const oz = b.hz - Math.abs(pos.z - b.z);
      dx = ox < oz ? Math.sign(pos.x - b.x) || 1 : 0;
      dz = ox < oz ? 0 : Math.sign(pos.z - b.z) || 1;
      d = 1;
      push = Math.min(ox, oz) + radius;
    }
    dx /= d;
    dz /= d;
    pos.x += dx * push;
    pos.z += dz * push;
    const into = vel.x * dx + vel.z * dz;
    if (into < 0) {
      vel.x -= dx * into;
      vel.z -= dz * into;
    }
  }
  keepOnTerrace(world, pos, vel, radius, STEP);
  const r = Math.hypot(pos.x, pos.z);
  if (r > world.radius) {
    pos.x *= world.radius / r;
    pos.z *= world.radius / r;
  }
}

/** 建物を傷つける。耐久が尽きると崩れ、通れるようになる。blow は、体当たりで突き破った向き */
export function hitBlock(world: World, b: Block, amount: number, pos: Vec3, events: GameEvent[], blow?: Vec3) {
  if (b.hp === undefined || b.hp <= 0 || amount <= 0) return;
  b.hp -= amount;
  if (b.plate) return void events.push({ type: 'plate', how: b.hp > 0 ? 'hit' : 'break', plate: b.plate, pos });
  if (b.hp > 0) return void events.push({ type: 'blockHit', block: b, pos, amount });
  world.blocks = world.blocks.filter((k) => k !== b);
  events.push({ type: 'blockDown', block: b, ...(blow ? { blow: { at: pos, dir: blow } } : {}) });
}

/** a から b までの間に壁があるか */
export const blocked = (world: World, a: Vec3, b: Vec3) => !!wallBetween(world, a, b);
/** a から見て最初に当たる壁と、そこまでの割合 */
export function wallBetween(world: World, a: Vec3, b: Vec3): { block: Block; t: number } | null {
  let first: { block: Block; t: number } | null = null;
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const [x0, x1] = dx < 0 ? [b.x, a.x] : [a.x, b.x];
  const [z0, z1] = dz < 0 ? [b.z, a.z] : [a.z, b.z];
  let t0 = 0;
  let t1 = 1;
  const cut = (o: number, d: number, lo: number, hi: number) => {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) t0 = 2;
      return;
    }
    const p = (lo - o) / d;
    const q = (hi - o) / d;
    t0 = Math.max(t0, Math.min(p, q));
    t1 = Math.min(t1, Math.max(p, q));
  };
  for (const k of world.blocks) {
    // 線分を囲む四角の外にある建物は、当たりようがない
    if (k.x + k.hx < x0 || k.x - k.hx > x1 || k.z + k.hz < z0 || k.z - k.hz > z1) continue;
    t0 = 0;
    t1 = 1;
    cut(a.x, dx, k.x - k.hx, k.x + k.hx);
    cut(a.y, dy, k.base ?? 0, k.h);
    cut(a.z, dz, k.z - k.hz, k.z + k.hz);
    if (t0 <= t1 && (!first || t0 < first.t)) first = { block: k, t: t0 };
  }
  return first;
}

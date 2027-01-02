import bodyData from '../data/body.json';
import type { Human } from './human';
import chipData from '../data/chips';
import drops from '../data/drops.json';
import itemData from '../data/items';
import playerCfg from '../data/player.json';
import schemeData from '../data/schemes.json';
import weightCfg from '../data/weight.json';
import starterData from '../data/starter.json';
import type { Attr, Bonus, BonusKey } from './damage';
import { ENEMY_TYPES, weakOf, type EnemyType } from './enemy';
import type { ShotKind } from './events';
import type { Choke } from './arms/choke';
import type { Hook } from './arms/hook';
import type { Swarm } from './arms/swarm';
import type { Thread } from './arms/thread';
import type { Grasp, Pass } from './gauge';
import armClasses from '../data/armClasses.json';
import type { Lifter } from './plates';
import { addTo, passives, createBook, fixBook, PILOT_TYPES, pilotType, type ArtBook, type ArtId, type PilotType } from './arts';
import { abilityEffects } from './abilities';
import { cleanName, nameIdea } from './names';
import { emptyBench, PILOT_SLOTS, type Pilot } from './pilots';
import { addMat, isMat, matIds, matPrice, matTotal, type MatId, type Mats } from './materials';
import { addSupply, SUPPLY_IDS, supplyWeight, type Supplies } from './supplies';
import { rename, upgrade as migrate, VERSION } from './migrate';
import { fixUsed, reuse, type Used } from './reuse';
import { mapDef, type MapId } from './world';

export type Slot = 'armR' | 'armL' | 'head' | 'shoulder' | 'chest' | 'waist' | 'back' | 'legs' | 'focus';
export const SLOTS: Slot[] = ['armR', 'armL', 'head', 'shoulder', 'chest', 'waist', 'back', 'legs', 'focus'];
/** 何も付けなくてもよい場所 */
export const isOptional = (s: Slot) => s === 'shoulder' || s === 'chest' || s === 'waist' || s === 'back' || s === 'focus';

/** 素体。見た目だけを決め、性能は変えない */
export interface Body {
  head: keyof typeof bodyData.head;
  build: keyof typeof bodyData.build;
  arms: keyof typeof bodyData.arms;
  legs: keyof typeof bodyData.legs;
  scheme: keyof typeof schemeData;
}
export const BODY_OPTIONS: Record<keyof Body, Record<string, string>> = {
  head: bodyData.head,
  build: bodyData.build,
  arms: bodyData.arms,
  legs: bodyData.legs,
  scheme: Object.fromEntries(Object.entries(schemeData).map(([k, v]) => [k, v.name])),
};
export const BODY_KEYS = Object.keys(BODY_OPTIONS) as (keyof Body)[];
export const startBody = () => ({ ...bodyData.start }) as Body;
export function setBody(inv: Inventory, key: keyof Body, value: string): boolean {
  if (!(value in BODY_OPTIONS[key])) return false;
  Object.assign(inv.body, { [key]: value });
  return true;
}
export type ItemId = keyof typeof itemData;
export type ChipId = keyof typeof chipData;

/** 近接武器の一振り。arc は、その振りだけ巻き込む角度を変えるとき */
export interface Blow { move: string; rate: number; tilt: number; arc?: number }

export interface Weapon {
  kind: ShotKind;
  damage: number;
  interval: number;
  speed: number;
  spread: number;
  life: number;
  homing: number;
  /** 爆発の半径。0 なら爆発しない */
  blast: number;
  size: number;
  /** 1回で撃つ弾の数。damage は1発分 */
  pellets?: number;
  /** 1回の引き金でまとまって当たるので、その1回の合計を画面に出す */
  tally?: boolean;
  /** 杖の弾が、魔導力の何倍を威力に足すか。属性は乗り手のタイプで決まる */
  magic?: number;
  attr?: Attr;
  /** 弾、斬撃、銃口、当たった光の色の組（data/hues.json）。見た目だけで、属性も強さも変わらない */
  hue?: string;
  /** 弾を撃たず、狙った敵の足元の床を起こす腕 */
  plate?: Lifter;
  /** 弾を撃たず、狙った敵をつかんで引き寄せる腕と、床に沿って枠を通す腕（core/gauge.ts） */
  grasp?: Grasp;
  frame?: Pass;
  /** 同じ部位に当て続けると深く切れる。time 秒で、ダメージが max だけ増える */
  bore?: { time: number; max: number };
  /** 使い方の違う武器（core/arms/）。爪を飛ばして自分が飛びつく、止まると散りが絞れる、小さい弾を分ける、当てた敵を糸で結ぶ */
  hook?: Hook;
  choke?: Choke;
  swarm?: Swarm;
  thread?: Thread;
  /** 近接武器。reach は刃の届く距離、lunge は踏み込める距離、arc は巻き込む角度（度）、windup は振り始めから届くまで、recover は振ったあとにもう片方の腕を使えるまで（秒）。pair は、両手とも近接武器のときの振り方 */
  melee?: { /** 刃がなく、叩いて潰す武器。属性は斬ではなく重になる */ blunt?: boolean; reach: number; lunge: number; arc: number; windup: number; recover: number; combo: Blow[]; pair?: Blow[]; /** 残像を引く、刃の根元と先。省くと腕ごとの標準（右は剣、左は斧） */ span?: [number, number]; /** 両手で振る、加速器付きの大剣。左腕は使えない。energy は1振りで使うエネルギー。切れると tired の振りになり、wind（溜め）、slow（次までの間に足す秒数）、recover が延びて、self（最大耐久に対する割合）だけ自分の腕が傷む */ great?: { energy: number; tired: Blow; wind: number; slow: number; recover: number; self: number } };
}

/** スキルの数値の変え方。count と blast（m）は足し算、ほかは割合（0.2 なら +20%） */
export type Tune = Partial<Record<'damage' | 'time' | 'radius' | 'cooldown' | 'count' | 'blast', number>>;
export type Tunes = Partial<Record<ArtId | 'all' | 'shock', Tune>>;

/** 武器の種類。名前は data/armClasses.json */
export type ArmClass = keyof typeof armClasses;
export const armClassName = (d: Pick<ItemDef, 'arm'>) => (d.arm ? armClasses[d.arm] : '');

export interface ItemDef {
  name: string;
  slot: Slot;
  desc: string;
  /** 武器の種類。説明の画面に名前を出すだけで、効果は持たない */
  arm?: ArmClass;
  /** 重さ（トン） */
  weight: number;
  sell: number;
  /** 交易所での値段。書いた物は店で買え、敵は落とさない */
  price?: number;
  /** チップの差し込み口の数。書いた物は、いつも必ずこの数になる */
  sockets?: number;
  weapon?: Weapon;
  legs?: { hp: number; speed: number; capacity: number; lift: number };
  /** energy はエネルギーの上限に足す量 */
  head?: { lock: number; droneHeight: number; wired: boolean; energy?: number };
  /** 場所を問わず足される効果。speed は足し算、interval、cannon、haste（スキルの待ち時間）は掛け算 */
  armor?: { energy?: number; hp?: number; speed?: number; capacity?: number; interval?: number; cannon?: number; haste?: number; /** 魔導力に足す量。個体差と強化で伸びる */ magic?: number };
  /** 盾。正面 arc 度から来た攻撃を、hit（砲弾と体当たり）と blast（爆発する物）の割合だけ減らす。energy は張るために使うエネルギーの最大値、drain は受けた分に応じて減る量 */
  guard?: { arc: number; hit: number; blast: number; energy?: number; drain?: number };
  /** 杖。腕に持つ代わりに、魔導力が上がり、スキルの待ち時間が縮む */
  staff?: { magic: number; haste: number };
  /** 触媒。決まったタイプだけが付けられ、スキルを変える。magic は魔導力に足す量 */
  focus?: { pilot: PilotType; magic: number; tune: Tunes };
  /** 付けたときの形。view/gear.ts の名前。無ければ見た目は変わらない */
  gear?: string;
}

interface ChipDef {
  name: string;
  /** 条件つきでダメージが増える割合。0.6 なら +60% */
  bonus?: Bonus;
  interval?: number;
  blast?: number;
  chain?: { radius: number; damage: number };
  antiJam?: boolean;
}

export const itemDef = (id: ItemId) => (itemData as unknown as Record<ItemId, ItemDef>)[id];
export const chipDef = (id: ChipId) => (chipData as Record<ChipId, ChipDef>)[id];

export interface Part {
  uid: number;
  item: ItemId;
  /** 個体差。0.12 なら性能 +12% */
  roll: number;
  level: number;
  sockets: number;
  chips: ChipId[];
}

export interface Cargo {
  mats: Mats;
  parts: Part[];
  chips: ChipId[];
  supplies: Supplies;
  /** 収納に入らず、左手で抱えている部品 */
  hand: Part | null;
}

export type Known = Partial<Record<EnemyType, Attr[]>>;

export interface Inventory {
  money: number;
  /** ここから4つは街の倉庫の中身。parts には装備中の物も入る */
  mats: Mats;
  parts: Part[];
  chips: ChipId[];
  supplies: Supplies;
  body: Body;
  /** 付けている部品の uid。0 は空き */
  equip: Record<Slot, number>;
  /** 所持品。持ち歩いている物で、大破すると一部を失う */
  cargo: Cargo;
  /** 見つけた敵の弱点。敵の種類ごとの属性。乗り手全員で共有する */
  known: Known;
  /** 1回でも倒した敵。地図に、落とす物が載る */
  beaten: string[];
  /** 狙っている装備。落とす敵に印が付く */
  want: ItemId | null;
  /** 帰還ポイントを建てた場所 */
  sites: MapId[];
  /** いまいる場所と、そこへ入ったときの立ち位置 [x, z, 向き] */
  /** 続けて周回できることを、もう案内したか */
  lapTold?: boolean;
  place: { map: MapId; at: number[]; /** いまいるダンジョンの主を倒した */ felled?: boolean; /** いまいるダンジョンの形。外から入るたびに選び直す */ pattern?: string; /** いまいるダンジョンで、もう壊した箱（core/crates.ts の crateKey） */ opened?: string[]; /** いまいるダンジョンを、続けて何周したか（core/streak.ts） */ laps?: number };
  nextUid: number;
  /** 機体を作る画面を済ませたか */
  created: boolean;
  /** 乗り手が覚えた術 */
  arts: ArtBook;
  /** いま乗っている人のタイプと、置き場の番号。body、equip、cargo、arts もこの人の物 */
  type: PilotType;
  name: string;
  human?: Human;
  slot: number;
  /** ほかの乗り手。空きと、いま乗っている人の所は null */
  bench: (Pilot | null)[];
  /** 何話まで見たか。無ければ、まだ始めていない */
  story?: number;
  /** 初めての案内の、いまの段。無ければ終わっている */
  guide?: number;
  /** 売った部品のうち、街の機体が付けている物。古い順。乗り手全員で共有し、無ければまだ売っていない */
  used?: Used[];
  /** 試作用のチップを渡した枚数。初めの版では true だけを残していた */
  trial?: number | boolean;
  /** 試作用の装備を渡した数 */
  trialParts?: number;
}

export const townPlace = (): Inventory['place'] => ({ map: 'town', at: mapDef('town').arrive! });

const emptyCargo = (): Cargo => ({ mats: {}, parts: [], chips: [], supplies: {}, hand: null });

/** 場所ごとに選んだ装備。空けておくなら null */
export type Picks = Record<Slot, ItemId | null>;
/** 機体を作る画面で最初に見せておく組み合わせ */
export const startPicks = (): Picks => ({ armR: 'smg', armL: 'cannon', head: 'wiredHead', shoulder: 'wings', chest: 'mantle', waist: 'tails', back: 'boosters', legs: 'heelJets', focus: null });
/** ゲームを始めるときに選べる装備。敵から奪う大物は入れない */
export const starters = (s: Slot) => (starterData as ItemId[]).filter((i) => itemDef(i).slot === s);
/** 必ず持っている、付け替え用の標準品 */
const STANDARD: ItemId[] = ['rifle', 'cannon', 'head', 'legs'];

export function createInventory(body = startBody(), picks = startPicks(), type: PilotType = 'gravity'): Inventory {
  const items = [...new Set([...SLOTS.flatMap((s) => picks[s] ?? []), ...STANDARD])];
  const parts = items.map((item, i): Part => ({ uid: i + 1, item, roll: 0, level: 0, sockets: itemDef(item).weapon ? 1 : 0, chips: [] }));
  const equip = Object.fromEntries(SLOTS.map((s) => [s, parts.find((p) => p.item === picks[s])?.uid ?? 0])) as Inventory['equip'];
  return { money: 0, mats: {}, parts, chips: [], supplies: {}, body: { ...body }, equip, cargo: { ...emptyCargo(), supplies: { ...drops.startSupplies } }, known: {}, beaten: [], want: null, sites: [], place: townPlace(), nextUid: parts.length + 1, created: false, arts: createBook(type), type, name: nameIdea(0), slot: 0, bench: emptyBench() };
}

/** いま付けている装備を、機体を作る画面の形で返す */
export const picksOf = (inv: Pick<Inventory, 'parts' | 'equip'>) => Object.fromEntries(SLOTS.map((s) => [s, equipped(inv, s)?.item ?? null])) as Picks;

/** 試作の間だけ、組み合わせを試せるチップを1枚ずつ渡し、両腕に差し込む枠を1つ用意する */
export function giveTrial(inv: Inventory) {
  for (const p of inv.parts) if (itemDef(p.item).weapon) p.sockets = Math.max(1, p.sockets);
  const got = inv.trial === true ? 7 : Number(inv.trial ?? 0);
  inv.chips.push(...(drops.trialChips as ChipId[]).slice(got));
  inv.trial = drops.trialChips.length;
  for (const item of (drops.trialParts as ItemId[]).slice(inv.trialParts ?? 0)) {
    if (!inv.parts.some((p) => p.item === item)) inv.parts.push({ uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 1, chips: [] });
  }
  inv.trialParts = drops.trialParts.length;
}

/** 作った機体を持ち物に反映する。すでにある物は減らさず、持っていない装備だけ渡す */
export function dressUp(inv: Inventory, body: Body, picks: Picks) {
  inv.body = { ...body };
  for (const s of SLOTS) {
    const item = picks[s];
    if (item === (equipped(inv, s)?.item ?? null)) continue;
    let p = inv.parts.find((k) => k.item === item);
    if (item && !p) inv.parts.push((p = { uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 0, chips: [] }));
    inv.equip[s] = p?.uid ?? 0;
  }
  inv.created = true;
}

export function rollPart(inv: Inventory, item: ItemId, rng: () => number, bonus = 0): Part {
  let r = rng();
  let sockets = 0;
  while (sockets < drops.socketRates.length - 1 && r >= drops.socketRates[sockets]) r -= drops.socketRates[sockets++];
  return { uid: inv.nextUid++, item, roll: Math.round((bonus + rng() ** 1.6 * drops.rollMax) * 100) / 100, level: 0, sockets: itemDef(item).sockets ?? sockets, chips: [] };
}

export const equipped = (inv: Pick<Inventory, 'parts' | 'equip'>, slot: Slot) => inv.parts.find((p) => p.uid === inv.equip[slot]);
export const isEquipped = (inv: Inventory, p: Part) => inv.equip[itemDef(p.item).slot] === p.uid;
export const power = (p: Part) => (1 + p.roll) * (1 + p.level * drops.level.bonus);

export interface Stats {
  armR: Weapon;
  armL: Weapon;
  /** 乗り手の魔導力。スキルの威力は、これの何%かで決まる。武器の威力は装備だけで決まり、これには左右されない */
  magic: number;
  /** 触媒と装備による、スキルの変え方。haste は待ち時間に掛ける */
  tune: Tunes;
  haste: number;
  /** 武器の火力。1秒あたりの威力で数え、強いほうの腕を使う。melee は剣と斧だけ、0 なら持っていない */
  fire: { any: number; melee: number };
  guard: ItemDef['guard'] | null;
  /** 受けるダメージを減らす割合と、受けた攻撃を溜める量に足す割合 */
  ease: number;
  keep: number;
  /** 能力値によるクリティカルの倍率の上乗せ */
  critRate: number;
  maxHp: number;
  speed: number;
  capacity: number;
  /** 装備込みの重さと、浮揚器が打ち消せる重さ（トン）。積荷は含まない */
  mass: number;
  lift: number;
  lock: number;
  droneHeight: number;
  /** エネルギーの上限 */
  energy: number;
  wired: boolean;
  jamProof: boolean;
  chain: { radius: number; damage: number } | null;
  /** 条件ごとのダメージの増え方。同じ条件は足し合わせる */
  bonus: Bonus;
}

function sumBonus(chips: ChipDef[]): Bonus {
  const out: Bonus = {};
  for (const c of chips) for (const [k, v] of Object.entries(c.bonus ?? {}) as [BonusKey, number][]) out[k] = (out[k] ?? 0) + v;
  return out;
}

/** 連続で振る武器の、1振りあたりの平均の倍率 */
export const meanBlow = (w: Weapon) => (w.melee ? w.melee.combo.reduce((v, c) => v + c.rate, 0) / w.melee.combo.length : 1);

/** 右腕の大剣を、両手で持っているか */
export const isGreat = (inv: Pick<Inventory, 'parts' | 'equip'>) => {
  const p = equipped(inv, 'armR');
  return !!p && !!itemDef(p.item).weapon?.melee?.great;
};

/** 装備とチップから、戦闘で使う数値を出す */
export function deriveStats(inv: Inventory): Stats {
  // 両手持ちの間、左腕の装備は使わず、重さにも数えない
  const great = isGreat(inv);
  const worn = SLOTS.flatMap((s) => (great && s === 'armL' ? [] : equipped(inv, s) ?? []));
  const chips = worn.flatMap((p) => p.chips).map(chipDef);
  const armor = worn.flatMap((p) => itemDef(p.item).armor ?? []);
  const focuses = worn.flatMap((p) => itemDef(p.item).focus ?? []);
  const staffs = worn.flatMap((p) => itemDef(p.item).staff ?? []);
  const guards = worn.flatMap((p) => itemDef(p.item).guard ?? []);
  const own = abilityEffects(inv.arts.abilities);
  const skill = passives(inv.arts);
  // 触媒とパッシブは、同じ数値どうしを足す
  for (const [k, t] of Object.entries(focuses[0]?.tune ?? {}) as [keyof Tunes, Tune][]) addTo((skill.tune[k] ??= {}), t);
  const gearMagic = worn.reduce((v, p) => v + ((itemDef(p.item).focus?.magic ?? 0) + (itemDef(p.item).staff?.magic ?? 0) + (itemDef(p.item).armor?.magic ?? 0)) * power(p), 0);
  const magic = Math.round(playerCfg.magic.base + playerCfg.magic.perLevel * (inv.arts.level - 1) + own.magic + gearMagic);
  const armorHp = worn.reduce((v, p) => v + (itemDef(p.item).armor?.hp ?? 0) * power(p), 0);
  const interval = [...chips, ...armor].reduce((v, c) => v * (c.interval ?? 1), 1);
  const blast = chips.reduce((v, c) => v + (c.blast ?? 0), 0);
  const weapon = (slot: 'armR' | 'armL'): Weapon => {
    const p = equipped(inv, slot)!;
    const w = itemDef(p.item).weapon!;
    const boost = slot === 'armL' && !w.melee ? armor.reduce((v, c) => v * (c.cannon ?? 1), 1) : 1;
    const damage = w.damage * power(p) * boost * own.damage + (w.magic ?? 0) * magic;
    return { ...w, damage, interval: w.interval * interval * own.interval, blast: w.blast > 0 ? w.blast + blast : 0, ...(w.magic ? { attr: pilotType(inv.type).attr as Attr } : {}) };
  };
  const legs = equipped(inv, 'legs')!;
  const head = equipped(inv, 'head')!;
  const l = itemDef(legs.item).legs!;
  const h = itemDef(head.item).head!;
  const chains = chips.flatMap((c) => (c.chain ? [c.chain] : []));
  const armR = weapon('armR');
  const armL = great ? { ...weapon('armL'), melee: undefined } : weapon('armL');
  // 杖の弾は魔導力の分を含むので、火力には数えない
  const perSecond = (w: Weapon) => (w.magic ? 0 : (w.damage * (w.pellets ?? 1) * meanBlow(w)) / w.interval);
  const bonus = addTo(sumBonus(chips), skill.bonus);
  if (own.crit) bonus.crit = (bonus.crit ?? 0) + own.crit;
  return {
    armR,
    armL,
    fire: { any: Math.max(perSecond(armR), great ? 0 : perSecond(armL)), melee: Math.max(0, ...[armR, armL].filter((w) => w.melee).map(perSecond)) },
    critRate: own.critRate,
    guard: guards[0] ?? null,
    ease: skill.ease,
    keep: skill.keep,
    magic,
    tune: skill.tune,
    haste: [...armor, ...staffs].reduce((v, c) => v * (c.haste ?? 1), 1 + skill.haste),
    maxHp: Math.round((playerCfg.hp + l.hp) * power(legs) + armorHp + own.hp + skill.hp),
    speed: armor.reduce((v, c) => v + (c.speed ?? 0), l.speed),
    capacity: armor.reduce((v, c) => v + (c.capacity ?? 0), l.capacity),
    mass: worn.reduce((v, p) => v + itemDef(p.item).weight, weightCfg.frame),
    lift: l.lift + own.lift,
    lock: h.lock * (1 + (power(head) - 1) * 0.4),
    droneHeight: h.droneHeight,
    energy: armor.reduce((v, c) => v + (c.energy ?? 0), playerCfg.energy.max + own.energy + skill.energy) + (h.energy ?? 0) - (guards[0]?.energy ?? 0),
    wired: h.wired,
    jamProof: h.wired || chips.some((c) => c.antiJam),
    chain: chains.length ? { radius: Math.max(...chains.map((c) => c.radius)), damage: chains.reduce((v, c) => v + c.damage, 0) } : null,
    bonus,
  };
}

// 格納庫での操作。できないときは何も変えずに false を返す

/** このタイプが付けられる物か。触媒だけは相手を選ぶ */
export const canWear = (type: PilotType, item: ItemId) => [undefined, type].includes(itemDef(item).focus?.pilot);

export function equip(inv: Inventory, p: Part): boolean {
  if (!inv.parts.includes(p) || !canWear(inv.type, p.item)) return false;
  inv.equip[itemDef(p.item).slot] = p.uid;
  return true;
}

/** その部品に付け替えたら、性能がどうなるか。持ち物は変えない。付けられない物と、いま付けている物は null */
export function statsWith(inv: Inventory, p: Part): Stats | null {
  if (isEquipped(inv, p) || !canWear(inv.type, p.item)) return null;
  return deriveStats({ ...inv, parts: inv.parts.includes(p) ? inv.parts : [...inv.parts, p], equip: { ...inv.equip, [itemDef(p.item).slot]: p.uid } });
}

/** 空けてよい場所の部品を外す */
export function unequip(inv: Inventory, p: Part): boolean {
  const { slot } = itemDef(p.item);
  if (!isOptional(slot) || !isEquipped(inv, p)) return false;
  inv.equip[slot] = 0;
  return true;
}

export const sellPrice = (p: Part) => Math.round(itemDef(p.item).sell * (1 + p.roll * 2) + p.level * drops.level.resale);

export function sell(inv: Inventory, p: Part): boolean {
  const h = p === inv.cargo.hand || inv.cargo.parts.includes(p) ? inv.cargo : inv;
  if (isEquipped(inv, p) || (h === inv && !inv.parts.includes(p)) || itemDef(p.item).sell === 0) return false;
  inv.money += sellPrice(p);
  h.chips.push(...p.chips);
  if (inv.cargo.hand === p) inv.cargo.hand = null;
  else h.parts = h.parts.filter((k) => k !== p);
  reuse(inv, p.item);
  return true;
}

/** 同じ種類で、性能もチップの枠も p 以下の、手を入れていない余り。まとめて売る対象 */
export const spares = (inv: Inventory, p: Part) =>
  [...inv.parts, ...inv.cargo.parts].filter((k) => k !== p && k.item === p.item && !isEquipped(inv, k) && k.level === 0 && !k.chips.length && power(k) <= power(p) && k.sockets <= p.sockets && itemDef(k.item).sell > 0);
export function sellSpares(inv: Inventory, p: Part): boolean {
  const list = spares(inv, p);
  list.forEach((k) => sell(inv, k));
  return list.length > 0;
}

export const upgradeCost = (p: Part) => Math.round(drops.level.cost * drops.level.growth ** p.level);

/** 次の強化が成功する確率。強化5までは必ず成功する */
export const upgradeRate = (p: Part) => drops.level.rates[p.level + 1 - drops.level.safe - 1] ?? 1;

/** 強化する。失敗すると、そのままか、1つ下がる。必ず成功する段より下へは下がらない。できないときは null */
export function upgrade(inv: Inventory, p: Part, rng: () => number): 'up' | 'stay' | 'down' | null {
  const cost = upgradeCost(p);
  if (p.level >= drops.level.max || inv.money < cost) return null;
  inv.money -= cost;
  if (rng() < upgradeRate(p)) {
    p.level++;
    return 'up';
  }
  if (p.level <= drops.level.safe || rng() >= drops.level.slip) return 'stay';
  p.level--;
  return 'down';
}

/** 交易所で買える装備。安い順 */
export const SHOP_ITEMS = (Object.keys(itemData) as ItemId[]).filter((i) => itemDef(i).price).sort((a, b) => itemDef(a).price! - itemDef(b).price!);
/** 装備を買う。倉庫に届く */
export function buyItem(inv: Inventory, item: ItemId): boolean {
  const { price } = itemDef(item);
  if (!price || inv.money < price) return false;
  inv.money -= price;
  inv.parts.push({ uid: inv.nextUid++, item, roll: 0, level: 0, sockets: 1, chips: [] });
  return true;
}

export function insertChip(inv: Inventory, p: Part, chip: ChipId): boolean {
  const from = [inv, inv.cargo].find((h) => h.chips.includes(chip));
  if (!from || p.chips.length >= p.sockets) return false;
  from.chips.splice(from.chips.indexOf(chip), 1);
  p.chips.push(chip);
  return true;
}

export function removeChip(inv: Inventory, p: Part, index: number): boolean {
  const [chip] = p.chips.splice(index, 1);
  if (!chip) return false;
  inv.chips.push(chip);
  return true;
}

/** 積荷の量。小さく畳んで収納するので、素材は1つ matWeight、部品は1つ partWeight、チップは0 */
export const cargoWeight = (c: Cargo) => matTotal(c.mats) * drops.matWeight + c.parts.length * drops.partWeight + supplyWeight(c.supplies);
/** あとどれだけ入るか */
export const room = (c: Cargo, capacity: number) => Math.max(0, capacity - cargoWeight(c));
/** 畳めないほど大きい部品 */
export const bulky = (p: Part) => itemDef(p.item).weight >= drops.bulky;
export const fits = (p: Part, c: Cargo, capacity: number) => !bulky(p) && cargoWeight(c) + drops.partWeight <= capacity + 1e-6;

/** 積荷も含めた、いまの重さ（トン） */
export const totalMass = (s: Stats, c: Cargo) => s.mass + cargoWeight(c) * weightCfg.cargo + (c.hand ? Math.max(weightCfg.handMin, itemDef(c.hand.item).weight) : 0);

export const cargoCount = (c: Cargo) => matTotal(c.mats) + c.parts.length + c.chips.length + Object.values(c.supplies).reduce((n, k) => n + k, 0) + (c.hand ? 1 : 0);

/** 素材を売る。from は inv なら倉庫、inv.cargo なら所持品。id を省くとすべて売る */
export function sellMats(inv: Inventory, id?: MatId, from: { mats: Mats } = inv): boolean {
  const list = id ? [id] : matIds(from.mats);
  const got = list.reduce((v, k) => v + (from.mats[k] ?? 0) * matPrice(k), 0);
  for (const k of list) delete from.mats[k];
  inv.money += got;
  return got > 0;
}

/** 大破したときに積荷の一部を失う。装備と倉庫の中身は減らない */
export function loseCargo(inv: Inventory, rng: () => number): Cargo {
  const c = inv.cargo;
  const lost = emptyCargo();
  for (const k of matIds(c.mats)) {
    const n = Math.ceil(c.mats[k]! * drops.lostRate);
    addMat(lost.mats, k, n);
    addMat(c.mats, k, -n);
  }
  for (const k of SUPPLY_IDS) {
    const n = Math.floor((c.supplies[k] ?? 0) * drops.lostRate);
    if (!n) continue;
    addSupply(lost.supplies, k, n);
    addSupply(c.supplies, k, -n);
  }
  // 抱えていた物は、倒れたときに必ず手から離れる
  lost.hand = c.hand;
  c.hand = null;
  const keep = <T>(list: T[], out: T[]) => list.filter((x) => rng() >= drops.lostRate || !out.push(x));
  c.parts = keep(c.parts, lost.parts);
  c.chips = keep(c.chips, lost.chips);
  return lost;
}

export const serialize = (inv: Inventory) => JSON.stringify({ v: VERSION, inv });

const okChip = (c: ChipId) => c in chipData;
const okPart = (p: Part) => p.item in itemData && Number.isFinite(p.roll) && Number.isFinite(p.level);
const fixParts = (list: Part[]) => list.filter(okPart).map((p) => Object.assign(p, { chips: p.chips.filter(okChip) }));
/** 無くなった種類の物を取り除く */
function fixBag(c: Pick<Cargo, 'mats' | 'parts' | 'chips' | 'supplies'>) {
  c.mats = Object.fromEntries(Object.entries(c.mats ?? {}).filter(([k, n]) => isMat(k) && Number.isFinite(n)));
  c.parts = fixParts(c.parts);
  c.chips = c.chips.filter(okChip);
  c.supplies = Object.fromEntries(SUPPLY_IDS.flatMap((k) => (Number(c.supplies?.[k]) > 0 ? [[k, c.supplies[k]]] : [])));
}
/** 乗り手1人分を整える。必ず要る装備が欠けていれば、標準品で補う */
function fixPilot(p: Pick<Pilot, 'type' | 'name' | 'arts' | 'body' | 'parts' | 'equip'>, uid: () => number) {
  p.name = cleanName(p.name) ?? nameIdea(0);
  p.arts = fixBook(p.arts, p.type);
  p.body = { ...startBody(), ...p.body };
  for (const k of BODY_KEYS) if (!(p.body[k] in BODY_OPTIONS[k])) Object.assign(p.body, { [k]: startBody()[k] });
  for (const s of SLOTS) {
    const now = p.parts.find((k) => k.uid === p.equip[s]);
    if (now && itemDef(now.item).slot === s && canWear(p.type, now.item)) continue;
    p.equip[s] = 0;
    const item = STANDARD.find((i) => itemDef(i).slot === s);
    if (!item) continue;
    const first: Part = { uid: uid(), item, roll: 0, level: 0, sockets: 0, chips: [] };
    p.parts.push(first);
    p.equip[s] = first.uid;
  }
}

/** 保存した内容を読む。形が合わなければ null。消えた種類の部品やチップは取り除く */
export function deserialize(text: string | null): Inventory | null {
  if (!text) return null;
  try {
    const raw = migrate(JSON.parse(text));
    if (!raw) return null;
    const inv = rename(raw) as unknown as Inventory;
    // 場所の仕組みができる前の保存も読めるようにする
    inv.sites = (inv.sites ?? []).filter((m) => mapDef(m)?.site);
    // 弱点の記録ができる前の保存は、まだ何も知らないことにする。無くなった敵や、変わった弱点は落とす
    inv.known = Object.fromEntries(ENEMY_TYPES.flatMap((t) => {
      const list = weakOf(t).filter((a) => inv.known?.[t]?.includes(a));
      return list.length ? [[t, list]] : [];
    }));
    // 手帳ができる前の保存は、弱点を見つけた敵と、素材を持っている敵を、倒したことにする
    const mats = [inv, inv.cargo].flatMap((c) => Object.keys(c?.mats ?? {})).map((k) => k.split('.')[0]);
    inv.beaten = inv.beaten ? inv.beaten.filter((k) => ENEMY_TYPES.includes(k.split(':')[0] as EnemyType)) : ENEMY_TYPES.filter((t) => !!inv.known[t] || mats.includes(t));
    if (!inv.want || !(inv.want in itemData)) inv.want = null;
    if ('used' in inv) inv.used = fixUsed(inv.used);
    if (!inv.place || !mapDef(inv.place.map) || inv.place.at?.length !== 3) inv.place = townPlace();
    if (!PILOT_TYPES.includes(inv.type)) inv.type = 'gravity';
    if (!(inv.slot >= 0 && inv.slot < PILOT_SLOTS)) inv.slot = 0;
    inv.bench = Array.from({ length: PILOT_SLOTS }, (_, i) => (i !== inv.slot && PILOT_TYPES.includes(inv.bench?.[i]?.type as PilotType) ? inv.bench[i] : null));
    const others = inv.bench.flatMap((p) => p ?? []);
    for (const c of [inv, inv.cargo, ...others.map((p) => p.cargo)]) fixBag(c);
    for (const p of others) p.parts = fixParts(p.parts);
    for (const p of [inv, ...others]) p.cargo.hand = p.cargo.hand && okPart(p.cargo.hand) ? p.cargo.hand : null;
    // 素材に分かれる前の「ジャンク」は、同じ値打ちの通貨に替える
    const old = inv as unknown as { junk?: number };
    if (inv.money === undefined) inv.money = (old.junk ?? 0) * 10;
    delete old.junk;
    if (!Number.isFinite(inv.money)) return null;
    inv.created ??= false;
    for (const p of [inv, ...others]) fixPilot(p, () => inv.nextUid++);
    return inv;
  } catch {
    return null;
  }
}

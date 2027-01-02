import melee from '../data/melee.json';
import arts from '../data/arts.json';
import data from '../data/enemies';
import kin from '../data/kin.json';
import ranks from '../data/ranks.json';
import ruins from '../data/ruins.json';
import type { MechSpec } from './look';
import { attack, steer, type Fight, type Reach, type SteerId } from './attacks';
import { carryAt } from './belts';
import { holdEnemy } from './cast';
import { begin, unmake } from './foes/halfling';
import { reelAlong } from './foes/reeler';
import type { Attr } from './damage';
import type { GameEvent } from './events';
import type { ChipId, ItemId } from './inventory';
import { clamp, damp, distXZ, toWorld, turnToward, vec, wrapAngle, type Vec3 } from './math';
import type { Shot } from './shots';
import { wayTo } from './path';
import { blocked, collide, floorAt, hitBlock, wallBetween, type World } from './world';

export type PartId = 'core' | 'head' | 'armR' | 'armL' | 'legs';
export type EnemyType = keyof typeof data;
export const PART_IDS: PartId[] = ['core', 'head', 'armR', 'armL', 'legs'];

interface PartDef {
  label: string;
  /** 壊したときに出す言葉。省くと部位ごとの決まり文句 */
  lost?: string;
  hp: number;
  offset: number[];
  radius: number;
}

/** 敵1種類分。src/data/enemies/ の1ファイル。体の長さは scale を掛ける前の値で書く（距離は除く） */
export interface EnemyDef {
  name: string;
  /** 効きやすい属性。0.5 なら +50% */
  weak?: Partial<Record<Attr, number>>;
  scale: number;
  /** 倒したときや撃ったときの演出の大きさ。tiny は群れで出る物、large は1体で場を変える物 */
  size: 'tiny' | 'small' | 'medium' | 'large';
  radius: number;
  parts: { core: PartDef } & Partial<Record<PartId, PartDef>>;
  aimOrder: PartId[];
  /** 部位を落としたとき、胴体に響く割合 */
  breakCoreDamage: number;
  /** 倒したときに自機が直る割合 */
  repair: number;
  respawn: number;
  /** 乗り手が得る経験 */
  exp: number;
  /** 気づく距離、あきらめる距離、持ち場から離れてよい距離 */
  /** 戦うためではなく、作業のための機械 */
  tool?: boolean;
  sense: { aggroRange: number; giveUpRange: number; leash: number };
  /** 動き方（attacks.ts の STEERS）と、保つ距離、速さ */
  move: { armed: SteerId; unarmed: SteerId; range: number; speed: number; speedNoLegs: number; turnRate: number; turnRateNoLegs: number; wander: number; /** 飛ぶ高さ（m）。書くと宙に浮いて動く */ hover?: number; /** 前後の区別が無い体。近いほうの面を向け、見つかる前は土地の升目に向きをそろえる */ twoFaced?: boolean };
  attacks: {
    range: number;
    spread: number;
    spreadNoHead: number;
    shell?: { interval: number; charge: number; speed: number; damage: number; size: number; life: number; muzzle: number[] };
    missile?: { interval: number; count: number; gap: number; speed: number; homing: number; damage: number; life: number; muzzle: number[] };
    ram: { range: number; cooldown: number; damage: number };
  };
  /** その敵だけの攻撃。core/foes の SPECIALS から id で選び、ほかの数値はそのまま渡る。arm は撃つ部位で、残っている間は撃ち合いの動きをする。charge は溜めの秒数 */
  special?: { id: string; arm?: PartId; charge?: number; /** その攻撃を担う部位（空白区切り）。どれかが残っている間は、まだ戦える物とみなす */ arms?: string } & Record<string, number | string>;
  /** 胴が高い所にある敵。脚が立っている間、地面からの近接は脚にしか届かない。脚を壊すと、胴がこの長さだけ下がる */
  stilts?: number;
  /** 天井から吊られている敵。吊り索（legs）が切れると、胴がこの長さだけ落ちる */
  hang?: number;
  /** 正面を守る盾。part が残っている間、正面 arc 度から来た攻撃は part が代わりに受け、rate 倍に減る */
  shield?: { part: PartId; arc: number; rate: number };
  /** ドローンの映像を妨害する範囲。edge は外縁で弱まる幅 */
  jam?: { radius: number; edge: number };
  /** 必ず落とす素材。names は土地の等級ごと */
  material: { names: string[]; price: number; count: number };
  drops: {
    chips: ChipId[];
    /** 部位を壊したときに、その部品が落ちる確率 */
    partRate: number;
    parts: Partial<Record<PartId, ItemId>>;
    /** 倒したときにまれに落とす、体に付いていなかった装備 */
    rareRate: number;
    rare: ItemId[];
  };
  look: MechSpec;
  /** 画面に出す部位の図（60×66 の中の線）。省くと人の形 */
  doll?: Partial<Record<PartId, string>>;
  /** 話の中だけに出る敵。土地には置かず、強さの表にも載せない */
  story?: boolean;
}

export interface Power {
  /** 土地の等級。落とす素材が上等になる */
  grade?: number;
  hp: number;
  damage: number;
  /** 倒したときの経験の倍率。書かなければ hp と同じ */
  exp?: number;
  /** その土地の姿。名前と色が変わる（data/kin.json） */
  kin?: KinId;
  /** 作業をする機械が、手を出されるまで襲わない土地 */
  truce?: boolean;
  /** 居る土地。その土地だけの落とし物に使う。倒した敵の見分け（foeKey）には入れない */
  land?: string;
  /** 群れの中の階級。書かなければふつう */
  rank?: RankId;
  /** 組みかけの作られ方。fit は初めに付いている数、undo は部品を外されていく（core/foes/halfling.ts）。post は、第4話の戦いで持ち場を離れずに働く機械。pace は、その帯の速さ。guard は、持ち場を守る楯守の、走る速さの倍率と、盾をはじかれる量、ひるむ秒数（core/foes/warden.ts） */
  make?: { fit?: number; undo?: boolean; post?: boolean; pace?: number; guard?: { run: number; jar: number; reel: number; near: number } };
}

export interface Enemy {
  /** 場所による強さ。自機の成長には合わせない */
  power: Power;
  /** 同じ番号の敵は、1体が気づくと全員が気づく */
  group: number;
  /** 見つかる前にうろつく行き先 */
  goal: Vec3;
  goalWait: number;
  /** 送り出してくれる母機の番号。母機が送り出すまで、倒れたまま出直さない */
  nest?: number;
  /** 倒したら、ダンジョンを出るまで出直さない */
  once?: boolean;
  /** 話の相手。胴体が尽きる手前で止まり、倒れない */
  spare?: boolean;
  /** 話の戦いで、一気にもがれないための受け止め。pool までは全部受け、超えた分は soft 倍しか減らない。pool は毎秒 rate ずつ戻る（core/unpick.ts） */
  ward?: { pool: number; rate: number; soft: number };
  /** 話の中で一緒に戦う人。居ない物として扱い（mode は dead）、姿だけ見せる */
  aside?: boolean;
  id: number;
  type: EnemyType;
  home: Vec3;
  pos: Vec3;
  vel: Vec3;
  yaw: number;
  mode: 'idle' | 'fight' | 'return' | 'dead';
  parts: Record<PartId, number>;
  strafe: number;
  strafeTime: number;
  shellWait: number;
  /** 砲撃の溜め。0より大きい間は撃つ直前 */
  charge: number;
  missileWait: number;
  missilesLeft: number;
  ramWait: number;
  /** 戦って倒された。話の都合で寝かせた敵は含まない */
  slain?: boolean;
  respawn: number;
  /** 術で浮いている残り秒数、床からの高さと上下の速さ、落ちたときに受けるダメージ */
  float: number;
  air: number;
  airVel: number;
  fall: number;
  /** 浮いている間に受けたダメージの合計と、落ちたときに弾ける割合 */
  stored: number;
  burst: number;
  /** 撃ち込まれて浮いていられる時間が延びる残り */
  extend: number;
  /** 重圧で押さえ込まれている残り秒数 */
  pin: number;
  /** 雷で部位が狂っている残り秒数 */
  glitch: Record<PartId, number>;
  /** 熱い、冷えている残り秒数と、装甲が割れてから次に割れるようになるまで */
  heat: Record<PartId, number>;
  chill: Record<PartId, number>;
  rest: Record<PartId, number>;
  /** 看破、剥離、鈍化の残り秒数と、看破と剥離で増えるダメージの割合 */
  mark: number;
  markBy: number;
  bare: number;
  bareBy: number;
  dull: number;
  /** 動けない残り秒数 */
  stun: number;
  /** 上空から降りてくる残り秒数。着くまでは狙えず、動かない */
  arrive: number;
  /** 上空からでなく、この深さの床の下から出てくる */
  under?: number;
  /** 相手が見えなくなってからの秒数と、撃たれて持ち場を忘れている残り秒数 */
  hidden: number;
  /** いま飛んでいる高さ */
  alt: number;
  /** 特別な攻撃が覚えておく数 */
  mem: Record<string, number>;
  provoked: number;
  /** 現れたばかりで、気づいても音で知らせない残り秒数 */
  fresh: number;
}

/** 名前の打ち間違いは tests/enemies.test.ts が確かめる */
export const ENEMIES = data as unknown as Record<EnemyType, EnemyDef>;
/** 演出を大きく見せる敵か */
export const isBig = (e: Pick<Enemy, 'type'>) => ['medium', 'large'].includes(ENEMIES[e.type].size);
export const ENEMY_TYPES = Object.keys(data) as EnemyType[];
export type KinId = keyof typeof kin;
export type RankId = keyof typeof ranks;
export const rankOf = (e: { power?: Power }) => (e.power?.rank ? ranks[e.power.rank] : null);
/** 土地の姿と階級を重ねた数値。型、姿、階級の順に引く */
const kins: Partial<Record<EnemyType, Record<string, Record<string, EnemyDef>>>> = {};
const blend = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** 土地の姿と階級まで同じ敵に付く名札。手帳と落とし物は、これで見分ける。その土地にしか居ない機械は、土地の姿を持たない */
export function foeKey(e: { type: EnemyType; power?: Power }): string {
  const { kin: of, rank } = e.power ?? {};
  return [e.type, ENEMIES[e.type].look.same ? '' : (of ?? ''), rank ?? ''].join(':').replace(/:+$/, '');
}
/** 敵の型の数値。その土地の姿と階級も、ここで重ねる。1フレームに何千回も呼ばれるので、文字列を組み立てない */
export function enemyDef(e: { type: EnemyType; power?: Power }): EnemyDef {
  const base = ENEMIES[e.type];
  const { power } = e;
  const of = base.look.same ? '' : (power?.kin ?? '');
  const rank = power?.rank ?? '';
  if (!of && !rank) return base;
  const list = ((kins[e.type] ??= {})[of] ??= {});
  let d = list[rank];
  if (!d) {
    const k = of ? kin[of] : null;
    const r = rankOf(e);
    const colors = { ...base.look.colors, ...k?.colors, ...r?.colors };
    // 土地の姿をした敵は、体の色を土地に合わせたまま、差し色と飾りだけで階級を見せる（W38）
    if (r) colors.main = blend(colors.main, r.main[0] as string, (r.main[1] as number) * (k ? 0.25 : 1));
    if (r && !k) Object.assign(colors, base.look.ranks?.[e.power!.rank!]);
    d = { ...base, name: `${k?.name ?? ''}${base.name}${r ? ` ${r.name}` : ''}`, scale: base.scale * (r?.scale ?? 1), respawn: base.respawn * (r?.respawn ?? 1), look: { ...base.look, colors } };
    list[rank] = d;
  }
  return d;
}
export const alive = (e: Enemy, part: PartId) => e.parts[part] > 0;

export function createEnemy(id: number, type: EnemyType, x: number, z: number, group = id, power: Power = { hp: 1, damage: 1 }): Enemy {
  const def = enemyDef({ type, power });
  const e: Enemy = {
    id, type, group, power,
    goal: vec(x, 0, z),
    goalWait: 1 + (id % 5),
    home: vec(x, 0, z),
    pos: vec(x, 0, z),
    vel: vec(),
    yaw: def.move.twoFaced ? 0 : Math.atan2(-x, -z),
    mode: 'idle',
    parts: Object.fromEntries(PART_IDS.map((p) => [p, (def.parts[p]?.hp ?? 0) * power.hp])) as Enemy['parts'],
    strafe: 1,
    strafeTime: 2,
    shellWait: 1.4,
    charge: 0,
    missileWait: 3,
    missilesLeft: 0,
    ramWait: 0,
    respawn: 0,
    float: 0,
    air: 0,
    airVel: 0,
    fall: 0,
    stored: 0,
    burst: 0,
    extend: 0,
    pin: 0,
    glitch: { core: 0, head: 0, armR: 0, armL: 0, legs: 0 },
    heat: { core: 0, head: 0, armR: 0, armL: 0, legs: 0 },
    chill: { core: 0, head: 0, armR: 0, armL: 0, legs: 0 },
    rest: { core: 0, head: 0, armR: 0, armL: 0, legs: 0 },
    mark: 0,
    markBy: 0,
    bare: 0,
    bareBy: 0,
    dull: 0,
    stun: 0,
    arrive: 0,
    fresh: 0,
    hidden: 0,
    alt: def.move.hover ?? 0,
    mem: {},
    provoked: 0,
  };
  // 作りかけで生まれる敵は、まだ付けていない部位を空にする
  if (type === 'halfling') begin(e);
  return e;
}

export const place = (e: Enemy, a: number[]): Vec3 => {
  const { scale: k, stilts = 0, hang = 0 } = enemyDef(e);
  // low は、身をかがめて下がった高さ（core/foes/halfling.ts）
  return toWorld(e.pos, e.yaw, vec(a[0] * k, (a[1] - (alive(e, 'legs') ? 0 : stilts + hang) - (e.mem.low ?? 0)) * k, a[2] * k));
};
const partDef = (e: Enemy, part: PartId): PartDef => enemyDef(e).parts[part] ?? enemyDef(e).parts.core;
/** ahead は、腕を前へ突き出して働く間、右腕の当たりを前へずらす量（core/foes/halfling.ts） */
export const partPos = (e: Enemy, part: PartId): Vec3 => {
  const [x, y, z] = partDef(e, part).offset;
  return place(e, [x, y, part === 'armR' ? z + (e.mem.ahead ?? 0) : z]);
};
export const partRadius = (e: Enemy, part: PartId) => partDef(e, part).radius * enemyDef(e).scale;
/** 残りの割合。もともと無い部位は 0 */
export const partMax = (e: Enemy, part: PartId) => partDef(e, part).hp * e.power.hp;
export const partRatio = (e: Enemy, part: PartId) => e.parts[part] / partMax(e, part);
export const partLabel = (e: Enemy, part: PartId) => partDef(e, part).label;
/** 撃つ前の溜めの長さ（秒） */
export const chargeTime = (e: Pick<Enemy, 'type'>) => enemyDef(e).attacks.shell?.charge ?? enemyDef(e).special?.charge ?? 1;
/** 1発で大破させてくる相手か */
export const isDeadly = (e: Enemy, maxHp: number) => (enemyDef(e).attacks.shell?.damage ?? 0) * e.power.damage >= maxHp;

/** 鳴り町では、作業をする機械は手を出されるまで襲ってこない。兵器は、見つければ襲ってくる（本人、2027-01-02） */
export const calm = (e: Pick<Enemy, 'type' | 'power' | 'provoked'>) => !!e.power.truce && !!enemyDef(e).tool && e.provoked <= 0;

export function alert(e: Enemy, events: GameEvent[]) {
  if (e.mode === 'idle' || e.mode === 'return') {
    e.mode = 'fight';
    events.push({ type: 'enemyAlert', enemy: e.id, quiet: e.fresh > 0 });
  }
}

/** 部位へダメージを与える。胴体が尽きたら倒れる */
/** その種類の弱点の属性 */
export const weakOf = (type: EnemyType) => Object.keys(enemyDef({ type }).weak ?? {}) as Attr[];

export function damagePart(e: Enemy, part: PartId, amount: number, dir: Vec3, events: GameEvent[], show?: { attr: Attr; rate: number; why: string[]; pos?: Vec3; crit?: boolean; echo?: boolean }) {
  if (e.mode === 'dead' || e.arrive > 0 || !alive(e, part)) return;
  if (show) events.push({ type: 'damage', enemy: e.id, part, amount, attr: show.attr, rate: show.rate, why: show.why, crit: !!show.crit, pos: show.pos ?? partPos(e, part), ...(show.echo ? { echo: true } : {}) });
  e.provoked = ruins.grudge;
  const max = partMax(e, part);
  const stage = (hp: number) => (hp <= max * 0.33 ? 2 : hp <= max * 0.66 ? 1 : 0);
  const before = stage(e.parts[part]);
  if (e.ward) {
    const full = Math.min(amount, e.ward.pool);
    e.ward.pool -= full;
    amount = full + (amount - full) * e.ward.soft;
  }
  e.parts[part] = Math.max(0, e.parts[part] - amount);
  if (e.spare && part === 'core') e.parts.core = Math.max(1, e.parts.core);
  const after = stage(e.parts[part]);
  for (let s = before + 1; s <= after; s++) events.push({ type: 'damageStage', enemy: e.id, part, stage: s, dir });
  if (e.parts[part] > 0) return;

  if (part === 'core') {
    e.mode = 'dead';
    e.respawn = enemyDef(e).respawn;
    e.slain = true;
    events.push({ type: 'enemyDown', enemy: e.id, pos: partPos(e, 'core') });
    return;
  }
  events.push({ type: 'partBreak', enemy: e.id, part, pos: partPos(e, part), dir });
  if (part === 'armR') e.charge = 0;
  if (part === 'armL') e.missilesLeft = 0;
  // 部位を落とすと胴体にも響く。狙って壊すほうが早く倒せる
  damagePart(e, 'core', partMax(e, 'core') * enemyDef(e).breakCoreDamage, dir, events, show && { attr: 'wreck', rate: 1, why: [] });
}

/**
 * 敵全体の残り。倒れるのは胴体が尽きたときなので胴体をもとにし、部位に入れた分は、壊れたときに胴体へ響く割合だけ先に減らして見せる。
 * 部位を撃っている間も減り、壊れた瞬間に急に飛ばない
 */
export function lifeRatio(e: Enemy): number {
  if (e.mode === 'dead') return 0;
  const core = partRatio(e, 'core');
  const def = enemyDef(e);
  const worn = (Object.keys(def.parts) as PartId[]).filter((k) => k !== 'core' && alive(e, k)).reduce((v, k) => v + (1 - partRatio(e, k)) * def.breakCoreDamage, 0);
  // 部位が残っていても倒れるまでは空にしない
  return Math.max(core * 0.4, core - worn);
}

export interface EnemyTarget {
  pos: Vec3;
  vel: Vec3;
  /** 狙う高さ */
  height: number;
  active: boolean;
  /** 気づかれる距離に掛ける割合。熱に反応する土地で、冷えているほど短い */
  quiet?: number;
}

/** 向きたい方角。前後の無い体は、近いほうの面を向ければよい */
const facing = (e: Enemy, def: EnemyDef, yaw: number) => (def.move.twoFaced && Math.abs(wrapAngle(yaw - e.yaw)) > Math.PI / 2 ? yaw + Math.PI : yaw);

export function stepEnemy(
  e: Enemy, t: EnemyTarget, dt: number, world: World, rng: () => number,
  shoot: (s: Omit<Shot, 'id'>) => void, events: GameEvent[], reach: Partial<Reach> = {},
): { ram: boolean } {
  const def = enemyDef(e);
  if (e.mode === 'dead') {
    e.respawn -= dt;
    // 倒した場所の近くで次の敵と戦っている間は、挟み撃ちにしない。離れるか、3倍の時間がたつまで待つ（本人、2027-01-02）
    const { far, patience } = melee.arrive;
    const near = e.slain && e.group >= 0 && e.nest === undefined && Math.hypot(t.pos.x - e.home.x, t.pos.z - e.home.z) < Math.min(far, world.radius * 0.8);
    if (e.respawn <= (near ? -def.respawn * (patience - 1) : 0)) {
      Object.assign(e, createEnemy(e.id, e.type, e.home.x, e.home.z, e.group, e.power), { arrive: melee.arrive.time, fresh: melee.arrive.quiet, slain: false });
      events.push({ type: 'enemySpawn', enemy: e.id });
    }
    return { ram: false };
  }
  e.fresh = Math.max(0, e.fresh - dt);
  for (const k of ['glitch', 'heat', 'chill', 'rest'] as const) for (const id of PART_IDS) e[k][id] = Math.max(0, e[k][id] - dt);
  for (const k of ['mark', 'bare', 'dull'] as const) e[k] = Math.max(0, e[k] - dt);
  if (e.arrive > 0) {
    e.arrive = Math.max(0, e.arrive - dt);
    // 地面に近づくほど噴射で速さを殺す
    e.pos.y = e.under ? -e.under * Math.min(1, e.arrive) ** 2 : floorAt(world, vec(e.pos.x, 0, e.pos.z)) + Math.min(melee.arrive.height, world.ceiling ?? Infinity) * (e.arrive / melee.arrive.time) ** 2;
    if (e.arrive === 0) events.push({ type: 'enemyArrive', enemy: e.id });
    return { ram: false };
  }

  // 仲間の上に乗っている敵は、止められるか戦いをやめると落ちる
  if (e.mem.pile && (e.float > 0 || e.stun > 0 || e.mode !== 'fight')) {
    e.air = Math.max(e.air, e.mem.lift);
    Object.assign(e.mem, { pile: 0, lift: 0 });
  }
  // 飛んでいる敵は、止められると落ちる
  if (e.alt > 0.1 && (e.float > 0 || e.stun > 0)) {
    e.air = Math.max(e.air, e.alt);
    e.alt = 0;
  }
  if (holdEnemy(e, floorAt(world, vec(e.pos.x, 0, e.pos.z)), dt, events)) {
    collide(world, e.pos, e.vel, def.radius * def.scale);
    // 止められると、特別な攻撃も途切れる
    e.mem.held = 1;
    return { ram: false };
  }

  if (e.power.make?.undo) unmake(e, dt, events);
  const d = distXZ(e.pos, t.pos);
  // 屋内では、壁の向こうの相手には気づかない
  if (e.mode === 'idle' && t.active && !calm(e) && d < def.sense.aggroRange * (t.quiet ?? 1) && !(world.ceiling && blocked(world, place(e, [0, 3, 0]), vec(t.pos.x, t.pos.y + t.height, t.pos.z)))) alert(e, events);
  e.provoked = Math.max(0, e.provoked - dt);
  // 撃たれている間は、持ち場を離れても追ってくる。離れた所から一方的に削れないようにする
  if (e.mode === 'fight' && (!t.active || (t.quiet === 0 && e.provoked === 0) || (e.provoked === 0 && (d > def.sense.giveUpRange || distXZ(e.pos, e.home) > def.sense.leash)))) {
    e.mode = 'return';
    events.push({ type: 'enemyGiveUp', enemy: e.id });
    e.charge = e.missilesLeft = 0;
  }
  if (e.mode === 'return' && distXZ(e.pos, e.home) < 6) e.mode = 'idle';

  const legs = !def.parts.legs || alive(e, 'legs');
  const stuck = e.glitch.legs > 0;
  // どこかが冷えていると、動きも攻撃も遅くなる
  const cold = e.dull > 0 || PART_IDS.some((id) => e.chill[id] > 0);
  const speed = (legs ? def.move.speed : def.move.speedNoLegs) * (stuck ? arts.glitch.legSlow : 1) * (cold ? arts.temper.slow : 1);
  const turn = (legs ? def.move.turnRate : def.move.turnRateNoLegs) * (stuck ? arts.glitch.turnSlow : 1) * (cold ? arts.temper.turn : 1);
  let vx = 0;
  let vz = 0;
  let ram = false;

  if (e.mode === 'fight') {
    const nx = (t.pos.x - e.pos.x) / (d || 1);
    const nz = (t.pos.z - e.pos.z) / (d || 1);
    const chest = place(e, [0, 6, 0]);
    const aim = vec(t.pos.x, t.pos.y + t.height, t.pos.z);
    const sees = !blocked(world, chest, aim);
    e.hidden = sees ? 0 : e.hidden + dt;
    const armed = (!!def.attacks.shell && alive(e, 'armR')) || (!!def.attacks.missile && alive(e, 'armL')) || (!!def.special?.arm && alive(e, def.special.arm))
      || !!def.special?.arms?.split(' ').some((p) => alive(e, p as PartId));
    // 大きな敵は迂回せず、建物を踏み潰して進む
    const way = def.size === 'large' || (sees && armed) ? null : wayTo(world, e.pos, t.pos, def.radius * def.scale);
    const face = way && !sees && e.hidden < ruins.patience ? way : { x: nx, z: nz };
    e.yaw = turnToward(e.yaw, facing(e, def, Math.atan2(face.x, face.z)), turn * dt);
    e.strafeTime -= dt;
    if (e.strafeTime <= 0) {
      e.strafe = rng() < 0.5 ? -1 : 1;
      e.strafeTime = 1.6 + rng() * 2.4;
    }
    const { spread, spreadNoHead } = def.attacks;
    const f: Fight = {
      e, def, t, dt: cold ? dt * arts.temper.slow : dt, d, nx, nz, aim, rng, shoot, events,
      sees, armed, way, world,
      hurt: reach.hurt ?? (() => {}),
      zone: reach.zone ?? (() => {}),
      revive: reach.revive ?? (() => false),
      fallen: reach.fallen ?? (() => 0),
      shove: reach.shove ?? (() => {}),
      mates: reach.mates ?? (() => [e]),
      cue: (cue, pos, to, size) => events.push({ type: 'foe', enemy: e.id, cue, pos, to, size }),
      spread: !e.glitch.head && e.dull <= 0 && (!def.parts.head || alive(e, 'head')) ? spread : spreadNoHead,
    };
    ({ vx, vz } = steer(f, speed));
    ram = attack(f);
    if (!ram) bash(e, def, t, d, sees, armed, world, events);
  } else {
    // 帰り道と、見つかる前のうろつき
    const to = e.mode === 'return' ? e.home : e.goal;
    const pace = e.mode === 'return' ? speed : speed * 0.45;
    if (distXZ(e.pos, to) > 3) {
      const way = Math.atan2(to.x - e.pos.x, to.z - e.pos.z);
      e.yaw = turnToward(e.yaw, facing(e, def, way), turn * dt);
      // 前後の無い体は、向きを変えずに下がっても進める
      const s = def.move.twoFaced && Math.cos(way - e.yaw) < 0 ? -1 : 1;
      vx = Math.sin(e.yaw) * pace * s;
      vz = Math.cos(e.yaw) * pace * s;
    } else if (def.move.twoFaced) e.yaw = turnToward(e.yaw, facing(e, def, 0), turn * dt);
    e.goalWait -= dt;
    if (e.mode === 'idle' && e.goalWait <= 0) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * def.move.wander;
      e.goal = vec(e.home.x + Math.sin(a) * r, 0, e.home.z + Math.cos(a) * r);
      e.goalWait = 4 + rng() * 6 + (def.move.wander / speed) * 1.5;
    }
  }

  const { hover } = def.move;
  const f = damp(4, dt);
  e.vel.x += (vx - e.vel.x) * f;
  e.vel.z += (vz - e.vel.z) * f;
  e.pos.x += e.vel.x * dt;
  e.pos.z += (e.vel.z + (hover || e.mem.brace ? 0 : carryAt(world.belts, e.pos))) * dt;
  if (!hover) reelAlong(world, e.pos, dt);
  if (def.size === 'large' && e.mode === 'fight') {
    const r = def.radius * def.scale + 0.6;
    for (const b of world.blocks) if (Math.hypot(Math.max(0, Math.abs(e.pos.x - b.x) - b.hx), Math.max(0, Math.abs(e.pos.z - b.z) - b.hz)) < r) hitBlock(world, b, ruins.trample * dt, vec(b.x, 3, b.z), events);
  }
  if (hover) {
    // 低い建物は飛び越える
    e.alt += (hover - e.alt) * damp(1.6, dt);
    // 水の塊の中を泳ぐ敵は、壁に押し戻されない
    if (!e.mem.wet) collide(world, e.pos, e.vel, def.radius * def.scale, e.alt - 1);
    e.pos.y = e.alt;
  } else if (e.mem.pile) e.pos.y = e.mem.ground + e.mem.lift;
  else {
    collide(world, e.pos, e.vel, def.radius * def.scale);
    e.pos.y = floorAt(world, e.pos);
  }
  return { ram };
}

/** 近づけないとき、じゃまな建物に体当たりして崩す。屋根の上に逃げた相手も、これで落ちてくる */
function bash(e: Enemy, def: EnemyDef, t: EnemyTarget, d: number, sees: boolean, armed: boolean, world: World, events: GameEvent[]) {
  const high = t.pos.y - e.pos.y > 5;
  if (e.ramWait > 0 || (armed && sees) || !(high || e.hidden > ruins.patience) || d > ruins.blindRange) return;
  const wall = wallBetween(world, vec(e.pos.x, 1.5, e.pos.z), vec(t.pos.x, 1.5, t.pos.z));
  if (!wall || wall.t * d > def.radius * def.scale + 2.5) return;
  e.ramWait = def.attacks.ram.cooldown;
  events.push({ type: 'enemyRam', enemy: e.id });
  hitBlock(world, wall.block, def.attacks.ram.damage * e.power.damage * ruins.ram, vec(e.pos.x + (t.pos.x - e.pos.x) * wall.t, 4 * def.scale, e.pos.z + (t.pos.z - e.pos.z) * wall.t), events);
}

/** その場所での妨害の強さ（0〜1）。アンテナ（頭）を壊した敵は妨害しない */
export function jamAt(enemies: Enemy[], pos: Vec3): number {
  let level = 0;
  for (const e of enemies) {
    const { jam } = enemyDef(e);
    if (!jam || e.mode === 'dead' || !alive(e, 'head')) continue;
    level = Math.max(level, clamp((jam.radius - distXZ(e.pos, pos)) / jam.edge, 0, 1));
  }
  return level;
}

/** 敵どうしが重ならないように押し分ける */
export function separate(enemies: Enemy[]) {
  const live = enemies.filter((e) => e.mode !== 'dead' && !e.mem.pile);
  const size = live.map((e) => enemyDef(e).radius * enemyDef(e).scale);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      const min = (size[i] + size[j]) * 1.15;
      if (Math.abs(a.pos.x - b.pos.x) >= min || Math.abs(a.pos.z - b.pos.z) >= min) continue;
      const d = distXZ(a.pos, b.pos);
      if (d >= min || d < 1e-6) continue;
      const k = (min - d) / d / 2;
      const x = (b.pos.x - a.pos.x) * k;
      const z = (b.pos.z - a.pos.z) * k;
      a.pos.x -= x;
      a.pos.z -= z;
      b.pos.x += x;
      b.pos.z += z;
    }
  }
}

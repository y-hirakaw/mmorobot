import { choked, stepChoke } from './arms/choke';
import { stepHook, strikeOrThrow } from './arms/hook';
import { openNest, stepSwarm } from './arms/swarm';
import { stepThread, tie } from './arms/thread';
import { carryAt } from './belts';
import { createRide, stepRide, unseen, type Ride } from './ride';
import { reelAlong } from './foes/reeler';
import drops from '../data/drops.json';
import playerCfg from '../data/player.json';
import weightCfg from '../data/weight.json';
import weapons from '../data/weapons.json';
import { alert, alive, createEnemy, damagePart, enemyDef, PART_IDS, partPos, partRadius, rankOf, separate, stepEnemy, weakOf, type Enemy, type EnemyType, type PartId, type Power, type RankId } from './enemy';
import { gainExp } from './arts';
import { attune } from './ascend';
import ranks from '../data/ranks.json';
import { rankAt, recordFoe } from './atlas';
import { stamp, useOf } from './use';
import { knowWeak, absorb, afterMove, beforeMove, stepBlink, cast, burst, createCasting, enchantHit, landed, type Casting } from './cast';
import { deal, shotAttr } from './damage';
import type { GameEvent } from './events';
import ruins from '../data/ruins.json';
import { climb, grab, FOOT_RADIUS, nearMech, stepDown, stepFoot, type Foot } from './human';
import { createHeat, feelsHeat, hush, quiet, stepHeat, type Heat } from './heat';
import { berths, swapPilot } from './pilots';
import { bulky, cargoCount, createInventory, deriveStats, equipped, fits, itemDef, loseCargo, totalMass, townPlace, type Inventory, type ItemId, type Slot, type Stats } from './inventory';
import { grasp, send, stepGauge } from './gauge';
import { clearStars, firmness, gatherStars, stepMikaboshi, type Mikaboshi } from './mikaboshi';
import { paceUp, played, stepKanade, type Kanade } from './kanade';
import { lapGain, mayLap, nextLap } from './streak';
import { guideFoes, stepGuide } from './guide';
import { crateAhead, crateAt, crateKey, crateLoot, isCrate } from './crates';
import { createSwings, mayUse, startSwing, stepSwings, type Swing } from './melee';
import { emptyInput, type Input } from './input';
import { dropFromKill, dropFromPart, stepLoot, type Loot, type LootContent } from './loot';
import { clamp, dist, distXZ, lerp, makeRng, toWorld, vec, type Vec3 } from './math';
import { createPlayer, spend, stepPlayer, type Player } from './player';
import { liftUnder, shut, stepPlates } from './plates';
import { leadPoint, sweepSphere, velocityTo, type Shot } from './shots';
import { choose, createLock, enemyBeside, nextPart, partInDirection, turnAbout, updateLock, type Lock } from './targeting';
import { addSupply, QUICK_IDS, SUPPLY_IDS, supplyDef, useSupply, type SupplyId } from './supplies';
import { BOUTS, setDuel, stepDuel, taleAt, tower, type Duel, type TaleId } from './story';
import { blocked, createWorld, isLair, doorOf, towerDoor, roofAt, SHOP_IDS, type ShopId, floorAt, mapDef, patternsOf, sameDungeon, PORTAL_HOLD, PORTAL_RADIUS, SITE_RADIUS, type MapId, type World, hitBlock, wallBetween } from './world';

/** 少しあとに爆発する場所 */
export interface Zone { id: number; pos: Vec3; radius: number; left: number; time: number; damage: number }

export interface Game {
  zones: Zone[];
  world: World;
  player: Player;
  enemies: Enemy[];
  /** 熱に反応する土地での、自機の熱 */
  heat: Heat;
  ride: Ride;
  /** 水刃銃が当て続けている部位と、切り込みの深さ（0〜1）、途切れてからの秒数 */
  bore: { enemy: number; part: PartId; deep: number; idle: number } | null;
  /** すぼめ散弾の、銃口の閉じ具合（0〜1） */
  tight: number;
  shots: Shot[];
  lock: Lock;
  wait: { armR: number; armL: number };
  nextShot: number;
  inv: Inventory;
  stats: Stats;
  loot: Loot[];
  nextLoot: number;
  map: MapId;
  /** このコマの最後に移る先 */
  leaving: Inventory['place'] | null;
  /** 移動ポイントから一度離れるまで、続けて移動しないようにする */
  /** 街で機体を降りている間だけある。その間、player は歩いている人を指す */
  foot: Foot | null;
  portalReady: boolean;
  /** 移動ポイントの中に立ち続けた秒数 */
  gateStay: number;
  drone: { left: number };
  casting: Casting;
  /** 消耗品を続けて使えるまでの残り秒数 */
  supplyWait: Partial<Record<SupplyId, number>>;
  swing: Record<'armR' | 'armL', Swing>;
  /** 話の中の戦い */
  duel: Duel | null;
  /** カナデの調子と残像。カナデのほかは null */
  kanade: Kanade | null;
  /** ミカボシの星と、途中の技。ミカボシのほかは null */
  mikaboshi: Mikaboshi | null;
  /** 試しのページ用。場所に入ったあとの置き直しと、大破したとき街の代わりに戻る所 */
  stage: { set: (g: Game) => void; home: Inventory['place'] } | null;
  rng: () => number;
}

export function createGame(seed = 1, inv = createInventory()): Game {
  const stats = deriveStats(inv);
  const g: Game = {
    inv,
    stats,
    loot: [],
    nextLoot: 1,
    map: inv.place.map,
    leaving: null,
    foot: null,
    portalReady: false,
    gateStay: 0,
    drone: { left: 0 },
    world: { radius: 0, blocks: [] },
    player: createPlayer(stats.maxHp, stats.speed, stats.energy),
    enemies: [],
    heat: createHeat(),
    ride: createRide(),
    bore: null,
    tight: 0,
    shots: [],
    zones: [],
    lock: createLock(stats.lock),
    wait: { armR: 0, armL: 0 },
    nextShot: 1,
    casting: createCasting(),
    supplyWait: {},
    swing: createSwings(),
    duel: null,
    kanade: null,
    mikaboshi: null,
    stage: null,
    rng: makeRng(seed),
  };
  enter(g, inv.place);
  return g;
}

/** ダンジョンの形。now がそのダンジョンの形ならそのまま、違えば（外から来た、もう無い形の保存）選び直す */
function pickPattern(g: Game, map: MapId, now?: string): string | undefined {
  const names = patternsOf(map);
  // 形の無い土地では乱数を引かない。引くと、その先の抽選がすべてずれる
  if (!names.length) return undefined;
  return now && names.includes(now) ? now : names[Math.floor(g.rng() * names.length)];
}

/** 場所を切り替える。敵と落ちている物はその場所のものに入れ替わる */
function enter(g: Game, place: Inventory['place']) {
  const [x, z, yaw] = place.at;
  // 主を倒したことは、同じダンジョンの中を行き来する間だけ覚えておく
  const stay = sameDungeon(place.map, g.map);
  const { pattern: asked, opened: broken, laps: run, felled: beat, ...spot } = place;
  const felled = beat ?? (stay && !!g.inv.place.felled);
  const laps = run ?? (stay ? g.inv.place.laps : undefined);
  const opened = broken ?? (stay ? g.inv.place.opened : undefined);
  const pattern = pickPattern(g, place.map, asked ?? (stay ? g.inv.place.pattern : undefined));
  g.inv.place = { ...spot, ...(felled ? { felled } : {}), ...(pattern ? { pattern } : {}), ...(opened?.length ? { opened } : {}), ...(laps ? { laps } : {}) };
  g.map = place.map;
  g.world = createWorld(place.map, pattern);
  if (opened) g.world.blocks = g.world.blocks.filter((b) => !isCrate(b) || !opened.includes(crateKey(place.map, b)));
  g.enemies = guideFoes(g.inv, place.map, placeEnemies(place.map, pattern));
  if (felled) for (const e of g.enemies) if (e.once || g.enemies.some((k) => k.once && k.id === e.nest)) Object.assign(e, { mode: 'dead', respawn: Infinity });
  g.heat = createHeat();
  if (feelsHeat(g)) hush(g);
  g.duel = setDuel(g.inv, place.map, g.enemies, place.at, g.world);
  g.shots = [];
  g.zones = [];
  g.swing = createSwings();
  g.casting = { ...createCasting(), wait: g.casting.wait };
  attune(g);
  clearStars(g);
  g.loot = [];
  g.lock = { ...createLock(g.stats.lock), enabled: g.lock.enabled };
  g.foot = null;
  g.portalReady = false;
  g.gateStay = 0;
  const p = g.player;
  p.pos = vec(x, 0, z);
  p.vel = vec();
  p.yaw = yaw;
  p.pitch = 0;
  // 話の始まる所が決まっていれば、どこから来てもそこに立つ
  if (g.duel) Object.assign(p, { pos: vec(g.duel.at.x, 0, g.duel.at.z), yaw: g.duel.at.yaw });
  g.stage?.set(g);
}

/** もう1周する */
export function lapAgain(g: Game) {
  if (mayLap(g.inv)) g.leaving = nextLap(g.inv);
}

/** 案内つきで始める。練習相手のいる場所に立たせる */
export const startAt = (g: Game, place: Inventory['place']) => enter(g, place);

export type Action =
  | { do: 'build'; cost: number; ok: boolean }
  | { do: 'home' }
  /** 主を倒した部屋から、入口へ戻ってもう1周する */
  | { do: 'again' }
  /** 収納に入らない部品を手で抱える、抱えた物を下ろす */
  | { do: 'carry'; loot: number; item: ItemId; big: boolean }
  | { do: 'putDown'; item: ItemId }
  /** 街で待っている乗り手と交代する */
  | { do: 'swap'; slot: number; name: string }
  /** 街で機体を降りる、停めた機体に乗る */
  | { do: 'getOff' }
  | { do: 'getOn' }
  /** 街の施設に入る */
  | { do: 'enter'; shop: ShopId }
  /** 塔で話を始める */
  | { do: 'story'; id: TaleId }
  | { do: 'warp'; map: MapId };

/** いまの立ち位置でできること。画面のボタンになる */
export function actions(g: Game): Action[] {
  if (g.player.down > 0 || g.duel || g.stage) return [];
  if (g.foot?.hang) return [];
  if (g.world.safe) {
    const { pos } = g.player;
    const { reach } = mapDef('town').berth!;
    const next = berths(g.inv).filter((b) => !b.out).map((b) => ({ b, d: Math.hypot(b.x - pos.x, b.z - pos.z) })).filter((k) => k.d < reach).sort((a, b) => a.d - b.d)[0]?.b;
    const shop = SHOP_IDS.map((id) => ({ id, d: Math.hypot(doorOf(id).x - pos.x, doorOf(id).z - pos.z) })).filter((k) => k.d < mapDef('town').reach!).sort((a, b) => a.d - b.d)[0]?.id;
    const door = towerDoor();
    const hub = mapDef('town').hub!;
    const sites = Math.hypot(hub.x - pos.x, hub.z - pos.z) <= SITE_RADIUS ? g.inv.sites : [];
    const tale = Math.hypot(door.x - pos.x, door.z - pos.z) < tower.reach;
    return [...(tale ? [{ do: 'story' as const, id: taleAt(g.inv) }] : []), ...(shop ? [{ do: 'enter' as const, shop }] : []), ...(next ? [{ do: 'swap' as const, slot: next.slot, name: next.pilot.name }] : []), ...(g.foot ? (nearMech(g.player, g.foot) ? [{ do: 'getOn' as const }] : []) : [...sites.map((map) => ({ do: 'warp' as const, map })), ...(g.player.grounded ? [{ do: 'getOff' as const }] : [])])];
  }
  const { site } = g.world;
  const { cargo } = g.inv;
  // 主を倒した部屋からは、そのまま帰れる
  const out: Action[] = g.enemies.some((e) => e.once && e.mode === 'dead') ? [{ do: 'home' }, ...(mayLap(g.inv) ? [{ do: 'again' as const }] : [])] : [];
  if (site && Math.hypot(g.player.pos.x - site.x, g.player.pos.z - site.z) <= SITE_RADIUS) {
    out.push(g.inv.sites.includes(g.map) ? { do: 'home' } : { do: 'build', cost: site.cost, ok: g.inv.money >= site.cost });
  }
  if (cargo.hand) out.push({ do: 'putDown', item: cargo.hand.item });
  else {
    const near = g.loot.filter((l) => l.kind === 'part' && !fits(l.part, cargo, g.stats.capacity)).map((l) => ({ l, d: distXZ(l.pos, g.player.pos) })).filter((k) => k.d < drops.pickRange * 1.6).sort((a, b) => a.d - b.d)[0]?.l;
    if (near?.kind === 'part') out.push({ do: 'carry', loot: near.id, item: near.part.item, big: bulky(near.part) });
  }
  return out;
}

export function act(g: Game, a: Action): GameEvent[] {
  const now = actions(g).find((k) => k.do === a.do && (k.do !== 'warp' || a.do !== 'warp' || k.map === a.map));
  if (!now) return [];
  if (now.do === 'swap') return swapPilot(g.inv, now.slot) ? [{ type: 'swap', slot: now.slot }] : [];
  if (now.do === 'story') return [{ type: 'story', id: now.id }];
  if (now.do === 'enter') return [{ type: 'enterShop', shop: now.shop }];
  if (now.do === 'getOff') {
    g.foot = stepDown(g.player);
    return [{ type: 'foot', on: true }];
  }
  if (now.do === 'getOn') {
    grab(g.player, g.foot!);
    return [{ type: 'climb' }];
  }
  if (now.do === 'again') return [{ type: 'lapAsk', next: lapGain(g.inv).next, left: g.loot.filter((l) => l.kind !== 'mat').length }];
  if (now.do === 'home') g.leaving = townPlace();
  if (now.do === 'warp') {
    const site = mapDef(now.map).site!;
    g.leaving = { map: now.map, at: [site.x, site.z, 0] };
  }
  if (now.do === 'carry') {
    const l = g.loot.find((k) => k.id === now.loot);
    if (l?.kind !== 'part') return [];
    g.loot = g.loot.filter((k) => k !== l);
    g.inv.cargo.hand = l.part;
    return [{ type: 'pickup', loot: l }, { type: 'carry', item: l.part.item }];
  }
  if (now.do === 'putDown') {
    const events: GameEvent[] = [{ type: 'carry', item: null }];
    const part = g.inv.cargo.hand!;
    g.inv.cargo.hand = null;
    scatter(g, g.player.pos, [{ kind: 'part', part }], events);
    return events;
  }
  if (now.do === 'build' && now.ok) {
    g.inv.money -= now.cost;
    g.inv.sites.push(g.map);
    return [{ type: 'built', map: g.map }];
  }
  return [];
}

/** 天井や、町を覆う幕を突き抜けない */
function underRoof(g: Game) {
  const { pos, vel } = g.player;
  const top = roofAt(g.world, Math.hypot(pos.x, pos.z)) - playerCfg.bodyHeight * 2.2;
  if (pos.y <= top) return;
  pos.y = top;
  vel.y = Math.min(0, vel.y);
}

/** 街で待っている機体を、すり抜けない */
function keepOff(g: Game) {
  const { pos } = g.player;
  const r = mapDef('town').berth!.size + (g.foot ? FOOT_RADIUS : playerCfg.radius);
  for (const b of berths(g.inv)) {
    const d = Math.hypot(pos.x - b.x, pos.z - b.z);
    if (b.out || d >= r || d < 0.01 || Math.abs(pos.y - b.y) > 8) continue;
    pos.x = b.x + ((pos.x - b.x) / d) * r;
    pos.z = b.z + ((pos.z - b.z) / d) * r;
  }
}

/** 所持品の無線ドローンの数 */
export const dronesLeft = (g: Game) => g.inv.cargo.supplies.drone ?? 0;
/** 無線ドローンを1機飛ばす。有線は飛ばさなくても常に使える */
export function launchDrone(g: Game): boolean {
  if (g.stats.wired || g.drone.left > 0 || !dronesLeft(g) || g.world.safe) return false;
  addSupply(g.inv.cargo.supplies, 'drone', -1);
  g.drone.left = supplyDef('drone').flight!;
  return true;
}
export const droneOn = (g: Game) => !g.world.safe && (g.stats.wired || g.drone.left > 0);

/** 装備を変えたあとに呼び、数値へ反映する */
export function applyLoadout(g: Game) {
  g.stats = deriveStats(g.inv);
  const { player: p, stats } = g;
  p.hp = Math.min(stats.maxHp, (p.hp / p.maxHp) * stats.maxHp);
  p.maxHp = stats.maxHp;
  p.speed = stats.speed;
  p.maxEnergy = stats.energy;
  p.energy = Math.min(p.energy, p.maxEnergy);
  g.lock.range = stats.lock;
  p.lost = [];
}

function scatter(g: Game, at: Vec3, list: LootContent[], events: GameEvent[]) {
  for (const c of list) {
    const a = g.rng() * Math.PI * 2;
    const r = 1.5 + g.rng() * 4;
    const pos = vec(at.x + Math.sin(a) * r, 0, at.z + Math.cos(a) * r);
    pos.y = floorAt(g.world, vec(pos.x, at.y, pos.z));
    const loot: Loot = { ...c, id: g.nextLoot++, pos, life: drops.life };
    g.loot.push(loot);
    events.push({ type: 'loot', loot });
  }
}

/** 爆発。狙った敵を除き、胴体へ距離に応じたダメージを与える */
function explode(g: Game, pos: Vec3, radius: number, damage: number, except: number | null, events: GameEvent[], arm?: Shot['arm']) {
  events.push({ type: 'blast', pos, radius, arm });
  for (const b of g.world.blocks) {
    if (Math.hypot(Math.max(0, Math.abs(pos.x - b.x) - b.hx), Math.max(0, Math.abs(pos.z - b.z) - b.hz)) < radius) hitBlock(g.world, b, damage * ruins.player, pos, events);
  }
  for (const e of g.enemies) {
    if (e.mode === 'dead' || e.arrive > 0 || e.id === except) continue;
    const c = partPos(e, 'core');
    const d = dist(pos, c) - partRadius(e, 'core');
    if (d >= radius) continue;
    alert(e, events);
    deal(g, e, 'core', damage * lerp(1, 0.4, clamp(d / radius, 0, 1)), 'blast', vec(0, 1, 0), events);
  }
}

/** 階級の分だけ、強さと経験を増やす */
function ranked(p: Power, rank?: RankId): Power {
  if (!rank) return p;
  const r = ranks[rank];
  return { ...p, rank, hp: p.hp * r.hp, damage: p.damage * r.damage, exp: (p.exp ?? p.hp) * r.exp };
}
/** 群れは中心の周りに輪になるように並べる */
function placeEnemies(map: MapId, pattern?: string): Enemy[] {
  const { groups, power: base, kin: of } = mapDef(map, pattern);
  const power = { ...base, land: map, ...(of ? { kin: of } : {}) };
  const list: Enemy[] = [];
  groups.forEach((g, group) => {
    const ring = (type: string, count: number, near: number) => Array.from({ length: count }, (_, i) => {
      // 持ち場の機械は、前後に重なって1つに見えないよう、斜めにずらす
      const a = (i / count) * Math.PI * 2 + (g.stay ? 0.9 : 0);
      const r = count > 1 || near > 5 ? near + (i % 2) * 4 : 0;
      const e = createEnemy(list.length, type as EnemyType, g.x + Math.sin(a) * r, g.z + Math.cos(a) * r, group, type === g.type ? ranked(g.make ? { ...power, make: g.make } : power, rankAt(g, i)) : power);
      list.push(e);
      return e;
    });
    const [mother] = ring(g.type, g.count, g.count > 1 ? 5 : 0);
    if (g.once) mother.once = true;
    // 母機が連れて歩く仲間は、母機の外側に並べる
    if (g.brood) for (const e of ring(g.brood.type, g.brood.count, 14)) e.nest = mother.id;
  });
  return list;
}

const eye = (p: Player): Vec3 => vec(p.pos.x, p.pos.y + playerCfg.eyeHeight, p.pos.z);

export function stepGame(g: Game, raw: Input, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  // 話している間は、何も進めない
  if (g.duel && g.duel.phase !== 'fight') {
    if (g.duel.phase === 'meet') {
      g.duel.phase = 'talk';
      events.push({ type: 'story', id: BOUTS[g.duel.bout].tale });
    }
    return events;
  }
  const p = g.player;
  const down = p.down > 0;
  const input = down ? emptyInput() : g.foot ? { ...raw, fire: false, art: -1, supply: -1, pick: null, side: 0 } : g.world.safe ? { ...raw, fire: false } : raw;

  if (input.about && !g.foot) {
    turnAbout(g.lock, p, g.enemies, g.world);
    events.push({ type: 'about' });
  }
  const picked = input.pick && g.enemies.find((e) => e.id === input.pick!.enemy && e.mode !== 'dead');
  const beside = input.side ? enemyBeside(p, g.enemies.find((e) => e.id === g.lock.enemy) ?? null, g.enemies, g.world, input.side, g.lock.range) : null;
  if (picked || beside) choose(g.lock, p, (picked || beside)!, picked ? input.pick!.part : null);
  // 照準
  let target = updateLock(g.lock, p, g.enemies, g.world, input.lock, dt);
  if (target && input.partStep) g.lock.part = nextPart(target, g.lock.part, input.partStep);
  if (target && (input.partX || input.partY)) {
    g.lock.part = partInDirection(p, target, g.lock.part, input.partX, input.partY);
  }
  let aim = null;
  // 狙う敵が居ないか、壁の向こうなら、撃つと前にある箱へ向く
  const box = input.fire && !g.foot && (!target || (blocked(g.world, eye(p), partPos(target, 'core')) && !shut(g.world, p.pos, target))) ? crateAhead(g) : null;
  if (target || box) {
    const from = eye(p);
    const to = box ? crateAt(box) : partPos(target!, g.lock.part);
    aim = { yaw: Math.atan2(to.x - from.x, to.z - from.z), pitch: Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z)) };
  }

  p.mass = totalMass(g.stats, g.inv.cargo) - p.lost.reduce((v, k) => v + (worn(g, k)?.weight ?? 0), 0);
  stepBlink(g, input, dt, events);
  const art = g.inv.arts.set[input.art];
  if (art && !cast(g, art, events)) events.push({ type: 'castFail' });
  for (const id of SUPPLY_IDS) g.supplyWait[id] = Math.max(0, (g.supplyWait[id] ?? 0) - dt);
  const supply = QUICK_IDS[input.supply];
  if (supply && !useSupply(g, supply, events)) events.push({ type: 'castFail' });
  stepRide(g, input, dt, events);
  beforeMove(g, dt);
  if (g.foot) {
    if (stepFoot(p, g.foot, input, dt, g.world)) {
      climb(p, g.foot);
      g.foot = null;
      events.push({ type: 'foot', on: false });
    }
  }
  else stepPlayer(p, input, dt, g.world, events, aim);
  // 動く床は、立っている機体をそのまま運ぶ
  if (p.grounded) {
    p.pos.z += carryAt(g.world.belts, p.pos) * dt;
    reelAlong(g.world, p.pos, dt);
  }
  underRoof(g);
  if (g.world.safe) keepOff(g);
  afterMove(g, dt, events);
  if (down) {
    p.down -= dt;
    if (p.down <= 0) {
      Object.assign(p, createPlayer(g.stats.maxHp, g.stats.speed, g.stats.energy));
      g.leaving = g.stage?.home ?? townPlace();
      events.push({ type: 'playerSpawn' });
    }
  }

  // 街では修理される
  if (g.world.safe) {
    p.hp = Math.min(p.maxHp, p.hp + playerCfg.baseRepair * dt);
    if (p.hp === p.maxHp && p.lost.length) {
      p.lost = [];
      events.push({ type: 'repaired' });
    }
  }
  // 街に居る間は、残り時間を減らさない。切れたら、持っている次の1機へ自動で替わる
  if (g.drone.left > 0 && !g.world.safe) {
    g.drone.left = Math.max(0, g.drone.left - dt);
    if (!g.drone.left) events.push({ type: 'droneDone', next: launchDrone(g), left: dronesLeft(g) });
  }

  stepSwings(g, target, dt, events);
  stepHook(g, dt, events);
  stepChoke(g, dt);
  stepKanade(g, dt, events);
  stepMikaboshi(g, dt, events);

  // 自機の射撃
  for (const arm of ['armR', 'armL'] as const) {
    const w = g.stats[arm];
    g.wait[arm] = Math.max(input.fire ? -dt : 0, g.wait[arm] - dt * (g.casting.volley?.rate ?? 1) * paceUp(g));
    // 左手がふさがっていると、左腕の武器は撃てない
    if (!input.fire || g.wait[arm] > 0 || (arm === 'armL' && g.inv.cargo.hand) || !mayUse(g, arm)) continue;
    if (w.hook) {
      if (strikeOrThrow(g, w, target, box, input.moveY, events)) g.wait[arm] += w.interval;
      continue;
    }
    if (w.melee) {
      // 間合いの外では振らない。もう片方の腕はそのまま撃てる
      if (startSwing(g, arm, box ? null : target, input.moveY, events)) g.wait[arm] += w.interval + (g.swing[arm].tired ? w.melee.great!.slow : 0);
      continue;
    }
    if (w.plate) {
      if (liftUnder(g, w.plate, w.damage, target, events)) g.wait[arm] += w.interval;
      continue;
    }
    if (w.grasp || w.frame) {
      if (w.frame) send(g, w.frame, w.damage, target, events);
      if (w.frame || grasp(g, w.grasp!, w.damage, target, events)) g.wait[arm] += w.interval;
      continue;
    }
    g.wait[arm] += w.interval;
    if (w.swarm) {
      openNest(g, w, box ? null : target, box ? crateAt(box) : null);
      events.push({ type: 'fire', arm, kind: w.kind });
      continue;
    }
    const [mx, my, mz] = weapons.muzzle[arm];
    const from = toWorld(p.pos, p.yaw, vec(mx, my + Math.sin(p.pitch) * mz, mz * Math.cos(p.pitch)));
    const to = box
      ? crateAt(box)
      : target
      ? leadPoint(from, partPos(target, g.lock.part), target.vel, w.speed)
      : toWorld(eye(p), p.yaw, vec(0, Math.sin(p.pitch) * 150, Math.cos(p.pitch) * 150));
    const { pellets = 1 } = w;
    const { spread, life } = choked(w, g.tight);
    const use = useOf(g, w.tally);
    for (let i = 0; i < pellets; i++) g.shots.push({
      id: g.nextShot++, kind: w.kind, arm, blast: w.blast, pos: from, vel: velocityTo(from, to, w.speed, spread, g.rng),
      life, damage: w.damage, homing: w.homing, size: w.size, attr: w.attr, use,
      aim: target && !box ? { enemy: target.id, part: g.lock.part } : null,
    });
    // 重い一発ほど反動で押し戻され、軽い機体ほど大きく下がる
    if (arm === 'armL') push(p, vec(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), weightCfg.recoil * Math.sqrt((w.damage * pellets) / weapons.heavyDamage));
    events.push({ type: 'fire', arm, kind: w.kind });
  }

  stepSwarm(g, dt, events);

  // 敵
  const seen = { pos: p.pos, vel: p.vel, height: playerCfg.bodyHeight, active: p.down <= 0, quiet: unseen(g) ? 0 : quiet(g) };
  for (const e of g.enemies) {
    // 母機のいる仲間は、ひとりでには出直さない
    if (e.nest !== undefined && e.mode === 'dead') e.respawn = Math.max(e.respawn, 1);
    const same = (type: EnemyType) => g.enemies.filter((m) => m.group === e.group && m.type === type && m.mode === 'dead' && m.mem.gone !== 1);
    const { ram } = stepEnemy(e, seen, dt, g.world, g.rng, (s) => g.shots.push({ ...s, id: g.nextShot++ }), events, {
      hurt: (damage, dir, blast) => hurt(g, damage * e.power.damage, dir, events, blast),
      zone: (pos, radius, time, damage) => g.zones.push({ id: g.nextShot++, pos: { ...pos }, radius, left: time, time, damage: damage * e.power.damage }),
      revive: (type, pos) => {
        const [k] = same(type);
        if (!k) return false;
        const { home } = k;
        Object.assign(k, createEnemy(k.id, k.type, pos.x, pos.z, k.group, k.power), { home, mode: 'fight', provoked: ruins.grudge, fresh: 1, air: Math.max(0, pos.y - floorAt(g.world, vec(pos.x, 0, pos.z))) });
        events.push({ type: 'enemySpawn', enemy: k.id });
        return true;
      },
      fallen: (type) => same(type).length,
      shove: (v) => toss(p, v),
      mates: () => g.enemies.filter((m) => m.group === e.group && m.type === e.type && m.mode !== 'dead'),
    });
    if (ram) hurt(g, enemyDef(e).attacks.ram.damage * e.power.damage, vec(Math.sin(e.yaw), 0, Math.cos(e.yaw)), events);
  }

  separate(g.enemies);
  stepGauge(g, dt, events);
  stepPlates(g, dt, events, (damage, dir) => hurt(g, damage, dir, events), (v) => toss(p, v));

  g.zones = g.zones.filter((z) => {
    if ((z.left -= dt) > 0) return true;
    events.push({ type: 'blast', pos: { ...z.pos }, radius: z.radius });
    for (const b of g.world.blocks) if (Math.hypot(Math.max(0, Math.abs(z.pos.x - b.x) - b.hx), Math.max(0, Math.abs(z.pos.z - b.z) - b.hz)) < z.radius) hitBlock(g.world, b, z.damage * ruins.shell, z.pos, events);
    const d = distXZ(z.pos, p.pos);
    if (d < z.radius && Math.abs(p.pos.y - z.pos.y) < z.radius * 0.7) hurt(g, z.damage * (1 - 0.4 * (d / z.radius)), vec((p.pos.x - z.pos.x) / (d || 1), 0, (p.pos.z - z.pos.z) / (d || 1)), events, true);
    return false;
  });

  // 弾
  g.shots = g.shots.filter((s) => stepShot(g, s, dt, events));
  g.loot = stepLoot(g.loot, p, g.inv, g.stats.capacity, dt, events);

  if (g.bore && (g.bore.idle += dt) > 0.6) g.bore = null;
  stepHeat(g, dt, events);
  stepThread(g, dt, events);
  // events は途中で増えるので、数を先に決めずに回す
  for (const e of events) {
    if (e.type === 'enemyAlert') {
      const { group } = g.enemies[e.enemy];
      for (const k of g.enemies) if (k.group === group) alert(k, events);
    } else if (e.type === 'blockDown') {
      // 屋根に載っていた物も一緒に落ちる
      const { block: b } = e;
      for (const l of g.loot) if (Math.abs(l.pos.x - b.x) < b.hx && Math.abs(l.pos.z - b.z) < b.hz) l.pos.y = 0;
      if (isCrate(b)) {
        g.inv.place.opened = [...(g.inv.place.opened ?? []), crateKey(g.map, b)];
        scatter(g, vec(b.x, 0, b.z), crateLoot(mapDef(g.map, g.inv.place.pattern), g.inv, g.rng), events);
      }
    } else if (e.type === 'enemyLand') {
      landed(g, e, events);
    } else if (e.type === 'partBreak') {
      scatter(g, e.pos, dropFromPart(g.enemies[e.enemy], e.part, g.inv, g.rng, mapDef(g.map).power.roll + (rankOf(g.enemies[e.enemy])?.roll ?? 0)), events);
    } else if (e.type === 'enemyDown') {
      const enemy = g.enemies[e.enemy];
      // 試しの土地は地図に載せないので、落とし物が載ったとも知らせない
      if (!mapDef(g.map).trial && recordFoe(g.inv, enemy)) events.push({ type: 'foeKnown', enemy: enemy.id });
      if (enemy.once) {
        enemy.respawn = Infinity;
        g.inv.place.felled = true;
        // 主が止まると、送り出された仲間も止まる
        for (const k of g.enemies) if (k.nest === enemy.id && k.mode !== 'dead') damagePart(k, 'core', Infinity, vec(0, 1, 0), events);
        events.push({ type: 'cleared', map: g.map });
      }
      if (gainExp(g.inv.arts, enemyDef(enemy).exp * (enemy.power.exp ?? enemy.power.hp))) {
        // 魔導力が上がるので、その場で効くように計算し直す
        g.stats = deriveStats(g.inv);
        events.push({ type: 'levelUp', level: g.inv.arts.level });
      }
      if (p.down <= 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * enemyDef(enemy).repair);
      scatter(g, e.pos, dropFromKill(enemy, g.inv, g.rng), events);
      if (enemy.stored * enemy.burst >= 1) burst(g, enemy, vec(e.pos.x, e.pos.y, e.pos.z), enemy.stored * enemy.burst, events);
      enemy.stored = 0;
      if (g.stats.chain) explode(g, e.pos, g.stats.chain.radius, g.stats.chain.damage, enemy.id, events);
    } else if (e.type === 'playerDown' && cargoCount(g.inv.cargo) > 0) {
      events.push({ type: 'cargoLost', cargo: loseCargo(g.inv, g.rng) });
    }
  }

  gatherStars(g, events);
  events.push(...learnWeak(g, events));
  stepDuel(g, dt, events);
  stepGuide(g, events, (part, near) => scatter(g, near.pos, [{ kind: 'part', part }], events));

  // 移動ポイントに入ると、つながった場所へ移る
  // 歩いている間は、外へ出られない
  const gate = g.foot ? undefined : g.world.portals?.find((k) => Math.hypot(p.pos.x - k.x, p.pos.z - k.z) < PORTAL_RADIUS);
  g.gateStay = gate ? g.gateStay + dt : 0;
  // 主と戦う間は、避けた拍子に部屋を出てしまわないよう、しばらく立ち止まったときだけ移る
  const hold = g.enemies.some((e) => e.once && e.mode === 'fight') ? PORTAL_HOLD : 0;
  if (g.duel) g.portalReady = false;
  else if (!gate) g.portalReady = true;
  else if (g.portalReady && p.down <= 0 && g.gateStay >= hold) {
    const to = { map: gate.to, at: gate.at };
    // 主の部屋と、とても強い土地へは、確かめてから入る。断ったら、輪を出て入り直すまで聞かない
    const deadly = !!g.world.safe && !!mapDef(gate.to).deadly;
    if (deadly || (isLair(gate.to) && !g.inv.place.felled)) {
      g.portalReady = false;
      events.push({ type: 'gateAsk', to, deadly });
    } else g.leaving = to;
  }
  if (g.leaving) {
    enter(g, g.leaving);
    g.leaving = null;
    events.push({ type: 'travel', map: g.map });
  }
  return events;
}

/** 弱点を突いた攻撃があれば、その種類の弱点として覚える。初めての分を返す */
export function learnWeak(g: Game, events: GameEvent[]): GameEvent[] {
  const out: GameEvent[] = [];
  for (const e of events) {
    if (e.type !== 'damage' || e.amount <= 0) continue;
    const enemy = g.enemies[e.enemy];
    if (weakOf(enemy.type).includes(e.attr)) knowWeak(g, enemy, e.attr, out);
  }
  return out;
}

/** 弾を1コマ進める。消えるときは false */
function stepShot(g: Game, s: Shot, dt: number, events: GameEvent[]): boolean {
  const p = g.player;
  const body = vec(p.pos.x, p.pos.y + playerCfg.bodyHeight, p.pos.z);
  s.life -= dt;
  if (s.homing > 0 && s.arm) {
    const e = g.enemies.find((k) => k.id === s.aim?.enemy);
    if (s.spot) steer(s, s.spot, dt);
    else if (s.aim && e && e.mode !== 'dead') steer(s, partPos(e, alive(e, s.aim.part) ? s.aim.part : 'core'), dt);
  } else if (s.homing > 0 && p.down <= 0) {
    steer(s, body, dt);
  }
  const a = s.pos;
  const b = vec(a.x + s.vel.x * dt, a.y + s.vel.y * dt, a.z + s.vel.z * dt);
  const speed = Math.hypot(s.vel.x, s.vel.y, s.vel.z);
  const dir = vec(s.vel.x / speed, s.vel.y / speed, s.vel.z / speed);
  const at = (t: number) => vec(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

  if (s.arm) {
    let hit: { e: Enemy; part: PartId; t: number } | null = null;
    for (const e of g.enemies) {
      if (e.mode === 'dead') continue;
      for (const part of PART_IDS) {
        if (!alive(e, part) || e.arrive > 0) continue;
        // 狙った部位は当たりを広く、ほかは少し狭くして、狙いどおりに削れるようにする
        const aimed = s.aim?.enemy === e.id && s.aim.part === part;
        const r = partRadius(e, part) * (aimed ? weapons.aimedHitScale : 0.8);
        const t = sweepSphere(a, b, partPos(e, part), r);
        if (t !== null && (!hit || t < hit.t)) hit = { e, part, t };
      }
    }
    if (hit && !blocked(g.world, a, at(hit.t))) {
      const from = events.length;
      events.push({ type: 'hit', enemy: hit.e.id, part: hit.part, heavy: s.damage >= weapons.heavyDamage, damage: s.damage, pos: at(hit.t), dir, arm: s.arm });
      alert(hit.e, events);
      deal(g, hit.e, hit.part, s.damage * (s.arm === 'art' ? 1 : bore(g, s.arm, hit.e.id, hit.part)), shotAttr(s), dir, events, at(hit.t));
      if (s.arm !== 'art') enchantHit(g, hit.e, hit.part, s.arm, 1 / (g.stats[s.arm].pellets ?? 1), events);
      const { thread } = s.arm === 'art' ? { thread: undefined } : g.stats[s.arm];
      if (thread) tie(g, hit.e, hit.part, thread, events);
      if (s.blast > 0) explode(g, at(hit.t), s.blast, s.damage * weapons.blastRate, hit.e.id, events, s.arm);
      stamp(events, from, s.use);
      if (s.salvo) played(g, 'salvo', events, from, s.salvo.share);
      else if (s.arm !== 'art') played(g, s.arm, events, from);
      return false;
    }
  } else if (p.down <= 0) {
    const t = sweepSphere(a, b, body, playerCfg.hitRadius + (s.size - 1) * 0.5);
    if (t !== null && !blocked(g.world, a, at(t))) {
      events.push({ type: 'spark', pos: at(t), kind: s.kind });
      hurt(g, s.damage, dir, events, s.kind === 'missile');
      return false;
    }
  }
  const wall = wallBetween(g.world, a, b);
  if (b.y <= 0 || wall) {
    const t = wall ? wall.t : a.y > 0 ? a.y / (a.y - b.y) : 0;
    events.push({ type: 'spark', pos: at(t), kind: s.kind, arm: s.arm });
    if (wall) hitBlock(g.world, wall.block, s.damage * (s.arm ? ruins.player : s.kind === 'missile' ? ruins.missile : ruins.shell), at(t), events);
    const from = events.length;
    if (s.blast > 0) explode(g, at(t), s.blast, s.damage * weapons.blastRate, null, events, s.arm);
    stamp(events, from, s.use);
    return false;
  }
  s.pos = b;
  if (s.life <= 0 && s.kind === 'missile') events.push({ type: 'spark', pos: b, kind: s.kind, arm: s.arm });
  return s.life > 0;
}

/** 当て続けた部位ほど深く切れる武器の、いまの倍率。ほかの部位に当てると、切り込みは初めからになる */
function bore(g: Game, arm: 'armR' | 'armL', enemy: number, part: PartId): number {
  const w = g.stats[arm];
  if (!w.bore) return 1;
  if (g.bore?.enemy !== enemy || g.bore.part !== part) g.bore = { enemy, part, deep: 0, idle: 0 };
  const now = 1 + w.bore.max * g.bore.deep;
  Object.assign(g.bore, { deep: Math.min(1, g.bore.deep + w.interval / w.bore.time), idle: 0 });
  return now;
}

/** 誘導弾の向きを、曲がれる分だけ相手へ寄せる */
function steer(s: Shot, to: Vec3, dt: number) {
  const speed = Math.hypot(s.vel.x, s.vel.y, s.vel.z);
  const d = dist(s.pos, to) || 1;
  const v = vec(s.vel.x / speed, s.vel.y / speed, s.vel.z / speed);
  const w = vec((to.x - s.pos.x) / d, (to.y - s.pos.y) / d, (to.z - s.pos.z) / d);
  const angle = Math.acos(Math.min(1, Math.max(-1, v.x * w.x + v.y * w.y + v.z * w.z)));
  if (angle < 1e-4) return;
  const k = Math.min(1, (s.homing * dt) / angle);
  const n = vec(lerp(v.x, w.x, k), lerp(v.y, w.y, k), lerp(v.z, w.z, k));
  const l = speed / (Math.hypot(n.x, n.y, n.z) || 1);
  s.vel = vec(n.x * l, n.y * l, n.z * l);
}

const worn = (g: Game, slot: Slot) => {
  const p = equipped(g.inv, slot);
  return p && itemDef(p.item);
};

/** 横へ押す。重い機体ほど動かない */
function push(p: Player, dir: Vec3, force: number) {
  p.vel.x += (dir.x * force) / p.mass;
  p.vel.z += (dir.z * force) / p.mass;
}

/** 突き飛ばす。y があれば、宙へはね上げる */
function toss(p: Player, v: Vec3) {
  push(p, v, 1);
  if (v.y > 0) Object.assign(p, { dive: 0, grounded: false, vel: { ...p.vel, y: Math.max(p.vel.y, v.y) } });
}

/** 正面からの攻撃を盾で受け、残りのダメージを返す。左手で荷を抱えている間と、光の盾の力が切れている間は受けられない */
function guard(g: Game, damage: number, dir: Vec3, blast: boolean, events: GameEvent[]): number {
  const d = g.stats.guard;
  const p = g.player;
  if (!d || g.inv.cargo.hand || (d.energy && p.overheated)) return damage;
  const l = Math.hypot(dir.x, dir.z) || 1;
  const front = -(dir.x * Math.sin(p.yaw) + dir.z * Math.cos(p.yaw)) / l;
  if (front < Math.cos((d.arc * Math.PI) / 360)) return damage;
  const stop = damage * (blast ? d.blast : d.hit);
  if (d.drain) spend(p, stop * d.drain, events);
  events.push({ type: 'guard', damage: stop, beam: !!d.energy, dir });
  return damage - stop;
}

function hurt(g: Game, raw: number, dir: Vec3, events: GameEvent[], blast = false) {
  const p = g.player;
  if (p.down > 0) return;
  const past = guard(g, raw, dir, blast, events);
  const damage = absorb(g, past, raw - past, dir, events);
  p.hp = Math.max(0, p.hp - damage);
  // 星を浮かべている間は、そのぶん踏ん張れる。足の速さに効く重さ（p.mass）には入れない
  push(p, dir, (Math.min(damage, weightCfg.staggerMax) * weightCfg.stagger * p.mass) / (p.mass + firmness(g)));
  events.push({ type: 'playerHit', damage, dir });
  // 傷みが進むと、外側の装備から吹き飛ぶ。軽くはなるが、街まで戻らない
  for (const [slot, at] of Object.entries(playerCfg.shed) as [Slot, number][]) {
    if (p.hp / p.maxHp > at || p.lost.includes(slot) || !worn(g, slot)) continue;
    p.lost.push(slot);
    events.push({ type: 'gearLost', slot, dir });
  }
  if (p.hp === 0 && g.duel) {
    // 話の中では、やられても大破せず、次の場面へ進む
    p.hp = 1;
    g.duel.how ??= 'lose';
  } else if (p.hp === 0) {
    p.down = playerCfg.downTime;
    events.push({ type: 'playerDown' });
  }
}

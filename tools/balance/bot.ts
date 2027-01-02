import { alive, chargeTime, createEnemy, enemyDef, isDeadly, type Enemy, type EnemyType, type PartId, type Power } from '../../src/core/enemy';
import { abilityLeft, abilityTotal, raiseAbility } from '../../src/core/abilities';
import { artDef, artsOf, freePoints, learn, type ArtId, type PilotType } from '../../src/core/arts';
import { storeMax, whyNot } from '../../src/core/cast';
import type { GameEvent } from '../../src/core/events';
import { applyLoadout, createGame, stepGame, type Game } from '../../src/core/game';
import { emptyInput, type Input } from '../../src/core/input';
import { createInventory, deriveStats, dressUp, itemDef, startBody, startPicks, type Inventory, type ItemId, type Picks } from '../../src/core/inventory';
import { stepOf } from '../../src/core/kanade';
import { kanadeTrial } from '../../src/core/kanadeTrial';
import { mikaboshiTrial } from '../../src/core/mikaboshiTrial';
import type { Arms } from '../../src/core/upperTrial';
import { matPrice, type MatId } from '../../src/core/materials';
import { distXZ, wrapAngle } from '../../src/core/math';
import maps from '../../src/data/maps';
import { mapDef, type MapId } from '../../src/core/world';

/**
 * 画面なしで戦う乗り手。強さの比べっこに使う目安で、人の上手さや気持ちよさは表さない。
 * 狙った距離を保って横へ動き続け、砲撃の溜めが見えたら避け、スキルは「衝天で浮かせて重圧で落とす」か、炎と氷の使える物を順に使う。
 */
export interface Build { name: string; picks: Partial<Picks>; type?: PilotType; set?: ArtId[]; skills?: number; /** 付けている装備の強化。2人目からの乗り手が、倉庫の装備を借りたときを見る */ forged?: number; /** 本人が実際に育てた機体（2027-01-02 の画面）に合わせる */ like?: 'owner' | 'later' | 'star'; /** 上位タイプの試しのページと同じ機体 */ trial?: 'kanade' | 'mikaboshi'; /** 試しの機体を、このレベルまで育てて本編の土地に立たせる */ level?: number }
export const BUILDS: Build[] = [
  { name: '初期（機関銃＋砲）', picks: {} },
  { name: '剣＋砲', picks: { armR: 'sword' } },
  { name: '機関銃＋斧', picks: { armL: 'axe', legs: 'legs' } },
  { name: '大剣', picks: { armR: 'greatBlade', legs: 'legs' } },
  { name: '剣＋斧', picks: { armR: 'sword', armL: 'axe', legs: 'legs' } },
  { name: 'ミサイル＋榴弾砲', picks: { armR: 'missileArm', armL: 'howitzerArm', legs: 'heavyLegs' } },
  { name: '機関銃＋巨砲', picks: { armL: 'colossusArm', legs: 'colossusLegs' } },
];
const STAFF = { armR: 'wand', armL: 'conduit' } as const;
/** スキルで戦う組み合わせ。始めたばかりと、少し育った人 */
export const CASTERS: Build[] = [
  { name: 'ホシヨセ・杖 Lv1', picks: STAFF },
  { name: 'ユラギ・杖 Lv1', picks: STAFF, type: 'thermal', set: ['flare', 'freeze', 'fireEnchant'] },
  { name: 'ユラギ・杖 Lv10', picks: STAFF, type: 'thermal', set: ['flare', 'freeze', 'pillar'], skills: 10 },
  { name: 'ユラギ・銃 Lv1', picks: {}, type: 'thermal', set: ['flare', 'freeze', 'fireEnchant'] },
  { name: 'ユラギ・剣 Lv10', picks: { armR: 'sword' }, type: 'thermal', set: ['blaze', 'cross', 'fireEnchant', 'iceEnchant'], skills: 10 },
  { name: 'シラベ・銃 Lv1', picks: {}, type: 'tuner', set: ['volley', 'scan', 'strip', 'rush'] },
  { name: 'シラベ・剣 Lv10', picks: { armR: 'sword' }, type: 'tuner', set: ['volley', 'scan', 'strip', 'rush'], skills: 10 },
  { name: '育った人（本人の記録。シラベ・剣 Lv26）', picks: { armR: 'sword' }, type: 'tuner', set: ['rush', 'volley', 'scan', 'feather'], skills: 26, like: 'owner' },
  { name: '育った人の見込み（シラベ・剣 Lv34）', picks: { armR: 'sword' }, type: 'tuner', set: ['rush', 'volley', 'scan', 'feather'], skills: 34, like: 'later' },
  { name: 'コダマ・銃 Lv1', picks: {}, type: 'bulwark', set: ['brace', 'release', 'onrush', 'ward'] },
  { name: 'コダマ・盾 Lv10', picks: { armL: 'beamShield' }, type: 'bulwark', set: ['brace', 'release', 'onrush', 'fissure'], skills: 10 },
];
/** 育ったシラベの見込みと同じ育ち方をしたホシヨセ。上位タイプとの比べ（upper.ts）だけに使う */
export const STAR_GAZER: Build = { name: '育ったホシヨセの見込み（杖 Lv34）', picks: STAFF, type: 'gravity', set: ['lift', 'press', 'shards', 'drop'], skills: 34, like: 'star' };
const DT = 1 / 30;
/** 人が溜めに気づいて避けるまでの遅れ（秒）と、避け損ねる割合 */
const REACT = 0.28;
const MISS = 0.3;

/** 試しの機体（レベル40）の点を、別のレベルの分へ増減する。装備は変えない */
export function grow(inv: Inventory, level: number) {
  const { abilities, learned } = inv.arts;
  inv.arts.level = level;
  const main = inv.type === 'gravity' ? 'magic' as const : 'handling' as const;
  const order = [main, 'sense', 'tough', main === 'magic' ? 'handling' : 'magic'] as const;
  while (abilityLeft(abilities, level) > 0 && order.some((k) => raiseAbility(abilities, level, k)));
  while (abilityLeft(abilities, level) < 0) abilities[[...order].reverse().find((k) => abilities[k] > 0)!]--;
  const mine = artsOf(inv.type, inv.arts.upper).filter((a) => artDef(a).type === inv.arts.upper);
  while (freePoints(inv.arts) > 0 && mine.some((a) => learn(inv.arts, a)));
  while (freePoints(inv.arts) < 0) learned[mine.reduce((a, b) => (learned[b]! > learned[a]! ? b : a))]!--;
}

export function start(build: Build, seed: number): Game {
  if (build.trial) {
    const t = { kanade: kanadeTrial, mikaboshi: mikaboshiTrial }[build.trial];
    const inv = t.inventory(build.picks as Arms, build.set);
    if (build.level) grow(inv, build.level);
    // 試しの機体の当たり値は本来の幅より高い。ふつうに拾える装備で見るときは、ここで戻す
    if (build.forged) for (const p of inv.parts) if (Object.values(inv.equip).includes(p.uid)) Object.assign(p, { level: build.forged, roll: 0.15 });
    const g = createGame(seed, inv);
    if (!build.level) t.start(g);
    return g;
  }
  const picks = { ...startPicks(), ...build.picks } as Picks;
  const inv = createInventory(startBody(), picks, build.type);
  if (build.set) {
    const lv = build.skills ?? 1;
    inv.arts.level = lv;
    inv.arts.abilities[build.picks.armR === 'sword' ? 'handling' : 'magic'] = abilityTotal(lv);
    build.set.forEach((a, i) => { inv.arts.set[i] = a; inv.arts.learned[a] = lv > 5 ? 3 : 1; });
  }
  dressUp(inv, startBody(), picks);
  if (build.forged) for (const p of inv.parts) if (Object.values(inv.equip).includes(p.uid)) p.level = build.forged;
  if (build.like === 'star') {
    // シラベの Lv34 の見込みと同じ育ち方を、魔導力へ振った姿。魔導力の比も、シラベとカナデの火力の比にそろえた
    Object.assign(inv.arts, { level: 34, learned: { pull: 2, lift: 7, press: 6, shards: 5, drop: 6, crushing: 2, starcore: 9 }, abilities: { magic: 50, handling: 0, sense: 14, tough: 18 } });
    const staff = inv.parts.find((p) => p.uid === inv.equip.armR)!;
    const other = inv.parts.find((p) => p.uid === inv.equip.armL)!;
    staff.level = other.level = 10;
    for (staff.roll = 0; staff.roll < 2 && deriveStats(inv).magic < 511; staff.roll += 0.02) other.roll = staff.roll * 0.5;
  } else if (build.like) {
    const later = build.like === 'later';
    inv.arts.learned = { rush: 4, volley: 5, scan: 2, feather: 2, strip: 1, reachOut: 10, aimed: 2 };
    // later は、同じ人がレベル34まで育ち、強化も進めた姿の見込み
    inv.arts.abilities = later ? { magic: 0, handling: 46, sense: 30, tough: 11 } : { magic: 0, handling: 38, sense: 25, tough: 0 };
    if (later) Object.assign(inv.arts, { level: 34, learned: { ...inv.arts.learned, rush: 8, feather: 3, strip: 3 } });
    // 画面の火力（毎秒966）になるまで、剣の当たり値を上げる
    const sword = inv.parts.find((p) => p.uid === inv.equip.armR)!;
    sword.level = 10;
    for (sword.roll = 0; sword.roll < 2 && deriveStats(inv).fire.any < (later ? 1350 : 966); sword.roll += 0.02);
  }
  const g = createGame(seed, inv);
  applyLoadout(g);
  g.player.hp = g.player.maxHp;
  return g;
}

/** 1人の乗り手の、覚えておくこと */
export class Bot {
  private side = 1;
  private turn = 0;
  private dodge = new Map<number, { t: number; will: boolean }>();
  private stuck = 0;
  constructor(private readonly g: Game, private readonly rng: () => number, private readonly arts = true) {}

  /** 戦うのに都合のよい距離 */
  private get range() {
    const { armR, armL } = this.g.stats;
    if (armR.melee) return armR.melee.reach * 0.7;
    return armL.melee ? 14 : 30;
  }

  fight(e: Enemy): Input {
    const { g } = this;
    const p = g.player;
    const i = emptyInput();
    g.lock.enemy = e.id;
    // 腕を落として攻撃を止めてから、胴を狙う
    g.lock.part = (['armR', 'core'] as PartId[]).find((k) => enemyDef(e).parts[k] && alive(e, k)) ?? 'core';
    const d = distXZ(p.pos, e.pos);
    const size = enemyDef(e).radius * enemyDef(e).scale;
    const gap = d - size - this.range;
    i.moveY = Math.max(-1, Math.min(1, gap / 8));
    this.turn -= DT;
    if (this.turn <= 0) {
      this.side = this.rng() < 0.5 ? -1 : 1;
      this.turn = 1.2 + this.rng() * 2;
    }
    i.moveX = this.side * (gap > 25 ? 0.2 : 1);
    i.boost = (gap > 12 || p.energy > p.maxEnergy * 0.55) && !p.overheated;
    i.fire = d < 110;
    // 溜めに気づいたら、少し遅れて横へ避ける。いつも避けられるわけではない
    for (const k of g.enemies) {
      if (k.charge <= 0 || k.mode !== 'fight') {
        this.dodge.delete(k.id);
        continue;
      }
      const s = this.dodge.get(k.id) ?? { t: 0, will: this.rng() > MISS };
      s.t += DT;
      this.dodge.set(k.id, s);
      if (s.will && s.t >= REACT && k.charge < Math.min(0.12, chargeTime(k)) && p.dashCooldown === 0 && p.energy > 25) {
        i.dash = true;
        i.moveY = 0;
        i.moveX = this.side;
        s.will = false;
      }
    }
    const set = g.inv.arts.set;
    const ready = (a: 'lift' | 'press') => this.arts && set.includes(a) && !(g.casting.wait[a]! > 0) && p.energy > 45 && !p.overheated;
    // 炎と氷は、使えるものから順に使う。届く距離だけ見る
    if (this.arts && g.inv.type === 'thermal') {
      const k = set.findIndex((a, n) => a && n < set.length && artDef(a).type === 'thermal' && p.energy > artDef(a).energy + 12 && !whyNot(g, a) && d < (['cross', 'blaze'].includes(a) ? 12 : 45) && !(a.endsWith('Enchant') && g.casting.enchant));
      if (k >= 0) i.art = k;
    } else if (this.arts && (g.inv.type === 'tuner' || g.inv.type === 'bulwark')) {
      // 弱らせてから撃つ。不動は撃たれそうなとき、倍返しは近くで溜まったときに使う
      const danger = g.enemies.some((k) => k.mode === 'fight' && k.charge > 0 && k.charge < 0.5) || g.shots.some((k) => !k.arm);
      const k = set.findIndex((a) => a && p.energy > artDef(a).energy + 12 && !whyNot(g, a) && (
        a === 'brace' ? danger : a === 'release' ? d < 14 && g.casting.store > storeMax(g) * 0.3 : a === 'onrush' ? d < 40 && (d > 16 || g.casting.store < storeMax(g) * 0.3) : a === 'rush' ? d < 20
        : a === 'chainRush' ? d < 50 : a === 'rondo' ? d < 12 : a === 'salvo' ? d < 55 : a === 'finale' ? stepOf(g.kanade!) >= 3 && d < 60
        : a === 'volley' ? d < 60 : a === 'scan' ? e.mark <= 0 && d < 70 : a === 'strip' ? e.bare <= 0 && d < 50 : a === 'fissure' ? d < 40 : a === 'ward' ? g.shots.some((s) => !s.arm) && d < 30 : false));
      if (k >= 0) i.art = k;
    } else if (this.arts && g.mikaboshi) {
      // 圧縮で星を作り、溜まったら空から落とし、囲まれたら回し、残りは投げる
      const n = g.mikaboshi.stars.length;
      const close = g.enemies.filter((k) => k.mode === 'fight' && distXZ(k.pos, p.pos) < 12).length;
      const k = set.findIndex((a) => a && p.energy > artDef(a).energy + 8 && !whyNot(g, a) && (
        a === 'compress' ? d < 60 : a === 'starFall' ? n >= 4 && d < 70 : a === 'starRing' ? n >= 2 && (close > 1 || (e.once && g.shots.some((s) => !s.arm))) && !g.mikaboshi!.press
        : a === 'starShot' ? d < 80 && !(n >= 3 && set.includes('starFall') && (g.casting.wait.starFall ?? 0) < 1.5) : a === 'drop' ? n >= 2 && d < 40 : false));
      if (k >= 0) i.art = k;
    } else if (this.arts && g.inv.arts.level > 30 && g.inv.type === 'gravity' && e.air <= 0 && !ready('lift') && ((a: number) => a >= 0 && (i.art = a, true))(set.findIndex((a) => (a === 'shards' || a === 'drop') && p.energy > artDef(a).energy + 12 && !whyNot(g, a) && d < (a === 'drop' ? 30 : 60)))) {
      // 育ったホシヨセは、衝天と重圧の合間に、礫弾と落星も使う
    } else if (e.air > 3 && e.float < 0.5 && ready('press')) i.art = set.indexOf('press');
    else if (e.air <= 0 && d < 60 && ready('lift') && ready('press')) i.art = set.indexOf('lift');
    return i;
  }

  /** 目的地へ加速して向かう。引っかかったら飛び越える */
  go(x: number, z: number): Input {
    const p = this.g.player;
    const i = emptyInput();
    const off = wrapAngle(Math.atan2(x - p.pos.x, z - p.pos.z) - p.yaw);
    i.lookX = -Math.max(-0.12, Math.min(0.12, off));
    i.moveY = 1;
    i.boost = !p.overheated && p.energy > 12;
    this.stuck = Math.hypot(p.vel.x, p.vel.z) < 6 ? this.stuck + DT : Math.max(0, this.stuck - DT * 2);
    if (this.stuck > 0.5) {
      i.rise = !p.overheated;
      i.moveX = this.side;
    }
    return i;
  }
}

const prng = (seed: number) => {
  let s = seed * 2654435761;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export interface Duel { won: boolean; time: number; hurt: number }
/** ダンジョンの主がいる部屋。主だけは平らな場所ではなく、その部屋で、連れも一緒に戦う */
const lairOf = (type: EnemyType) => (Object.keys(maps) as MapId[]).find((m) => mapDef(m).groups.some((g) => g.once && g.type === type));

/** 平らな場所で、同じ型の敵 n 体と戦う */
export function duel(build: Build, type: EnemyType, map: MapId, n: number, seed: number, arts: boolean, limit = 120, power: Power = mapDef(map).power): Duel {
  const g = start(build, seed);
  g.world = { radius: 400, blocks: [] };
  g.map = map;
  g.enemies = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return createEnemy(i, type, Math.sin(a) * (n > 1 ? 7 : 0), 55 + Math.cos(a) * (n > 1 ? 7 : 0), 1, power);
  });
  Object.assign(g.player.pos, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  const lair = lairOf(type);
  if (lair) {
    g.leaving = { map: lair, at: [0, -34, 0] };
    stepGame(g, emptyInput(), DT);
    // 避けた拍子に外へ出てしまわないようにする
    g.world.portals = [];
  }
  const bot = new Bot(g, prng(seed + 99), arts);
  let hurt = 0;
  for (let t = 0; t < limit; t += DT) {
    const live = g.enemies.filter((e) => e.mode !== 'dead');
    if (!live.some((e) => e.type === type)) return { won: true, time: t, hurt };
    for (const e of g.enemies) if (e.mode === 'dead') e.respawn = 999;
    const near = live.filter((e) => e.type === type).sort((a, b) => distXZ(a.pos, g.player.pos) - distXZ(b.pos, g.player.pos))[0];
    for (const e of stepGame(g, bot.fight(near), DT)) if (e.type === 'playerHit') hurt += e.damage;
    if (g.player.down > 0) return { won: false, time: t, hurt };
  }
  return { won: false, time: limit, hurt };
}

export interface Hunt { kills: Record<string, number>; /** 稼いだ経験 */ exp: number; downs: number; mats: number; parts: Record<string, number>; chips: number; sell: number }
/** 実際の場所で、一撃でやられる相手を避けながら狩り続ける */
/** keep を渡すと、積荷を捨てずに狩り続け、毎コマ呼ぶ。街へ帰った分の秒数を返してもらう */
export function hunt(build: Build, map: MapId, minutes: number, seed: number, arts = true, keep?: (g: Game, t: number) => number): Hunt {
  const g = start(build, seed);
  const from = mapDef('town').portals.find((p) => p.to === map)?.at ?? mapDef('waste').portals.find((p) => p.to === map)?.at ?? mapDef('valley').portals.find((p) => p.to === map)?.at ?? [0, 0, 0];
  const enter = () => {
    g.leaving = { map, at: [...from] };
    stepGame(g, emptyInput(), DT);
  };
  enter();
  const rng = prng(seed + 5);
  let bot = new Bot(g, rng, arts);
  const out: Hunt = { kills: {}, exp: 0, downs: 0, mats: 0, parts: {}, chips: 0, sell: 0 };
  let target: Enemy | null = null;
  let chase = 0;
  /** foes は、進める前にいた敵。相打ちで街へ運ばれると、そのコマのうちに入れ替わる */
  const count = (foes: Enemy[], list: GameEvent[]) => {
    for (const e of list) {
      if (e.type === 'enemyDown') {
        const foe = foes[e.enemy];
        out.kills[foe.type] = (out.kills[foe.type] ?? 0) + 1;
        out.exp += enemyDef(foe).exp * (foe.power.exp ?? foe.power.hp);
      }
      if (e.type === 'playerDown') out.downs++;
      if (e.type !== 'pickup') continue;
      const l = e.loot;
      if (l.kind === 'mat') out.mats += matPrice(l.mat as MatId) * l.amount;
      if (l.kind === 'chip') out.chips++;
      if (l.kind === 'part') {
        out.parts[l.part.item] = (out.parts[l.part.item] ?? 0) + 1;
        out.sell += itemDef(l.part.item as ItemId).sell;
      }
    }
  };
  for (let t = 0; t < minutes * 60; t += DT) {
    if (g.map !== map && g.player.down <= 0) {
      // やられたら、街から戻る時間を数える
      t += 40;
      enter();
      bot = new Bot(g, rng, arts);
      target = null;
    }
    // 積荷は数えたら空にする。持ち帰る往復は含めない
    if (keep) t += keep(g, t);
    else g.inv.cargo = { mats: {}, parts: [], chips: [], supplies: {}, hand: null };
    const p = g.player;
    const ok = (e: Enemy) => e.mode !== 'dead' && e.arrive <= 0 && !isDeadly(e, p.maxHp);
    chase += DT;
    const close = g.enemies.filter((e) => ok(e) && e.mode === 'fight' && distXZ(e.pos, p.pos) < 60).sort((a, b) => distXZ(a.pos, p.pos) - distXZ(b.pos, p.pos))[0];
    if (close) target = close;
    else if (!target || !ok(target) || chase > 25) {
      target = g.enemies.filter(ok).map((e) => ({ e, d: distXZ(e.pos, p.pos) * (0.8 + rng() * 0.6) })).sort((a, b) => a.d - b.d)[0]?.e ?? null;
      chase = 0;
    }
    const loot = g.loot.filter((l) => distXZ(l.pos, p.pos) < 45).sort((a, b) => distXZ(a.pos, p.pos) - distXZ(b.pos, p.pos))[0];
    let input = emptyInput();
    if (close || (target && distXZ(target.pos, p.pos) < 75)) input = bot.fight(close ?? target!);
    else {
      g.lock.enabled = false;
      if (loot) input = bot.go(loot.pos.x, loot.pos.z);
      else if (target) input = bot.go(target.pos.x, target.pos.z);
    }
    if (close || (target && distXZ(target.pos, p.pos) < 75)) g.lock.enabled = true;
    count(g.enemies, stepGame(g, input, DT));
  }
  return out;
}

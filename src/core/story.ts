import data from '../data/story.json';
import type { PilotType } from './arts';
import { recordFoe } from './atlas';
import { alive, createEnemy, damagePart, partPos, partRatio, type Enemy, type EnemyType } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { rollPart, type Inventory, type ItemId } from './inventory';
import { clamp, damp, turnToward, vec, type Vec3 } from './math';
import { beginUnpick, setUnpick, settleUnpick, stepUnpick, type Captive, type CaptiveCfg } from './unpick';
import { collide, floorAt, mapDef, type MapId, type World } from './world';

/** 話のひとまとまり。塔や土地で始まる */
export type TaleId = keyof typeof data.tales;
/** 戦いの終わり方。どれでも話は続き、台詞だけが変わる */
export type Outcome = 'win' | 'lose' | 'time';
/** torn は腕をもいだとき、worn は外装がほとんど残らないほど削ったとき */
export type Tag = Outcome | 'torn' | 'worn' | 'told' | Kept;
/** 第4話で助けたとき、ヒナノの機体に残った部位の数。4つ以上、1〜3つ、胴だけ（勝ったのに0）、操縦席だけ。told は、戦いの間に「逃げて」と言われた印 */
export type Kept = 'kept' | 'few' | 'bare' | 'none';
/** 胴の耐久がこの割合を切ると、外装が無くなって中身が見えている */
const BARE = 0.33;

/** 台詞1つ。who を省くと地の文。shot はカメラ、cue は同時に起きる動きの名前（play/director.ts） */
export interface Say {
  who?: string;
  text: string;
  shot?: string;
  cue?: string;
  /** 乗り手のタイプごとの言い方 */
  type?: Record<PilotType, string>;
  /** この終わり方のときだけ言う。並べて書くと、どれか1つに当てはまれば言う */
  if?: Tag | Tag[];
  /** 主人公の返事。必ず3つ。選んだあとの1〜2言だけが変わり、話は同じ所へ進む */
  ask?: Choice[];
  /** 返事を選ぶ間も、話している人を写したままにする */
  keep?: boolean;
}
export interface Choice { text: string; say: Say[]; /** 別の話へ移る */ go?: TaleId }
export interface Tale { title: string; /** 終わったあとに出す、次にすること */ after?: string; parts: { set: string; lines: Say[] }[] }
export interface Beat extends Say { set: string }

export const TALES = data.tales as unknown as Record<TaleId, Tale>;
export const tower = data.tower;
/** 何話まで見たか。乗り手全員で共有する */
export const storyOf = (inv: Inventory) => inv.story ?? 0;
/** 塔で始まる話 */
export const taleAt = (inv: Inventory): TaleId => (['tower', 'rest1', 'rest2', 'rest3', 'rest4'] as const)[Math.min(4, storyOf(inv))];
const DONE: Partial<Record<TaleId, number>> = { tower: 1, valleyEnd: 2, sameEnd: 3, partEnd: 4 };
export function finish(inv: Inventory, id: TaleId) {
  inv.story = Math.max(storyOf(inv), DONE[id] ?? 0);
}

/** 話を1言ずつ進める */
export class Teller {
  now: Beat | null = null;
  /** 選んだ返事が、別の話へ移る物だった */
  go: TaleId | null = null;
  private rest: Beat[];

  constructor(readonly id: TaleId, private readonly type: PilotType, private readonly tags: Tag[] = []) {
    this.rest = TALES[id].parts.flatMap((p) => this.ready(p.lines, p.set));
    this.now = this.rest.shift() ?? null;
  }

  private ready(lines: Say[], set: string): Beat[] {
    return lines.filter((l) => !l.if || [l.if].flat().some((t) => this.tags.includes(t))).map((l) => ({ ...l, set, text: l.type?.[this.type] ?? l.text }));
  }

  /** 次の1言へ。返事を待っている間は進まない */
  next(): Beat | null {
    if (!this.now?.ask) this.now = this.rest.shift() ?? null;
    return this.now;
  }

  pick(i: number): Beat | null {
    const c = this.now?.ask?.[i];
    if (!c) return this.now;
    if (c.go) {
      this.go = c.go;
      this.rest = [];
    }
    this.rest.unshift(...this.ready(c.say, this.now!.set));
    this.now = this.rest.shift() ?? null;
    return this.now;
  }
}

/** 話の中の戦いの名前。数値は story.json の bouts */
export type BoutId = keyof typeof data.bouts;
interface Word { at: number; text: string }
/** 話の中の戦い1つ。前の話（tale）を見終えると始まり、終わると次の話（end）へ進む */
export interface Bout {
  tale: TaleId;
  end: TaleId;
  map: MapId;
  /** 何話まで見た人に起きるか。続きの戦いには書かない */
  from?: number;
  /** 立つ所 [x, z, 向き]。書かなければ、着いた所 */
  at?: number[];
  foe: EnemyType;
  /** 耐久の倍率。短すぎないようにする */
  tough?: number;
  /** 戦いながら話す人 */
  who: string;
  /** 戦い始めの間合いと、会話の間に相手がいる所 */
  gap: number;
  far: number;
  /** 話の間だけ居る機械と、数、並ぶ所、横の幅 */
  escort: EnemyType;
  escorts: number;
  stand: number;
  aside: number;
  clear: number;
  time: number;
  /** 残りがこの秒数になると、相手が本気になる */
  hot: number;
  wake: number;
  words: Word[];
  /** 続けて起きる戦い */
  next?: BoutId;
  /** もぐまで続く部位。時間が切れるか、こちらが倒れかけると、一緒に戦う人が撃ち落とす */
  tear?: 'armR';
  /** 外装がほとんど無くなったときの掛け声 */
  bare?: string;
  /** 終わってから話に移るまでの秒数 */
  linger?: number;
  /** 相手の動く前ぶれ（play/foes の cue）ごとの掛け声と、もげかけ、もげたとき */
  shouts?: Record<string, string>;
  /** 一緒に戦う人の、間合い、横の位置、速さ、撃つ間隔（秒）と、掛け声の間（秒） */
  ally?: { back: number; side: number; speed: number; every: number; hush: number };
  /** 終わると手に入る装備と、手帳に載る敵。装備は無くてもよい */
  gift?: { item?: ItemId; roll?: number; foe: EnemyType };
  /** 動けない機体を助ける戦い（core/unpick.ts） */
  captive?: CaptiveCfg;
}
export const BOUTS = data.bouts as unknown as Record<BoutId, Bout>;

/** 話の中の戦い。meet で会話を始め、fight の間だけ時間が進み、over で会話に戻る */
export interface Duel {
  bout: BoutId;
  phase: 'meet' | 'talk' | 'fight' | 'over';
  foe: number;
  /** 続く戦いの相手と、そのとき一緒に戦う人 */
  later: number | null;
  friend: number | null;
  escorts: number[];
  /** 戦いが終わるまで居ないことにしておく、話に出てこない敵 */
  asleep: number[];
  /** 着いた所と、相手のいる向き */
  at: { x: number; z: number; yaw: number };
  left: number;
  how: Outcome | null;
  said: number;
  /** 終わってから話に移るまでと、次の掛け声、次の援護までの残り秒数 */
  rest: number;
  hush: number;
  aid: number;
  /** 助ける機体と、外していく敵 */
  captive?: Captive;
}

export const ahead = (at: Duel['at'], far: number, side = 0) => ({ x: at.x + Math.sin(at.yaw) * far + Math.cos(at.yaw) * side, z: at.z + Math.cos(at.yaw) * far - Math.sin(at.yaw) * side });
const asleep = (e: Enemy, respawn = Infinity) => Object.assign(e, { mode: 'dead', respawn, aside: false });
/** その場所に立たせる。会話の間の立ち位置を決めるのに使う */
export function stand(e: Enemy, p: { x: number; z: number }, yaw: number, y = 0) {
  Object.assign(e.pos, { x: p.x, y, z: p.z });
  Object.assign(e.home, { x: p.x, z: p.z });
  Object.assign(e, { yaw, mode: 'idle', vel: vec(), respawn: 0, aside: false, alt: 0, air: 0, float: 0, stun: 0, charge: 0 });
}
export const duelSpot = (d: Duel, which: 'far' | 'near') => ahead(d.at, which === 'far' ? BOUTS[d.bout].far : BOUTS[d.bout].gap);

/** 前の話を見てからその土地へ着くと、相手が待っている */
export function setDuel(inv: Inventory, map: MapId, list: Enemy[], place: number[], world?: World): Duel | null {
  const bout = (Object.keys(BOUTS) as BoutId[]).find((id) => BOUTS[id].map === map && BOUTS[id].from === storyOf(inv));
  if (!bout) return null;
  const cfg = BOUTS[bout];
  const [x, z, yaw] = cfg.at ?? place;
  const at = { x, z, yaw };
  // 話に出てこない敵は、離れていても、戦いが終わるまで居ないことにする（本人）
  const others = list.filter((e) => e.mode !== 'dead');
  others.forEach((e) => asleep(e));
  if (cfg.captive) return setUnpick(bout, cfg, list, at, others.map((e) => e.id), map);
  const { power } = mapDef(map);
  const add = (type: EnemyType, tough = 1) => {
    const e = createEnemy(list.length, type, 0, 0, -2, { ...power, hp: power.hp * tough });
    list.push(e);
    return e;
  };
  const foe = Object.assign(add(cfg.foe, cfg.tough), { once: true, spare: true });
  const spot = ahead(at, cfg.far);
  // 高い物の上で待つ相手は、その上に立たせる
  stand(foe, spot, yaw + Math.PI, world ? floorAt(world, vec(spot.x, 99, spot.z)) : 0);
  const escorts = Array.from({ length: cfg.escorts }, (_, i) => {
    const s = i % 2 ? 1 : -1;
    const e = add(cfg.escort);
    stand(e, ahead(at, cfg.stand, s * cfg.aside), yaw - (s * Math.PI) / 2);
    return e.id;
  });
  let later: number | null = null;
  if (cfg.next) {
    // 続きに出る機械は、出番まで居ないことにする
    const e = add(BOUTS[cfg.next].foe, BOUTS[cfg.next].tough);
    asleep(Object.assign(e, { once: true, spare: true }));
    for (const i of escorts) asleep(list[i]);
    later = e.id;
  }
  return { bout, phase: 'meet', foe: foe.id, later, friend: cfg.next ? foe.id : null, escorts, asleep: others.map((e) => e.id), at, left: cfg.time, how: null, said: 0, rest: 0, hush: 0, aid: 0 };
}

/** 会話が終わったので、戦いを始める */
export function beginDuel(g: Game) {
  const d = g.duel;
  if (!d) return;
  d.phase = 'fight';
  if (d.captive) return beginUnpick(g, d);
  const cfg = BOUTS[d.bout];
  const foe = g.enemies[d.foe];
  stand(foe, duelSpot(d, 'near'), d.at.yaw + Math.PI);
  foe.mode = 'fight';
  for (const i of d.escorts) asleep(g.enemies[i]);
  if (!cfg.tear) return;
  d.aid = cfg.ally!.every;
  const pal = g.enemies[d.friend!];
  stand(pal, ahead(d.at, 6, -cfg.ally!.side), d.at.yaw);
  // 戦いに関わらず、姿だけ見せる
  asleep(pal).aside = true;
  Object.assign(g.lock, { enabled: true, enemy: foe.id, part: cfg.tear });
}

/** 一緒に戦う人。相手を挟んで横へ回り、こちらの射線に入らない */
function stepPal(g: Game, d: Duel, dt: number) {
  const { back, side, speed } = BOUTS[d.bout].ally!;
  const pal = g.enemies[d.friend!];
  const foe = g.enemies[d.foe];
  const p = g.player.pos;
  const yaw = Math.atan2(p.x - foe.pos.x, p.z - foe.pos.z);
  const to = ahead({ x: foe.pos.x, z: foe.pos.z, yaw }, back, side);
  const [x, z] = [to.x - pal.pos.x, to.z - pal.pos.z];
  const l = Math.hypot(x, z) || 1;
  const v = speed * clamp((l - 4) / 10, 0, 1);
  const k = damp(5, dt);
  pal.vel.x += ((x / l) * v - pal.vel.x) * k;
  pal.vel.z += ((z / l) * v - pal.vel.z) * k;
  pal.pos.x += pal.vel.x * dt;
  pal.pos.z += pal.vel.z * dt;
  collide(g.world, pal.pos, pal.vel, 2.4);
  pal.yaw = turnToward(pal.yaw, Math.atan2(foe.pos.x - pal.pos.x, foe.pos.z - pal.pos.z), 5 * dt);
}

/** 一緒に戦う人が1発撃つ。hit は狙った部位 */
function aid(g: Game, d: Duel, part: 'core' | 'armR', events: GameEvent[]): Vec3 {
  const pal = g.enemies[d.friend!];
  const foe = g.enemies[d.foe];
  const to = partPos(foe, part);
  const l = Math.hypot(to.x - pal.pos.x, to.z - pal.pos.z) || 1;
  const dir = vec((to.x - pal.pos.x) / l, 0, (to.z - pal.pos.z) / l);
  events.push({ type: 'duelAid', by: pal.id, to, last: part !== 'core' });
  return dir;
}

/** 戦いの時計。倒しきっても、やられても、時間が切れても終わる */
export function stepDuel(g: Game, dt: number, events: GameEvent[]) {
  const d = g.duel;
  if (d?.phase !== 'fight') return;
  if (d.captive) return stepUnpick(g, d, dt, events);
  const cfg = BOUTS[d.bout];
  const foe = g.enemies[d.foe];
  const say = (text?: string, hush = cfg.ally?.hush ?? 0) => {
    if (!text) return;
    d.hush = hush;
    events.push({ type: 'duelWord', text, who: cfg.who });
  };
  d.hush = Math.max(0, d.hush - dt);
  if (cfg.ally) stepPal(g, d, dt);
  const ends = () => {
    d.phase = 'over';
    g.shots = [];
    g.zones = [];
    events.push({ type: 'duelEnd', id: cfg.end, how: d.how!, torn: !alive(foe, 'armR') || !alive(foe, 'armL'), worn: partRatio(foe, 'core') <= BARE });
  };
  if (d.rest > 0) {
    // もげた瞬間を見せてから、話に移る
    g.shots = [];
    foe.stun = 1;
    if (d.hush === 0) say(cfg.shouts?.torn, 99);
    if ((d.rest -= dt) <= 0) ends();
    return;
  }
  d.left -= dt;
  // 見失わず、あきらめない
  if (foe.mode !== 'fight') foe.mode = 'fight';
  foe.provoked = 1;
  foe.mem.hot = d.left < cfg.hot ? 1 : 0;
  const word = cfg.words[d.said];
  // 手合わせでは、早く追い込んだ分だけ、掛け声も早く進む
  if (word && !(cfg.bare && d.hush > 0) && (cfg.next ? Math.min(d.left, cfg.time * partRatio(foe, 'core')) : d.left) < word.at) {
    d.said++;
    say(word.text);
  }
  if (cfg.bare && !foe.mem.bare && partRatio(foe, 'core') <= BARE) {
    foe.mem.bare = 1;
    say(cfg.bare, 1.6);
  }
  if (cfg.shouts) {
    // 踏み込みの前ぶれだけは、ほかの掛け声に重ねてでも知らせる
    for (const e of events) if (e.type === 'foe' && e.enemy === foe.id && cfg.shouts[e.cue] && (d.hush === 0 || e.cue === 'wind')) say(cfg.shouts[e.cue]);
    if (!foe.mem.near && partRatio(foe, cfg.tear!) < 0.4) {
      foe.mem.near = 1;
      say(cfg.shouts.near);
    }
  }
  if (cfg.ally && (d.aid -= dt) <= 0) {
    d.aid = cfg.ally.every;
    damagePart(foe, 'core', foe.parts.core * 0.02, aid(g, d, 'core', events), events);
  }
  const torn = !!cfg.tear && !alive(foe, cfg.tear);
  d.how ??= torn || (!cfg.tear && foe.parts.core <= 1) ? 'win' : d.left <= 0 || foe.parts.core <= 1 ? 'time' : null;
  if (!d.how) return;
  // こちらがもげなければ、一緒に戦う人が撃ち落とす
  if (cfg.tear && !torn) damagePart(foe, cfg.tear, Infinity, aid(g, d, 'armR', events), events);
  if (!cfg.linger) return ends();
  Object.assign(d, { rest: cfg.linger, hush: cfg.linger * 0.45 });
}

/** 戦いのあとの会話の立ち位置へ戻す。もいだ腕などの落とし物も、足元へ寄せる */
export function settleDuel(g: Game) {
  const d = g.duel;
  if (!d) return;
  if (d.captive) return settleUnpick(g, d);
  const cfg = BOUTS[d.bout];
  Object.assign(g.player.pos, { x: d.at.x, y: 0, z: d.at.z });
  Object.assign(g.player, { vel: vec(), yaw: d.at.yaw, pitch: 0 });
  g.loot.forEach((l, i) => Object.assign(l.pos, { ...ahead(d.at, 9 + (i % 3) * 2, ((i % 5) - 2) * 2.5), y: 0 }));
  const foe = g.enemies[d.foe];
  stand(foe, ahead(d.at, cfg.gap * 0.7), d.at.yaw + Math.PI);
  if (d.friend === null) d.escorts.forEach((i, k) => stand(g.enemies[i], ahead(d.at, cfg.gap * 1.5, (k ? 1 : -1) * cfg.aside * 1.4), d.at.yaw + Math.PI));
}

const mend = (g: Game) => Object.assign(g.player, { hp: g.player.maxHp, lost: [] });

/** 話を見終えたあと。戦いが始まるか、続きの戦いへ移るか、すべて終わる。終わったときは、手に入れた物を返す */
export function afterTale(g: Game, id: TaleId): { fight: boolean; gift?: Bout['gift'] } | null {
  const d = g.duel;
  if (!d) return null;
  const cfg = BOUTS[d.bout];
  if (id === cfg.tale) {
    beginDuel(g);
    return { fight: true };
  }
  if (id !== cfg.end) return null;
  if (cfg.next) {
    Object.assign(d, { bout: cfg.next, foe: d.later!, later: null, left: BOUTS[cfg.next].time, how: null, said: 0, rest: 0, hush: 0 });
    mend(g);
    beginDuel(g);
    return { fight: true };
  }
  closeDuel(g);
  if (cfg.gift) {
    if (cfg.gift.item) g.inv.parts.push(rollPart(g.inv, cfg.gift.item, g.rng, cfg.gift.roll ?? 0));
    recordFoe(g.inv, { type: cfg.gift.foe });
  }
  return { fight: false, gift: cfg.gift };
}

/** 去ったあと。機体を直し、周りの敵を戻す */
export function closeDuel(g: Game) {
  const d = g.duel;
  if (!d) return;
  for (const i of [d.foe, d.friend, d.later, ...d.escorts]) if (i !== null) Object.assign(asleep(g.enemies[i]), { once: false, spare: false });
  const { wake, clear } = BOUTS[d.bout];
  for (const i of d.asleep) {
    const e = g.enemies[i];
    // 遠くの敵はすぐ戻す。近くの敵は、少し間を置く
    if (e.nest === undefined) e.respawn = Math.hypot(e.home.x - d.at.x, e.home.z - d.at.z) < clear ? wake : 0.1;
  }
  mend(g);
  g.duel = null;
}

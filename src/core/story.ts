import data from '../data/story.json';
import type { PilotType } from './arts';
import { alive, createEnemy, type Enemy, type EnemyType } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import type { Inventory } from './inventory';
import { vec } from './math';
import type { MapId } from './world';

/** 話のひとまとまり。塔や土地で始まる */
export type TaleId = keyof typeof data.tales;
/** 戦いの終わり方。どれでも話は続き、台詞だけが変わる */
export type Outcome = 'win' | 'lose' | 'time';
export type Tag = Outcome | 'torn';

/** 台詞1つ。who を省くと地の文。shot はカメラ、cue は同時に起きる動きの名前（play/director.ts） */
export interface Say {
  who?: string;
  text: string;
  shot?: string;
  cue?: string;
  /** 乗り手のタイプごとの言い方 */
  type?: Record<PilotType, string>;
  /** この終わり方のときだけ言う */
  if?: Tag;
  /** 主人公の返事。必ず3つ。選んだあとの1〜2言だけが変わり、話は同じ所へ進む */
  ask?: Choice[];
}
export interface Choice { text: string; say: Say[]; /** 別の話へ移る */ go?: TaleId }
export interface Tale { title: string; /** 終わったあとに出す、次にすること */ after?: string; parts: { set: string; lines: Say[] }[] }
export interface Beat extends Say { set: string }

export const TALES = data.tales as unknown as Record<TaleId, Tale>;
export const tower = data.tower;
/** 何話まで見たか。乗り手全員で共有する */
export const storyOf = (inv: Inventory) => inv.story ?? 0;
/** 塔で始まる話 */
export const taleAt = (inv: Inventory): TaleId => (['tower', 'rest1', 'rest2'] as const)[Math.min(2, storyOf(inv))];
const DONE: Partial<Record<TaleId, number>> = { tower: 1, valleyEnd: 2 };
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
    return lines.filter((l) => !l.if || this.tags.includes(l.if)).map((l) => ({ ...l, set, text: l.type?.[this.type] ?? l.text }));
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

/** 謎の乗り手との戦い。meet で会話を始め、fight の間だけ時間が進み、over で会話に戻る */
export interface Duel {
  phase: 'meet' | 'talk' | 'fight' | 'over';
  foe: number;
  escorts: number[];
  /** 戦いが終わるまで倒れたことにしておく、近くの敵 */
  asleep: number[];
  /** 着いた所と、相手のいる向き */
  at: { x: number; z: number; yaw: number };
  left: number;
  how: Outcome | null;
  said: number;
}

const cfg = data.duel;
export const ahead = (at: Duel['at'], far: number, side = 0) => ({ x: at.x + Math.sin(at.yaw) * far + Math.cos(at.yaw) * side, z: at.z + Math.cos(at.yaw) * far - Math.sin(at.yaw) * side });
const asleep = (e: Enemy, respawn = Infinity) => Object.assign(e, { mode: 'dead', respawn });
/** その場所に立たせる。会話の間の立ち位置を決めるのに使う */
export function stand(e: Enemy, p: { x: number; z: number }, yaw: number) {
  Object.assign(e.pos, { x: p.x, y: 0, z: p.z });
  Object.assign(e.home, { x: p.x, z: p.z });
  Object.assign(e, { yaw, mode: 'idle', vel: vec(), respawn: 0 });
}
export const duelSpot = (d: Duel, which: 'far' | 'near') => ahead(d.at, which === 'far' ? cfg.far : cfg.gap);

/** 第1話を見てから灰の谷へ着くと、敵を従えた乗り手が待っている */
export function setDuel(inv: Inventory, map: MapId, list: Enemy[], [x, z, yaw]: number[]): Duel | null {
  if (map !== cfg.map || storyOf(inv) !== 1) return null;
  const at = { x, z, yaw };
  const near = list.filter((e) => e.mode !== 'dead' && Math.hypot(e.pos.x - x, e.pos.z - z) < cfg.clear);
  near.forEach((e) => asleep(e));
  const { power } = list[0];
  const add = (type: string) => {
    const e = createEnemy(list.length, type as EnemyType, 0, 0, -2, power);
    list.push(e);
    return e;
  };
  const foe = Object.assign(add(cfg.foe), { once: true, spare: true });
  stand(foe, ahead(at, cfg.far), yaw + Math.PI);
  const escorts = [-1, 1].map((s) => {
    const e = add(cfg.escort);
    stand(e, ahead(at, cfg.stand, s * cfg.aside), yaw - (s * Math.PI) / 2);
    return e.id;
  });
  return { phase: 'meet', foe: foe.id, escorts, asleep: near.map((e) => e.id), at, left: cfg.time, how: null, said: 0 };
}

/** 会話が終わったので、戦いを始める */
export function beginDuel(g: Game) {
  const d = g.duel;
  if (!d) return;
  d.phase = 'fight';
  const foe = g.enemies[d.foe];
  stand(foe, duelSpot(d, 'near'), d.at.yaw + Math.PI);
  foe.mode = 'fight';
  for (const i of d.escorts) asleep(g.enemies[i]);
}

/** 戦いの時計。倒しきっても、やられても、時間が切れても終わる */
export function stepDuel(g: Game, dt: number, events: GameEvent[]) {
  const d = g.duel;
  if (d?.phase !== 'fight') return;
  const foe = g.enemies[d.foe];
  d.left -= dt;
  // 見失わず、あきらめない
  if (foe.mode !== 'fight') foe.mode = 'fight';
  foe.provoked = 1;
  foe.mem.hot = d.left < cfg.hot ? 1 : 0;
  const word = cfg.words[d.said];
  if (word && d.left < word.at) {
    d.said++;
    events.push({ type: 'duelWord', text: word.text });
  }
  d.how ??= foe.parts.core <= 1 ? 'win' : d.left <= 0 ? 'time' : null;
  if (!d.how) return;
  d.phase = 'over';
  g.shots = [];
  g.zones = [];
  events.push({ type: 'duelEnd', how: d.how, torn: !alive(foe, 'armR') || !alive(foe, 'armL') });
}

/** 戦いのあとの会話の立ち位置へ戻す。もいだ腕などの落とし物も、足元へ寄せる */
export function settleDuel(g: Game) {
  const d = g.duel;
  if (!d) return;
  Object.assign(g.player.pos, { x: d.at.x, y: 0, z: d.at.z });
  Object.assign(g.player, { vel: vec(), yaw: d.at.yaw, pitch: 0 });
  g.loot.forEach((l, i) => Object.assign(l.pos, { ...ahead(d.at, 9 + (i % 3) * 2, ((i % 5) - 2) * 2.5), y: 0 }));
  const foe = g.enemies[d.foe];
  stand(foe, ahead(d.at, cfg.gap * 0.7), d.at.yaw + Math.PI);
  Object.assign(foe, { alt: 0, air: 0, float: 0, stun: 0, charge: 0 });
  d.escorts.forEach((i, k) => stand(g.enemies[i], ahead(d.at, cfg.gap * 1.5, (k ? 1 : -1) * cfg.aside * 1.4), d.at.yaw + Math.PI));
}

/** 去ったあと。機体を直し、周りの敵を戻す */
export function closeDuel(g: Game) {
  const d = g.duel;
  if (!d) return;
  for (const i of [d.foe, ...d.escorts]) asleep(g.enemies[i]);
  Object.assign(g.enemies[d.foe], { once: false, spare: false });
  for (const i of d.asleep) if (g.enemies[i].nest === undefined) g.enemies[i].respawn = cfg.wake;
  g.player.hp = g.player.maxHp;
  g.player.lost = [];
  g.duel = null;
}

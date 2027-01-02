import type { Fight, Steer } from '../attacks';
import { alive, enemyDef, partMax, partPos, place, type Enemy, type PartId } from '../enemy';
import type { GameEvent } from '../events';
import { clamp, turnToward, vec } from '../math';
import { velocityTo } from '../shots';
import type { Params, Special } from './index';
import { board, handout } from './reeler';

/** 寄る、しゃがんで部品を付ける、槌を引く、止まる、びょうを続けて打つ */
const FREE = 0;
const FIT = 1;
const WIND = 2;
const REST = 3;
const SHOOT = 4;

/** 付けていく順。何体めかで始まりをずらし、同じ群れでも手の違う物が並ぶようにする */
const ORDER: PartId[] = ['armR', 'armL', 'head'];
const turnOf = (e: Enemy) => ORDER.map((_, i) => ORDER[(i + e.id) % 3]);
/** まだ付けていない部位か。もがれた部位とは分けて数える（core/loot.ts） */
export const unfit = (e: Enemy, part: PartId) => e.mem[`no_${part}`] === 1;

/** 部品を外されていく群れか。ダンジョンの、解く流れの部屋に居る（W55） */
const undone = (e: Enemy) => !!e.power.make?.undo;

/** 生まれたときは胴と脚だけ。群れの中で、0〜2個まで付け終えた物が混ざる。群れの設定（make）があれば、そろい方はそちらで決まる */
export function begin(e: Enemy) {
  const { fit = undone(e) ? ORDER.length : e.id % 3 } = e.power.make ?? {};
  turnOf(e).forEach((k, i) => {
    if (i < fit) return;
    e.parts[k] = 0;
    e.mem[`no_${k}`] = 1;
  });
}

/**
 * 解く流れの組みかけ。初めは3つともそろっていて、時間がたつと、付けた時と逆の順に1つずつ外して帯へ戻す。見つかる前から進む。
 * 早く行くほど手ごわいが、もげる部位は多い。外している間は止まり、止められると途切れる。
 * mem の中身：loose（次に外すまで）、off（外し終えるまで）、part（外している部位の番号）
 */
export function unmake(e: Enemy, dt: number, events: GameEvent[]) {
  const m = e.mem;
  const p = enemyDef(e).special as unknown as Params;
  const cue = (name: string, k: PartId, to?: number, size?: number) => events.push({ type: 'foe', enemy: e.id, cue: name, pos: partPos(e, k), to: to === undefined ? undefined : vec(to), size });
  // 群れの中で、外れる時をずらす
  m.loose ??= p.loose + (e.id % 4) * 2.5;
  if (m.off > 0) {
    const k = ORDER[m.part];
    if (m.held || !alive(e, k)) {
      Object.assign(m, { off: 0, loose: p.peel / 2 });
      cue('keep', k);
      return;
    }
    e.vel.x = e.vel.z = 0;
    if ((m.off -= dt) > 0) return;
    Object.assign(m, { off: 0, loose: p.peel, [`no_${k}`]: 1 });
    e.parts[k] = 0;
    cue('unfitted', k, undefined, m.part);
  } else if ((m.loose -= dt) <= 0 && !m.phase) {
    const k = turnOf(e).reverse().find((q) => alive(e, q));
    if (!k) return;
    Object.assign(m, { off: p.time, part: ORDER.indexOf(k), held: 0 });
    cue('unfit', k, m.part, p.time);
  }
}

/** かがんで下がる高さ（m。拡大する前） */
const LOW = 1.35;

/** 第4話の戦いで、ヒナノの機体を外している組みかけか（core/unpick.ts） */
const posted = (e: Enemy) => !!e.power.make?.post;

/**
 * 持ち場を離れずに、彼女の機体を外す。撃たれて手を止めている間（turn）だけこちらを向き、いつもの攻撃をする。true なら仕事中。
 * mem の中身：turn（こちらを向いている残り秒数）、face（仕事の向き）、toil（外す物がある）、rush（もうすぐ外れる）、look（いまの向き）、tap（次に叩くまで）
 */
function toil(f: Fight): boolean {
  const { e, dt, t } = f;
  const m = e.mem;
  // 働く間は身をかがめ、こちらを向くと立つ
  const low = m.turn > 0 || !m.toil ? 0 : LOW;
  m.low = (m.low ?? 0) + clamp(low - (m.low ?? 0), -5 * dt, 5 * dt);
  m.ahead = m.low * 1.7;
  const at = m.turn > 0 ? Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z) : m.face;
  e.yaw = m.look = turnToward(m.look ?? e.yaw, at, 5 * dt);
  // 付け直す部品は持っていない
  m.stock = 0;
  if (m.turn > 0) return false;
  if (m.phase) {
    Object.assign(m, { phase: FREE, left: 0, swing: 0.3 });
    f.cue('ease', e.pos);
  }
  m.tap = (m.tap ?? 0.5) - dt;
  if (m.toil && m.tap <= 0) {
    m.tap = m.rush ? 0.42 : 0.95;
    f.cue('tap', place(e, [-0.8, 1.9 + m.low, 4.2]), undefined, m.rush);
  }
  return true;
}

/** 槌があれば寄り、びょうだけなら少し離れる。付ける間と打つ間は止まる */
export const trudge: Steer = (f: Fight) => {
  const { e, def, d } = f;
  const m = e.mem;
  if (posted(e)) return { near: 0, side: 0 };
  const ride = board(f, !undone(e) && ORDER.filter((k) => !alive(f.e, k)).length > 1);
  if (m.phase || m.off > 0) return { near: 0, side: 0 };
  if (ride) return ride;
  const want = alive(e, 'armR') ? 7.5 : def.move.range;
  return { near: clamp((d - want) / 6, -1, 1), side: e.strafe * 0.45 };
};

/** 手がまだ何も無ければ、体ごとぶつかりに来る */
export const shamble: Steer = (f: Fight) => {
  if (posted(f.e)) return { near: 0, side: 0 };
  const ride = board(f, !undone(f.e) && ORDER.filter((k) => !alive(f.e, k)).length > 1);
  if (f.e.mem.phase || f.e.mem.off > 0) return { near: 0, side: 0 };
  return ride ?? { near: clamp((f.d - f.def.attacks.ram.range + 2) / 12, -1, 1), side: 0 };
};

/**
 * 組みかけ。胴と脚だけで帯に載り、帯から拾って抱えた部品を、自分で付けながら戦う。
 * 付けるほど手が増えて強くなるが、もげる部位も増える。早く倒すか、付くのを待ってもぐかを選ぶ。
 * 付けられる数は stock までなので、待つほど得になり続けることは無い。
 * mem の中身：no_<部位>（まだ付けていない）、stock（残りの部品）、gift（帯でもらった部品を付けている）、fit（次に付けるまで）、part（いま付けている部位の番号）
 */
export const assemble: Special = (f, p) => {
  const { e, t, dt, d, rng } = f;
  const m = e.mem;
  if (posted(e) && toil(f)) return;
  m.stock ??= ORDER.filter((k) => unfit(e, k)).length + p.spare;
  m.fit ??= p.first + (e.id % 4) * 0.7;
  m.swing ??= 0.6;
  m.fire ??= 1 + (e.id % 3) * 0.6;
  m.left = Math.max(0, (m.left ?? 0) - dt);
  m.fit -= dt;
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  if (m.held) {
    m.held = 0;
    go(FREE, 0);
    f.cue('ease', e.pos);
  }
  if (m.off > 0) return;
  const works = (k: PartId) => alive(e, k) && e.glitch[k] <= 0;
  // 手がそろうほど、動きの間が詰まる
  const done = ORDER.filter((k) => alive(e, k)).length;
  const quick = done === 3 ? p.quick : 1;

  switch (m.phase ?? FREE) {
    case FREE: {
      m.swing -= dt;
      m.fire -= dt;
      const next = undone(e) ? undefined : turnOf(e).find((k) => !alive(e, k));
      // 帯繰りの帯に乗っていれば、流れてくる部品を、運ばれながらすぐに付ける。自分の部品は減らない
      m.gift = next && handout(f.world, e.pos) ? 1 : 0;
      if (next && (m.gift || (m.stock > 0 && m.fit <= 0))) {
        const time = p.time * (m.gift ? p.rush : 1);
        m.part = ORDER.indexOf(next);
        go(FIT, time);
        f.cue('fit', partPos(e, next), vec(m.part), time);
        break;
      }
      if (works('armR') && m.swing <= 0 && d < p.reach * 0.9 && t.pos.y - e.pos.y < p.tall) {
        go(WIND, p.wind * quick);
        f.cue('wind', partPos(e, 'armR'), undefined, p.wind * quick);
      } else if (works('armL') && m.fire <= 0 && f.sees && d < f.def.attacks.range) {
        m.shots = p.burst;
        go(SHOOT, p.aim);
        f.cue('aim', partPos(e, 'armL'), undefined, p.aim);
      }
      break;
    }
    case FIT: {
      if (m.left > 0) break;
      const k = ORDER[m.part];
      e.parts[k] = partMax(e, k);
      m[`no_${k}`] = 0;
      if (!m.gift) m.stock--;
      m.fit = p.every;
      f.cue('fitted', partPos(e, k), undefined, m.part);
      if (ORDER.every((q) => alive(e, q))) f.cue('whole', partPos(e, 'core'));
      go(REST, 0.25);
      break;
    }
    case WIND: {
      if (!works('armR')) { f.cue('ease', e.pos); go(REST, 0.3); break; }
      if (m.left > 0) break;
      const at = vec(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      const front = (t.pos.x - e.pos.x) * at.x + (t.pos.z - e.pos.z) * at.z;
      const hit = d < p.reach && front > d * 0.35 && t.pos.y - e.pos.y < p.tall;
      if (hit && t.active) f.hurt(p.hammer, at);
      f.cue(hit ? 'pound' : 'miss', place(e, [0, 0, 4.5]), at);
      m.swing = p.swing * quick;
      go(REST, p.rest * quick);
      break;
    }
    case SHOOT: {
      if (!works('armL')) { go(REST, 0.3); break; }
      if (m.left > 0) break;
      const from = place(e, [2.1, 4, 2.4]);
      f.shoot({ kind: 'rifle', pos: from, vel: velocityTo(from, f.aim, p.speed, f.spread, rng), life: p.life, damage: p.rivet * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
      f.cue('rivet', from);
      if (--m.shots > 0) { m.left = p.gap; break; }
      m.fire = p.fire * quick * (0.8 + rng() * 0.4);
      go(FREE, 0);
      break;
    }
    default:
      if (m.left <= 0) go(FREE, 0);
  }
};

export const specials = { assemble };
export const steers = { trudge, shamble };

import type { Fight, Steer } from '../attacks';
import { alive, enemyDef, partPos, place, type Enemy } from '../enemy';
import { clamp, distXZ, vec, type Vec3 } from '../math';
import { leadPoint, velocityTo } from '../shots';
import { wallBetween, type World } from '../world';
import type { Params, Special } from './index';

/** 寄って間合いを取る、向きを決めて帯を構える、帯を流す、休む */
const FREE = 0;
const LAY = 1;
const RUN = 2;
const REST = 3;
/** 口を閉じる、くわえて止める */
const SNAP = 4;
const HOLD = 5;
/** 流れの向き。体から相手へ送る、相手の側から体へ巻く */
const SEND = 1;
const WIND = -1;

const P = (r: Enemy) => enemyDef(r).special as unknown as Params;
/** いま床に出て、流れている帯か。倒れる、止められる、巻き胴をもがれると、その場で止まる */
const flows = (r: Enemy) => r.mode === 'fight' && r.mem.phase === RUN && r.stun <= 0 && r.float <= 0 && alive(r, 'armR');
/** 敷いた帯から見た位置。along は根元からの距離、side は横のずれ。体が押されても、帯は敷いた所から動かない */
function spot(r: Enemy, p: Vec3) {
  const [s, c] = [Math.sin(r.mem.yaw), Math.cos(r.mem.yaw)];
  const [x, z] = [p.x - r.mem.x, p.z - r.mem.z];
  return { along: x * s + z * c, side: x * c - z * s };
}
function under(world: World, p: Vec3): Enemy | undefined {
  if (!world.reels?.length || p.y > 0.6) return undefined;
  return world.reels.find((r) => {
    if (!flows(r)) return false;
    const { along, side } = spot(r, p);
    return along > P(r).front && along < r.mem.len && Math.abs(side) < P(r).half;
  });
}

/** 帯繰りの敷いた帯が、上に立つ物を運ぶ */
export function reelAlong(world: World, p: Vec3, dt: number) {
  const r = under(world, p);
  if (!r) return;
  const v = P(r).flow * r.mem.way * dt;
  p.x += Math.sin(r.mem.yaw) * v;
  p.z += Math.cos(r.mem.yaw) * v;
}

/**
 * 組みかけが、近くの帯繰りを頼る。居ることを知らせ、送り出す帯が出ていれば、そこへ乗りに行く。
 * bare（まだ手がほとんど無い）なら、帯が出るまで巻き胴の脇に並んで待つ。並んだ所は、まとめて叩く機会になる
 */
export function board({ e, world, d, nx, nz }: Fight, bare: boolean): ReturnType<Steer> | null {
  /** その向きへ、全力で動くときの強さ */
  const head = (x: number, z: number) => ({ near: x * nx + z * nz, side: x * nz - z * nx });
  let go: ReturnType<Steer> | null = null;
  for (const r of world.reels ?? []) {
    if (r.mode !== 'fight' || distXZ(r.pos, e.pos) > P(r).call) continue;
    r.mem.asked = 0.4;
    if (d < P(r).near) continue;
    if (flows(r) && r.mem.way === SEND) {
      const { along, side } = spot(r, e.pos);
      if (along < 0 || along > r.mem.len - 4 || Math.abs(side) > P(r).board) continue;
      // まず帯の真ん中へ寄り、乗ったら流れの先へ走る。横の向きは機体の左（+X）が正
      const [s, c] = [Math.sin(r.mem.yaw), Math.cos(r.mem.yaw)];
      const over = clamp(-side / P(r).half, -1, 1);
      const on = Math.sqrt(1 - over * over);
      go = head(over * c + on * s, -over * s + on * c);
    } else if (bare && alive(r, 'armR') && alive(r, 'armL') && r.mem.stock > 0) {
      const at = place(r, [(e.id % 2 ? 1 : -1) * (P(r).half + 2), 0, P(r).front + 2 + (e.id % 3) * 4]);
      const [x, z] = [(at.x - e.pos.x) / 4, (at.z - e.pos.z) / 4];
      const k = 1 / Math.max(1, Math.hypot(x, z));
      go = head(x * k, z * k);
    }
  }
  return go;
}
/** 立っている帯に部品が流れていれば、1つ取る。箱をもがれると流れない。1体の帯繰りが配れる数には限りがある */
export function handout(world: World, p: Vec3): boolean {
  const r = under(world, p);
  if (!r || r.mem.way !== SEND || !alive(r, 'armL') || !(r.mem.stock > 0)) return false;
  r.mem.stock--;
  return true;
}

/** 部品を放る */
function throwPart(f: Fight, p: Params) {
  const { e, t, d, rng } = f;
  const m = e.mem;
  m.toss -= f.dt;
  if (m.toss > 0 || !alive(e, 'armL') || e.glitch.armL > 0 || !f.sees || d >= f.def.attacks.range) return;
  const at = partPos(e, 'armL');
  f.shoot({ kind: 'shell', pos: at, vel: velocityTo(at, leadPoint(at, f.aim, t.vel, p.speed), p.speed, f.spread, rng), life: p.life, damage: p.chunk * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0, look: 'part' });
  f.cue('toss', at);
  m.toss = p.every * (0.8 + rng() * 0.4);
}

/** 第4話の戦い。同じ帯を、ゆっくり巻き続ける（core/unpick.ts）。部品を放るほかは、何もしない。この帯は、自機を運ばない */
function haul(f: Fight, p: Params) {
  const { e } = f;
  const m = e.mem;
  m.toss ??= 4;
  Object.assign(m, { brace: 1, yaw: 0 });
  e.yaw = 0;
  throwPart(f, p);
  if ((m.beat = (m.beat ?? 0) - f.dt) > 0) return;
  m.beat = 0.3;
  f.cue('haul', vec(e.pos.x, 0, e.pos.z + p.front), vec(0, 0, e.power.make!.pace!), m.len);
}

/** 帯を出している間は止まる。ほかの間は離れて間合いを保つ */
export const reelSteer: Steer = ({ e, def, d }) => (e.mem.phase || e.power.make?.post ? { near: 0, side: 0 } : { near: clamp((d - def.move.range) / 10, -1, 1), side: e.strafe * 0.4 });

/**
 * 帯繰り。巻いて持ち歩く帯を床へまっすぐ繰り出し、上の物を運ぶ。
 * 組みかけが近くに居れば、送り出す。乗った組みかけは滑って詰め、流れてくる部品を、止まらずに付ける。
 * 居なければ逆に巻いて、乗っている相手を口まで引き寄せて挟む。帯は跳ぶか、横へ出れば外せる。
 * 帯に乗らない相手には、箱の部品を放る。
 * mem の中身：phase と left（いまの段と残り秒数）、x、z、yaw、len（帯の根元、向き、長さ）、way（流れの向き）、asked（組みかけに頼られている残り秒数）、stock（配れる部品）、brace（床をつかんでいる）
 */
export const unreel: Special = (f, p) => {
  const { e, t, dt, d, world, rng } = f;
  const m = e.mem;
  if (e.power.make?.post) return haul(f, p);
  const reels = (world.reels ??= []);
  if (!reels.includes(e)) reels.push(e);
  m.stock ??= p.stock;
  m.wait ??= p.first;
  m.toss ??= 2;
  m.asked = Math.max(0, (m.asked ?? 0) - dt);
  m.left = Math.max(0, (m.left ?? 0) - dt);
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const stop = (rest: number) => {
    f.cue('stop', e.pos);
    m.wait = p.wait * (0.8 + rng() * 0.4);
    go(REST, rest);
  };
  if (m.held) {
    m.held = 0;
    stop(0.3);
  }
  const drum = alive(e, 'armR') && e.glitch.armR <= 0;
  const from = (n: number) => vec(m.x + Math.sin(m.yaw) * n, e.pos.y, m.z + Math.cos(m.yaw) * n);
  /** 口の届く所に居るか。床から跳んでいれば外れる */
  const inMouth = () => {
    const { along, side } = spot(e, t.pos);
    return t.active && along > 0 && along < p.bite && Math.abs(side) < p.half && t.pos.y - e.pos.y < 3;
  };
  const flow = () => f.cue('flow', from(p.front), vec(m.way, m.way === SEND && alive(e, 'armL') && m.stock > 0 ? 1 : 0, p.flow), m.len);

  // 部品を放る。帯を構える間だけは手が空かない
  if (m.phase === LAY || m.phase === SNAP || m.phase === HOLD) m.toss -= dt;
  else throwPart(f, p);

  switch (m.phase ?? FREE) {
    case FREE: {
      m.wait -= dt;
      if (!drum || m.wait > 0 || !f.sees || d > p.length) break;
      // 巻いても届かない、高い所の相手には出さない
      const way = m.asked > 0 ? SEND : WIND;
      if (way === WIND && t.pos.y - e.pos.y > 8) break;
      Object.assign(m, { yaw: Math.atan2(f.nx, f.nz), x: e.pos.x, z: e.pos.z });
      const want = way === SEND ? Math.max(p.front + 10, d - 3) : Math.min(p.length, d + 12);
      // 建物の手前で止める
      const a = vec(e.pos.x, e.pos.y + 1, e.pos.z);
      const wall = wallBetween(world, a, { ...from(want), y: a.y });
      const len = Math.min(want, wall ? wall.t * want - 1 : want);
      if (len < p.front + 8) break;
      Object.assign(m, { way, len });
      go(LAY, p.lay);
      e.vel.x = e.vel.z = 0;
      f.cue('lay', from(p.front), vec(way, 0, p.lay), len);
      break;
    }
    case LAY:
      if (!drum) { stop(0.4); break; }
      if (m.left > 0) break;
      go(RUN, p.run);
      m.beat = 0.3;
      flow();
      break;
    case RUN: {
      if (!drum || m.left <= 0) { stop(0.6); break; }
      if ((m.beat -= dt) <= 0) {
        m.beat = 0.3;
        flow();
      }
      if (m.way !== WIND || !inMouth()) break;
      go(SNAP, p.snap);
      f.cue('snap', from(p.front));
      break;
    }
    case SNAP: {
      if (m.left > 0) break;
      if (!inMouth()) { stop(1.1); break; }
      const dir = vec(Math.sin(m.yaw), 0, Math.cos(m.yaw));
      f.hurt(p.press, dir);
      f.cue('bite', from(p.bite - 1), dir);
      go(HOLD, p.hold);
      break;
    }
    case HOLD:
      if (m.left > 0) break;
      // 材料に合わない物は、口から吐き出す（W53）
      if (inMouth()) f.shove(vec(Math.sin(m.yaw) * p.spit, 9, Math.cos(m.yaw) * p.spit));
      f.cue('spit', from(p.bite));
      stop(1.1);
      break;
    default:
      if (m.left <= 0) go(FREE, 0);
  }
  // 出している間は向きを変えない。見えている帯と、運ばれる向きをそろえるため
  // 足で床をつかみ、街の帯にも流されない
  m.brace = (m.phase ?? FREE) === FREE || m.phase === REST ? 0 : 1;
  if (m.brace) e.yaw = m.yaw;
};

export const specials = { unreel };
export const steers = { reel: reelSteer };

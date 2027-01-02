import type { Fight, Steer } from '../attacks';
import { alive, enemyDef, place, type Enemy } from '../enemy';
import { clamp, distXZ, vec, type Vec3 } from '../math';
import { fits, lower, onPlate, ownPlates, raise, square, THICK, traps, type Plate } from '../plates';
import { velocityTo } from '../shots';
import { blocked, type World } from '../world';
import type { Params, Special } from './index';

/** 間合いを取る、床を突く、起きるのを待つ、びょうで留める、中の床をはね上げる、休む */
export const FREE = 0;
export const PLANT = 1;
export const LIFT = 2;
export const PIN = 3;
export const SPRING = 4;
export const REST = 5;

const P = (e: Enemy) => enemyDef(e).special as unknown as Params;
const sizeOf = (e: Enemy) => enemyDef(e).radius * enemyDef(e).scale;
const coverOf = (world: World, e: Enemy) => ownPlates(world, e.id).find((p) => p.role === 'cover');
const wallsOf = (world: World, e: Enemy) => ownPlates(world, e.id).filter((p) => p.role === 'wall');

/** 自分の板が、相手とのあいだに立っているか */
function screened(cover: Plate | undefined, e: Enemy, t: Vec3): boolean {
  if (!cover) return false;
  const me = onPlate(cover, e.pos);
  const you = onPlate(cover, t);
  // 相手が板の表側に居て、まっすぐ結んだ線が板を横切る
  if (me.out > 0 || you.out < 0) return false;
  const k = -me.out / (you.out - me.out || 1);
  return Math.abs(me.side + (you.side - me.side) * k) < cover.half;
}

/** 陰に入る板があれば、その裏で相手と反対の側へ寄り続ける。無ければ間合いを取る */
export const lurk: Steer = (f: Fight) => {
  const { e, def, d, nx, nz, t, world } = f;
  const m = e.mem;
  const cover = coverOf(world, e);
  if (screened(cover, e, t.pos)) {
    // 自分の板で見えないのは、隠れているから。迷って歩き出したり、板に体当たりしたりしない
    f.way = null;
    e.hidden = 0;
    if (m.phase && m.phase !== REST) return { near: 0, side: 0 };
    const you = onPlate(cover!, t.pos);
    const back = sizeOf(e) + THICK + P(e).room;
    const side = clamp((-you.side * back) / Math.max(you.out, 4), -P(e).lean, P(e).lean);
    const [x, z] = [cover!.x - cover!.ux * back + cover!.uz * side - e.pos.x, cover!.z - cover!.uz * back - cover!.ux * side - e.pos.z];
    const k = Math.min(1, Math.hypot(x, z) / 2) / (Math.hypot(x, z) || 1);
    return { near: (x * nx + z * nz) * k, side: (x * nz - z * nx) * k };
  }
  if (m.phase && m.phase !== REST) return { near: 0, side: 0 };
  return { near: clamp((d - def.move.range) / 10, -1, 1), side: e.strafe * 0.25 };
};

/**
 * 敷き手。床の板を起こし、並べ、びょうで留める。
 * 初めに自分の前へ1枚起こし、その陰から出ない。次に、相手の逃げる側、反対の側、後ろの順に起こして囲み、
 * 起きた板をびょうで留めて長く残し、まだ中に居れば、足元の床をはね上げる。
 * 板は撃つか斬れば壊せて、囲いの角と手前はいつも空いている。回り込まれると、少し間を置いて、自分の前を起こし直す。
 * mem の中身：phase と left（段と残り秒数）、wait（次に囲むまで）、cool（自分の前を起こし直せるまで）、x と z（囲いの真ん中）、
 * next と shots（次に留める板の順番と、残りのびょう）、loose（宙の相手へじかに打つまで）、burst（その残り）
 */
export const pave: Special = (f, p) => {
  const { e, t, dt, d, rng, world } = f;
  const m = e.mem;
  m.wait ??= p.first;
  m.cool ??= 0;
  m.loose ??= p.every;
  m.left = Math.max(0, (m.left ?? 0) - dt);
  m.cool = Math.max(0, m.cool - dt);
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const rest = (k = 1) => {
    m.wait = p.wait * (0.8 + rng() * 0.4);
    go(REST, p.rest * k);
    f.cue('ease', e.pos);
  };
  if (m.held) {
    m.held = 0;
    rest();
  }
  const pry = alive(e, 'armR') && e.glitch.armR <= 0;
  const nail = alive(e, 'armL') && e.glitch.armL <= 0;
  const inside = { half: p.half, h: p.h };
  const cover = coverOf(world, e);
  const safe = screened(cover, e, t.pos);
  // 床から離れた相手には、床を起こしても届かない
  const high = t.pos.y - e.pos.y > 7;
  const base = { by: e.id, ...inside, hp: p.hp * e.power.hp, fling: p.fling, left: p.stay, hold: p.hold };

  /** 自分の前の床を起こす。狭い所では、横へずらすか、幅を詰める */
  const screen = () => {
    const s = square(f.nx, f.nz);
    const far = sizeOf(e) + THICK + p.room;
    const lean = clamp((s.x ? f.nz / Math.abs(f.nx) : f.nx / Math.abs(f.nz)) * far, -p.half * 0.6, p.half * 0.6);
    for (const half of [p.half, p.half * 0.7]) for (const off of [lean, 0, lean + 2.5, lean - 2.5]) {
      const spot = { x: e.pos.x + s.x * far + (s.x ? 0 : off), z: e.pos.z + s.z * far + (s.z ? 0 : off), ux: s.x, uz: s.z, half, h: p.h };
      if (!fits(world, spot) || traps(world, spot, t.pos)) continue;
      if (cover) lower(world, cover, f.events);
      raise(world, { ...base, ...spot, role: 'cover', mark: p.quick, left: p.keep, damage: p.flip * e.power.damage }, f.events);
      f.cue('scoop', place(e, [0, 0, 3.5]), undefined, p.quick);
      m.cool = p.cool;
      return true;
    }
    m.cool = 1.2;
    return false;
  };
  /** 囲う板。逃げている側から順に起こす */
  const fence = () => {
    const k = Math.min(1, p.lead / (Math.hypot(t.vel.x, t.vel.z) * p.ahead || 1));
    // 目が無いと、起こす所がずれる
    const miss = alive(e, 'head') && e.glitch.head <= 0 ? 0 : p.miss;
    m.x = t.pos.x + t.vel.x * p.ahead * k + (rng() - 0.5) * 2 * miss;
    m.z = t.pos.z + t.vel.z * p.ahead * k + (rng() - 0.5) * 2 * miss;
    const s = square(f.nx, f.nz);
    const sides = [{ x: s.z, z: -s.x }, { x: -s.z, z: s.x }, s].sort((a, b) => b.x * t.vel.x + b.z * t.vel.z - a.x * t.vel.x - a.z * t.vel.z);
    for (const p0 of wallsOf(world, e)) lower(world, p0, f.events);
    let n = 0;
    for (const u of sides) {
      const spot = { x: m.x + u.x * p.ring, z: m.z + u.z * p.ring, ux: u.x, uz: u.z, ...inside };
      if (!fits(world, spot) || traps(world, spot, t.pos)) continue;
      raise(world, { ...base, ...spot, role: 'wall', mark: p.mark + n++ * p.gap, damage: p.flip * e.power.damage }, f.events);
    }
    return n;
  };
  const muzzle = () => place(e, [2.1, 6.5, 1.6]);
  const rivet = (from: Vec3, to: Vec3, life: number) => {
    f.shoot({ kind: 'rifle', pos: from, vel: velocityTo(from, to, p.speed, 0.004, rng), life, damage: p.rivet * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
    f.cue('rivet', from, to);
  };

  // 床の板が届かない、宙や屋根の上の相手にだけ、びょうをじかに打つ
  m.loose -= dt;
  if (nail && !m.burst && m.loose <= 0 && high && d < f.def.attacks.range) {
    m.burst = p.loose;
    m.loose = p.aim;
    f.cue('aim', muzzle(), undefined, p.aim);
  } else if (m.burst && m.loose <= 0) {
    if (!nail) m.burst = 0;
    else {
      rivet(muzzle(), f.aim, p.life);
      m.burst--;
      m.loose = m.burst ? p.quickfire : p.every * (0.8 + rng() * 0.4);
    }
  }

  switch (m.phase ?? FREE) {
    case FREE: {
      m.wait -= dt;
      if (!pry || high) break;
      if (!safe && m.cool <= 0 && d < p.reach) {
        if (screen()) go(REST, p.quick + 0.3);
        break;
      }
      if (m.wait > 0 || d > p.reach || d < p.near) break;
      go(PLANT, p.wind);
      f.cue('plant', place(e, [0, 0, 3.5]), undefined, p.wind);
      break;
    }
    case PLANT: {
      if (!pry) { rest(); break; }
      if (m.left > 0) break;
      const n = fence();
      f.cue('pound', place(e, [0, 0, 3.5]), vec(m.x, 0, m.z), n);
      if (n) go(LIFT, p.mark + (n - 1) * p.gap + 0.12);
      else { m.left = p.aim; m.phase = SPRING; m.shots = 0; }
      break;
    }
    case LIFT:
      if (m.left > 0) break;
      if (!pry) { rest(); break; }
      m.next = 0;
      m.shots = p.burst;
      go(PIN, p.aim);
      f.cue('aim', muzzle(), undefined, p.aim);
      break;
    case PIN: {
      if (m.left > 0) break;
      const walls = wallsOf(world, e).filter((k) => k.up);
      const w = walls[m.next];
      if (!w || !nail) {
        m.shots = 0;
        go(SPRING, 0.15);
        break;
      }
      const from = muzzle();
      const to = vec(w.x - w.ux * THICK, 1 + m.shots * 1.35, w.z - w.uz * THICK);
      // 板までのあいだに建物や別の板があれば、そこは留められない
      const near = vec(from.x + (to.x - from.x) * 0.96, from.y + (to.y - from.y) * 0.96, from.z + (to.z - from.z) * 0.96);
      if (blocked(world, from, near)) {
        m.next++;
        m.shots = p.burst;
        break;
      }
      const time = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) / p.speed;
      rivet(from, to, time);
      m.left = p.quickfire;
      if (--m.shots > 0) break;
      w.pinIn = Math.max(0.01, time);
      m.next++;
      m.shots = p.burst;
      m.left = p.quickfire * 1.8;
      break;
    }
    case SPRING: {
      if (m.left > 0) break;
      if (m.shots) { rest(); break; }
      // まだ囲いの中に居れば、足元の床をはね上げる。抜けていれば、そのまま長く止まる
      if (!pry || high || !t.active || distXZ(t.pos, vec(m.x, 0, m.z)) > p.ring + 1.5) { rest(1.35); break; }
      const s = square(f.nx, f.nz);
      raise(world, { ...base, role: 'flip', half: p.wide, h: p.deep, x: t.pos.x - s.x * p.deep * 0.5, z: t.pos.z - s.z * p.deep * 0.5, ux: s.x, uz: s.z, mark: p.spring, left: 0.5, damage: p.launch * e.power.damage, fling: p.fling * 1.3 }, f.events);
      f.cue('scoop', place(e, [0, 0, 3.5]), undefined, p.spring);
      m.shots = 1;
      go(SPRING, p.spring + 0.2);
      break;
    }
    default:
      if (m.left <= 0) go(FREE, 0);
  }
  // 床を突いている間は踏ん張り、帯にも流されない
  m.brace = safe || (m.phase && m.phase !== REST) ? 1 : 0;
};

export const specials = { pave };
export const steers = { lurk };

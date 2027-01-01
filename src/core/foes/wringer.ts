import type { Fight, Steer } from '../attacks';
import { alive, type Enemy, type PartId } from '../enemy';
import { clamp, lerp, turnToward, vec, wrapAngle } from '../math';
import { wallBetween, type Block } from '../world';
import type { Params, Special } from './index';

/** 水の塊を四方から挟む、まったく同じ4枚の板。上から見て右回りの順 */
export const PLATES: PartId[] = ['head', 'armL', 'legs', 'armR'];
/** 水を吸って膨らむ、圧し縮めて床へ沈む、刃を回す、浮いた相手へ1本を振り上げる、空になって軽い、縮められずに叩きつける */
export const DRAW = 0;
export const PRESS = 1;
export const CUT = 2;
export const RISE = 3;
export const REST = 4;
export const SPILL = 5;
/** 水の壁へ向かう、壁の中を走って別の面から飛び出す */
export const SEEK = 6;
export const SWIM = 7;
/** 刃 i は、板 i と板 i+1 の隙間から出る */
export const slitYaw = (i: number) => Math.PI / 4 + (i * Math.PI) / 2;

const works = (e: Enemy, part: PartId) => alive(e, part) && e.glitch[part] <= 0;
/** 両隣の板がそろっている隙間だけ、圧が逃げずに刃になる */
export const blades = (e: Enemy): boolean[] => PLATES.map((p, i) => works(e, p) && works(e, PLATES[(i + 1) % 4]));

/** 満ちるまでは軽く、よく滑る。縮めている間は重くて動けない。刃が出せなくなると、水をかぶせに寄ってくる */
export const wringSteer: Steer = ({ e, def, d, nx, nz }) => {
  const { phase } = e.mem;
  if (phase === SEEK) {
    const [x, z] = [e.mem.inX - e.pos.x, e.mem.inZ - e.pos.z];
    const l = Math.hypot(x, z) || 1;
    return { near: ((x * nx + z * nz) / l) * 1.7, side: ((x * nz - z * nx) / l) * 1.7 };
  }
  if (phase === SWIM) return { near: 0, side: 0 };
  if (phase === PRESS || phase === CUT || phase === RISE || phase === SPILL) return { near: 0, side: 0 };
  if (!blades(e).some(Boolean)) return { near: d > 5 ? 1 : 0, side: 0 };
  return { near: clamp((d - def.move.range) / 10, -1, 1), side: e.strafe * (phase === REST ? 0.4 : 0.8) };
};

/** 刃が壁で止まるまでの長さの割合 */
function reach(f: Fight, yaw: number, length: number) {
  const { pos, alt } = f.e;
  const y = pos.y - alt + 1.3;
  return wallBetween(f.world, vec(pos.x, y, pos.z), vec(pos.x + Math.sin(yaw) * length, y, pos.z + Math.cos(yaw) * length))?.t ?? 1;
}

/** 塊の外まわりの点。k は 0〜1 で一周し、外向きも返す */
function rim(b: Block, k: number) {
  const q = (k % 1) * 4;
  const u = (q % 1) * 2 - 1;
  const [nx, nz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(q)];
  return { x: b.x + (nx ? nx * b.hx : u * (b.hx - 6)), z: b.z + (nz ? nz * b.hz : u * (b.hz - 6)), nx, nz };
}
const clampIn = (b: Block, x: number, z: number, inset: number) => ({ x: clamp(x, b.x - b.hx + inset, b.x + b.hx - inset), z: clamp(z, b.z - b.hz + inset, b.z + b.hz - inset) });

/** 近くに水の塊があり、相手の手ごろな距離へ抜けられるなら、飛び込む先と出る所を決める */
function plan(f: Fight, p: Params): boolean {
  const { e, t, world, rng } = f;
  const m = e.mem;
  const body = f.def.radius * f.def.scale;
  const gap = (b: Block) => Math.hypot(Math.max(0, Math.abs(e.pos.x - b.x) - b.hx), Math.max(0, Math.abs(e.pos.z - b.z) - b.hz));
  // 近い塊から順に、出る所のある物を探す
  for (const b of world.blocks.filter((k) => k.kind === 'water' && gap(k) < p.seek).sort((a, c) => gap(a) - gap(c))) {
    const outs = Array.from({ length: 32 }, () => rim(b, rng())).filter((q) => {
      const [x, z] = [q.x + q.nx * (body + 1.5), q.z + q.nz * (body + 1.5)];
      const far = Math.hypot(x - t.pos.x, z - t.pos.z);
      return far > p.outNear && far < p.outFar && Math.hypot(x, z) < world.radius - body && !world.blocks.some((k) => k !== b && !k.base && Math.abs(x - k.x) < k.hx + body && Math.abs(z - k.z) < k.hz + body);
    });
    // 入った所から遠い面ほど、不意を突ける
    const [o] = outs.sort((a, c) => Math.hypot(c.x - e.pos.x, c.z - e.pos.z) - Math.hypot(a.x - e.pos.x, a.z - e.pos.z));
    if (!o) continue;
    const at = clampIn(b, e.pos.x, e.pos.z, 4);
    Object.assign(m, { block: b.id ?? 0, inX: at.x, inZ: at.z, outX: o.x, outZ: o.z, nx: o.nx, nz: o.nz, body });
    return true;
  }
  return false;
}

/**
 * 絞り。水を床から吸い、4枚の板で圧し縮め、板の隙間から細い刃にして噴く。
 * 刃は機体ごと回るので、跳び越えるか、刃と刃の間を一緒に回る。壁の陰には届かない。1枚もぐと両隣の刃が消える。
 * 縮めている間か切っている間に板をもぐと、水がそこから噴き出して大きくひるむ。冷やすと水が凍り、溶けるまで縮められない。
 * 近くに水の塊があると、飛び込んで中を走り、別の面から出て切りつける。中にいる間は弾が届かない。
 * 雷は抱えた水を伝って全身に回る。塊の中で感電すると、外へ弾き出される。
 * wet は塊の中にいる印（壁に押し戻されない）。in と out は出入りする所、turnN は何回めか。
 * mem の中身：phase と left（いまの段と残り秒数）、way（回る向き）、b0〜3（刃の長さの割合。0 は出ていない）、again（次に当たるまで）、
 * one と aim と tip（振り上げる刃、向き、上げた角度）、air、had（前のコマの板の数）、ice
 */
export const wring: Special = (f, p) => {
  const { e, t, dt, d, rng } = f;
  const m = e.mem;
  const floor = e.pos.y - e.alt;
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const dry = () => PLATES.forEach((_, i) => (m[`b${i}`] = 0));
  const draw = (k: number) => {
    dry();
    go(DRAW, k);
    f.cue('draw', e.pos, undefined, k);
  };
  if (m.phase === undefined) draw(p.first);
  const had = PLATES.filter((r) => alive(e, r)).length;
  // 圧のかかっている間に板をもがれると、水がいっぺんに逃げる
  const tight = m.phase === PRESS || m.phase === CUT || m.phase === RISE;
  if (m.had > had && tight) {
    f.cue('burst', e.pos);
    e.stun = Math.max(e.stun, p.burst);
    m.held = 0;
    m.had = had;
    return draw(p.draw);
  }
  m.had = had;
  if (m.held) {
    m.held = m.wet = 0;
    if (tight || m.phase === SPILL) f.cue('ease', e.pos);
    draw(p.draw);
  }
  // 抱えた水が電気を通す。1か所の不具合が全身に回る
  m.zap = Math.max(0, (m.zap ?? 0) - dt);
  const soaked = m.wet || tight || m.phase === SPILL || (m.phase === DRAW && m.left < p.draw * 0.5);
  if (soaked && m.zap <= 0 && (PLATES.some((r) => e.glitch[r] > 0) || e.glitch.core > 0 || f.events.some((k) => k.type === 'damage' && k.enemy === e.id && k.attr === 'thunder'))) {
    m.zap = p.zap;
    for (const r of PLATES) if (alive(e, r)) e.glitch[r] = Math.max(e.glitch[r], p.shock);
    e.stun = Math.max(e.stun, m.wet ? p.shock * 1.5 : p.shock);
    f.cue('shock', e.pos, undefined, m.wet ? 2 : 1);
    m.wet = 0;
    return draw(p.draw);
  }
  // 水が凍っている間は、吸うことも縮めることもできない
  const ice = (m.phase === DRAW || m.phase === PRESS) && e.chill.core + PLATES.reduce((v, r) => v + e.chill[r], 0) > 0 ? 1 : 0;
  if (ice !== (m.ice ?? 0)) f.cue(ice ? 'freeze' : 'thaw', e.pos);
  m.ice = ice;
  if (ice) return;

  m.air = t.pos.y - floor > p.sky ? (m.air ?? 0) + dt : 0;
  m.left -= dt;
  // 水の重さで床へ沈む
  if (tight || m.phase === SPILL) e.alt += (0.1 - e.alt) * Math.min(1, dt * 9);
  const live = blades(e);

  switch (m.phase) {
    case DRAW:
      if (m.left > 0 || !had) break;
      if (!live.some(Boolean)) {
        if (d > p.spill * 0.8) break;
        go(SPILL, p.spillWarn);
        f.zone(vec(e.pos.x, floor, e.pos.z), p.spill, p.spillWarn, p.spillDamage);
        f.cue('spill', { ...e.pos, y: floor }, undefined, p.spillWarn);
        break;
      }
      if (d > f.def.attacks.range) break;
      // 出会い頭は、潜って不意を突く。続けては潜らない
      m.turnN = (m.turnN ?? 0) + 1;
      if (m.turnN % 2 === 1 && m.air <= 0 && plan(f, p)) {
        go(SEEK, p.seekTime);
        break;
      }
      m.way = rng() < 0.5 ? -1 : 1;
      m.up = m.air > p.patience ? 1 : 0;
      if (m.up) {
        // いちばん近い隙間を、相手へ向ける
        const to = Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z);
        const off = (i: number) => Math.abs(wrapAngle(to - e.yaw - slitYaw(i)));
        m.one = [0, 1, 2, 3].filter((i) => live[i]).sort((a, b) => off(a) - off(b))[0];
      }
      go(PRESS, p.press);
      m.aim = e.yaw;
      f.cue('press', { ...e.pos, y: floor }, undefined, p.press);
      break;
    case SEEK: {
      const b = f.world.blocks.find((k) => k.id === m.block);
      if (!b || m.left <= 0) {
        draw(0.4);
        break;
      }
      if (Math.abs(e.pos.x - b.x) > b.hx + m.body + 2 || Math.abs(e.pos.z - b.z) > b.hz + m.body + 2) break;
      Object.assign(m, { wet: 1, x0: e.pos.x, z0: e.pos.z, foam: 0 });
      const go1 = clampIn(b, m.outX, m.outZ, 9);
      m.swim = Math.max(p.swimMin, Math.hypot(go1.x - e.pos.x, go1.z - e.pos.z) / p.swim);
      Object.assign(m, { x1: go1.x, z1: go1.z });
      go(SWIM, m.swim + p.bulge + p.leap);
      f.cue('dive', { ...e.pos });
      break;
    }
    case SWIM: {
      const b0 = f.world.blocks.find((q) => q.id === m.block);
      if (!b0) {
        m.wet = 0;
        draw(p.draw);
        break;
      }
      const past = m.swim + p.bulge + p.leap - m.left;
      const out = { x: m.outX + m.nx * (m.body + 1.5), z: m.outZ + m.nz * (m.body + 1.5) };
      if (past < m.swim) {
        const k = past / m.swim;
        const s = k * k * (3 - 2 * k);
        // 枠が面から突き出ないよう、すぐ奥へ潜る
        const deep = clampIn(b0, lerp(m.x0, m.x1, s), lerp(m.z0, m.z1, s), 9);
        const k2 = Math.min(1, past / 0.3);
        Object.assign(e.pos, { x: lerp(lerp(m.x0, m.x1, s), deep.x, k2), z: lerp(lerp(m.z0, m.z1, s), deep.z, k2) });
        // 相手に近い側の面に、航跡が走る
        if ((m.foam -= dt) <= 0) {
          m.foam = 0.03;
          const [dx, dz] = [t.pos.x - b0.x, t.pos.z - b0.z];
          const wide = Math.abs(dx) / b0.hx > Math.abs(dz) / b0.hz;
          f.cue('wake', vec(wide ? b0.x + Math.sign(dx) * b0.hx : e.pos.x, 5, wide ? e.pos.z : b0.z + Math.sign(dz) * b0.hz), vec(wide ? Math.sign(dx) : 0, 0, wide ? 0 : Math.sign(dz)));
        }
      } else if (past < m.swim + p.bulge) {
        if (!m.near) f.cue('bulge', vec(m.outX, 5, m.outZ), vec(m.nx, 0, m.nz), p.bulge);
        m.near = 1;
        e.yaw = Math.atan2(t.pos.x - out.x, t.pos.z - out.z);
      } else {
        if (m.near) f.cue('leap', vec(m.outX, 4, m.outZ), vec(m.nx, 0, m.nz));
        m.near = 0;
        const k = Math.min(1, (past - m.swim - p.bulge) / p.leap);
        Object.assign(e.pos, { x: lerp(m.x1, out.x, k), z: lerp(m.z1, out.z, k) });
      }
      e.vel.x = e.vel.z = 0;
      if (m.left > 0) break;
      m.wet = 0;
      Object.assign(m, { way: rng() < 0.5 ? -1 : 1, up: 0, aim: e.yaw });
      go(PRESS, p.press * 0.8);
      f.cue('press', { ...e.pos, y: floor }, undefined, p.press * 0.8);
      break;
    }
    case PRESS:
      if (m.up && m.left > p.lock) m.aim = turnToward(m.aim, Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z) - slitYaw(m.one), p.track * dt);
      if (m.left > 0) break;
      m.again = m.tip = 0;
      go(m.up ? RISE : CUT, m.up ? p.rise : p.turn / p.spin);
      f.cue('cut', { ...e.pos, y: floor }, undefined, m.left);
      break;
    case CUT: {
      m.aim = wrapAngle(m.aim + m.way * p.spin * dt);
      m.again -= dt;
      const x = t.pos.x - e.pos.x;
      const z = t.pos.z - e.pos.z;
      live.forEach((on, i) => {
        const a = m.aim + slitYaw(i);
        m[`b${i}`] = on ? reach(f, a, p.length) : 0;
        if (!on || m.again > 0 || t.pos.y - floor > p.low) return;
        const along = x * Math.sin(a) + z * Math.cos(a);
        const side = Math.abs(x * Math.cos(a) - z * Math.sin(a));
        if (along < 0 || side > p.width || along > m[`b${i}`] * p.length) return;
        m.again = p.again;
        // 刃の進む向きへ払われる
        f.hurt(p.damage, vec(Math.cos(a) * m.way, 0, -Math.sin(a) * m.way));
      });
      // 刃の先が当たった所で、水が砕ける
      if ((m.foam = (m.foam ?? 0) - dt) <= 0) {
        m.foam = 0.05;
        const i = Math.floor(rng() * 4);
        const a = m.aim + slitYaw(i);
        const l = m[`b${i}`] * p.length;
        if (l > 0) f.cue('spray', vec(e.pos.x + Math.sin(a) * l, floor + 1, e.pos.z + Math.cos(a) * l));
      }
      if (m.left <= 0) empty();
      break;
    }
    case RISE: {
      const a = m.aim + slitYaw(m.one);
      const was = m.tip;
      m.tip = Math.min(p.lift, m.tip + (p.lift / p.rise) * dt);
      dry();
      if (live[m.one]) {
        m[`b${m.one}`] = m.tip < 0.25 ? reach(f, a, p.length) : 1;
        const x = t.pos.x - e.pos.x;
        const z = t.pos.z - e.pos.z;
        const along = x * Math.sin(a) + z * Math.cos(a);
        const side = Math.abs(x * Math.cos(a) - z * Math.sin(a));
        const y = t.pos.y + t.height / 2 - floor - 3;
        const tilt = Math.atan2(y, along);
        const wide = (t.height / 2 + 0.4) / (Math.hypot(along, y) || 1);
        if (!m.hit && along > 0 && side < p.width + 0.4 && Math.hypot(along, y) < p.length && tilt + wide > was && tilt - wide < m.tip && !f.world.blocks.some((b) => !b.base && Math.abs(t.pos.x - b.x) < b.hx && Math.abs(t.pos.z - b.z) < b.hz && t.pos.y < b.h)) {
          m.hit = 1;
          f.hurt(p.damage, vec(Math.sin(a), 0, Math.cos(a)));
        }
      }
      if (m.left <= 0) {
        m.hit = 0;
        empty();
      }
      break;
    }
    case SPILL:
      if (m.left <= 0) empty();
      break;
    default:
      if (m.left <= 0) draw(p.draw * (0.85 + rng() * 0.3));
  }
  // 圧している間は、自分で決めた向きにしか回らない
  if (m.phase === PRESS || m.phase === CUT || m.phase === RISE) e.yaw = m.aim;

  function empty() {
    dry();
    go(REST, p.rest);
    f.cue('ease', e.pos);
  }
};

export const specials = { wring } satisfies Record<string, (f: Fight, p: Params) => void>;
export const steers = { wring: wringSteer };

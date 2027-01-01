import type { Fight, Steer } from '../attacks';
import { place } from '../enemy';
import { clamp, vec } from '../math';
import { wallBetween } from '../world';
import type { Special } from './index';

/** 間合いを取って回る、線で狙う、弾を込める */
const FREE = 0;
const AIM = 1;
const LOAD = 2;

/** 遠い間合いを保って回る。狙う間と、弾を込める間は足を止める */
export const perch: Steer = ({ e, def, d }: Fight) => {
  const m = e.mem;
  if (m.phase) return { near: 0, side: 0 };
  return { near: clamp((d - def.move.range) / 12, -1, 1), side: (m.turn ?? 1) * 0.7 };
};

/**
 * 音で狙う長銃の機体。線を向けてから撃ち、最後の lock 秒は向きが動かない。
 * 懐に入られると斜め後ろへ跳んで離れる。撃ち切ると弾を込めるので、そこが攻めどき
 */
export const ranger: Special = (f, p) => {
  const { e, def, dt, d, aim, rng } = f;
  const m = e.mem;
  m.wait ??= p.first;
  m.flee ??= 1;
  m.hop ??= p.step;
  m.turn ??= rng() < 0.5 ? 1 : -1;
  m.shells ??= p.shells;
  m.left = Math.max(0, (m.left ?? 0) - dt);
  m.flee = Math.max(0, m.flee - dt);
  const free = (wait: number) => Object.assign(m, { phase: FREE, left: 0, fixed: 0, wait });
  const rest = () => p.wait * (0.7 + rng() * 0.6) * (m.hot ? p.hurry : 1);
  const leap = (near: number) => {
    m.turn = rng() < 0.5 ? 1 : -1;
    const [x, z] = [f.nz * m.turn - f.nx * near, -f.nx * m.turn - f.nz * near];
    const l = Math.hypot(x, z);
    Object.assign(m, { step: p.hopTime * (near ? 1 : 0.6), sx: x / l, sz: z / l, hop: p.step * (0.7 + rng() * 0.6) });
    f.cue('step', { ...e.pos }, vec(m.sx, 0, m.sz));
  };
  if (m.held) {
    Object.assign(m, { held: 0, step: 0 });
    free(0.5);
  }
  if ((m.step ?? 0) > 0) {
    m.step -= dt;
    e.vel.x = m.sx * p.hopPace;
    e.vel.z = m.sz * p.hopPace;
    return;
  }
  switch (m.phase ?? FREE) {
    case FREE: {
      if (d < p.near && m.flee === 0) {
        m.flee = p.hop;
        leap(1.1);
        m.wait = Math.max(m.wait, 0.5);
        break;
      }
      if ((m.hop -= dt) <= 0) leap(0);
      if (m.shells <= 0) {
        Object.assign(m, { phase: LOAD, left: p.load });
        f.cue('load', { ...e.pos }, undefined, p.load);
        break;
      }
      m.wait -= dt;
      if (m.wait > 0 || !f.sees || d > def.attacks.range) break;
      Object.assign(m, { phase: AIM, left: m.twice ? p.again : p.aim, fixed: 0 });
      f.cue('aim', { ...e.pos });
      break;
    }
    case AIM: {
      const from = place(e, [p.muzzleX, p.muzzleY, p.muzzleZ]);
      if (!m.fixed) {
        const l = Math.hypot(aim.x - from.x, aim.y - from.y, aim.z - from.z) || 1;
        Object.assign(m, { x: (aim.x - from.x) / l, y: (aim.y - from.y) / l, z: (aim.z - from.z) / l });
        if (m.left <= p.lock) {
          m.fixed = 1;
          f.cue('lock', from);
        }
      }
      if (m.left > 0) {
        let far = m.y < 0 ? Math.min(p.beam, from.y / -m.y) : p.beam;
        const end = (k: number) => vec(from.x + m.x * k, from.y + m.y * k, from.z + m.z * k);
        const wall = wallBetween(f.world, from, end(far));
        if (wall) far *= wall.t;
        f.cue('line', from, end(far), m.fixed);
        break;
      }
      f.shoot({ kind: 'shell', pos: from, vel: vec(m.x * p.speed, m.y * p.speed, m.z * p.speed), life: p.beam / p.speed, damage: p.damage * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
      f.cue('shot', from, vec(from.x + m.x * 30, from.y + m.y * 30, from.z + m.z * 30));
      m.shells--;
      // 残り時間が少なくなると、ときどき続けて撃つ
      m.twice = m.hot && !m.twice && rng() < 0.6 ? 1 : 0;
      free(m.twice ? 0.12 : rest());
      break;
    }
    default:
      if (m.left > 0) break;
      m.shells = p.shells;
      free(0.3);
  }
};

export const specials = { ranger };
export const steers = { perch };

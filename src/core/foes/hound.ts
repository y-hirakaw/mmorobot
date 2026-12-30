import type { Fight, Steer } from '../attacks';
import { alive, partPos, place } from '../enemy';
import { clamp, damp, turnToward, vec } from '../math';
import type { Special } from './index';

/** 走りながら回る、伏せて狙う、跳ぶ、着地して止まる */
const RUN = 0;
const CROUCH = 1;
const LEAP = 2;
const REST = 3;

/** 決まった速度で動かす。戻り値は steer の「寄る」と「回る」に直した物 */
const along = ({ nx, nz }: Fight, x: number, z: number) => ({ near: x * nx + z * nz, side: x * nz - z * nx });

/** 円を描いて走る。前脚を失うと、はって噛みつきに来る */
export const prowl: Steer = (f) => {
  const { e, def, d } = f;
  if (!alive(e, 'legs')) return { near: d > def.attacks.ram.range * 0.6 ? 1 : 0, side: 0 };
  const m = e.mem;
  if (m.phase === LEAP) return along(f, (m.dx * m.pace) / def.move.speed, (m.dz * m.pace) / def.move.speed);
  if (m.phase === CROUCH || m.phase === REST) return { near: 0, side: 0 };
  const near = clamp((d - def.move.range) / 10, -1, 1);
  return { near, side: (m.turn ?? (e.id % 2 ? 1 : -1)) * Math.sqrt(1 - near * near * 0.8) };
};

/**
 * 伏せてから飛びかかる。伏せている間は止まって相手を向き、終わる直前に、相手の動きの先へ狙いを決める。
 * 跳んだあとは曲がれないので、急加速や切り返しで外せる。外すと、しばらく動けない
 */
export const pounce: Special = (f, p) => {
  const { e, def, t, dt, d, rng } = f;
  const m = e.mem;
  const legs = alive(e, 'legs');
  m.wait ??= p.wait * (0.5 + 0.55 * (e.id % 2));
  m.left = Math.max(0, (m.left ?? 0) - dt);
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });

  if (!legs) {
    if (!m.lame) {
      m.lame = 1;
      go(RUN, 0);
      e.stun = Math.max(e.stun, p.stagger);
      f.cue('lame', partPos(e, 'legs'));
    }
    return;
  }
  // 届かない高さや建物の向こうの相手には、共通の体当たりで建物を崩しに行く
  if (f.sees && t.pos.y - e.pos.y < 5) e.ramWait = Math.max(e.ramWait, 2 * dt);

  let face = Math.atan2(e.vel.x, e.vel.z);
  let rate = p.swerve;
  switch (m.phase ?? RUN) {
    case RUN:
      if (Math.hypot(e.vel.x, e.vel.z) < 3) face = Math.atan2(f.nx, f.nz);
      m.wait -= dt;
      if (m.wait > 0 || !f.sees || d > p.far || e.glitch.legs > 0 || f.way) break;
      go(CROUCH, p.crouch);
      m.locked = 0;
      f.cue('crouch', place(e, def.parts.core.offset), undefined, p.crouch);
      break;
    case CROUCH:
      face = m.locked ? m.aim : Math.atan2(f.nx, f.nz);
      rate = p.square;
      if (!m.locked && m.left <= p.lock) {
        // 頭を壊すと、動きの先が読めない
        const read = alive(e, 'head') && !e.glitch.head ? p.read * (p.lock + d / p.pace) : 0;
        const x = t.pos.x + t.vel.x * read - e.pos.x;
        const z = t.pos.z + t.vel.z * read - e.pos.z;
        const l = Math.hypot(x, z) || 1;
        Object.assign(m, { locked: 1, aim: Math.atan2(x, z), dx: x / l, dz: z / l, pace: p.pace, time: clamp((l + p.over) / p.pace, p.short, p.long), top: clamp(t.pos.y - e.pos.y + 2, p.height, p.reachUp) });
      }
      if (m.left > 0) break;
      go(LEAP, m.time);
      m.hit = 0;
      f.cue('leap', { ...e.pos }, undefined, m.time);
      break;
    case LEAP: {
      const u = 1 - m.left / m.time;
      // 宙で止められたら、跳び直さずに落ちる
      if (m.left <= 0 || Math.abs(e.alt - (m.alt ?? 0)) > 2) {
        go(REST, m.hit ? p.rest * 0.55 : p.rest);
        m.alt = e.alt = 0;
        e.vel.x *= 0.2;
        e.vel.z *= 0.2;
        f.cue('land', { ...e.pos }, undefined, m.left);
        break;
      }
      face = m.aim;
      m.alt = e.alt = 4 * m.top * u * (1 - u);
      e.vel.x = m.dx * m.pace;
      e.vel.z = m.dz * m.pace;
      const body = place(e, def.parts.core.offset);
      if (!m.hit && Math.hypot(t.pos.x - body.x, t.pos.z - body.z) < p.reach && Math.abs(f.aim.y - body.y) < p.tall) {
        m.hit = 1;
        f.hurt(p.damage, vec(m.dx, 0, m.dz));
        f.cue('bite', body);
      }
      break;
    }
    default:
      face = m.aim;
      if (m.left > 0) break;
      go(RUN, 0);
      m.wait = p.wait * (0.8 + rng() * 0.5);
      m.turn = -(m.turn ?? (e.id % 2 ? 1 : -1));
  }
  // 走る向きへ体を向ける。共通の処理は相手を向かせるので、自分で決めた向きを上書きする
  m.yaw = turnToward(m.yaw ?? e.yaw, face, m.phase === LEAP ? 9 : rate * dt);
  e.yaw = m.yaw;
  if (m.phase === CROUCH) {
    // 滑らずに踏みとどまる
    const k = 1 - damp(p.grip, dt);
    e.vel.x *= k;
    e.vel.z *= k;
  }
};

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { pounce };
export const steers = { prowl };

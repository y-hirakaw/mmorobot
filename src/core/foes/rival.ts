import type { Fight, Steer } from '../attacks';
import { alive, partPos, place } from '../enemy';
import { clamp, vec } from '../math';
import { leadPoint, velocityTo } from '../shots';
import type { Special } from './index';

/** 間合いを取って回る、刀を引いて溜める、踏み込む、続けて撃つ、止まる */
const FREE = 0;
const WIND = 1;
const RUSH = 2;
const SHOOT = 3;
const REST = 4;

/** 間合いを保って回り続ける。溜めと、斬ったあとは足を止める */
export const dance: Steer = ({ e, def, d }: Fight) => {
  const m = e.mem;
  if (m.phase === WIND || m.phase === REST || m.phase === RUSH) return { near: 0, side: 0 };
  const near = clamp((d - def.move.range) / 10, -1, 1);
  return { near, side: (m.turn ?? 1) * (m.phase === SHOOT ? 0.5 : 0.95) };
};

/**
 * 人の乗る機体。横へ跳んで狙いを外し、踏み込んで斬り、離れれば撃つ。
 * 踏み込みは、溜めの終わりに向きを決めたら曲がれないので、横への急加速で外せる。外すと隙ができる
 */
export const duelist: Special = (f, p) => {
  const { e, def, t, dt, d, rng } = f;
  const m = e.mem;
  m.wait ??= p.first;
  m.pods ??= p.every * 0.6;
  m.hop ??= p.hop;
  m.turn ??= 1;
  m.left = Math.max(0, (m.left ?? 0) - dt);
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  // 体当たりは踏み込みが受け持つ
  if (f.sees) e.ramWait = Math.max(e.ramWait, 2 * dt);
  if (m.held) Object.assign(m, { held: 0, phase: FREE, left: 0, step: 0, wait: 0.5 });
  const pace = m.hot ? p.hurry : 1;
  const legs = alive(e, 'legs');

  // 背の誘導弾。何をしていても撃つ
  if ((m.pods -= dt) <= 0 && f.sees && d > 12) {
    const from = place(e, [m.salvo % 2 ? 1.1 : -1.1, 7, -1]);
    f.shoot({ kind: 'missile', pos: from, vel: velocityTo(from, vec(f.aim.x, f.aim.y + d * 0.5, f.aim.z), p.podSpeed, 0.2, rng), life: 4, damage: p.pod * e.power.damage, aim: null, homing: p.homing, size: 1, arm: null, blast: 0 });
    f.events.push({ type: 'enemyFire', enemy: e.id, kind: 'missile', pos: from });
    m.salvo = (m.salvo || 0) + 1;
    m.pods = m.salvo % p.pods ? p.podGap : p.every * pace;
  }

  const wind = (time: number) => {
    go(WIND, time);
    f.cue('wind', partPos(e, 'core'), undefined, time);
  };
  switch (m.phase ?? FREE) {
    case FREE: {
      if ((m.step ?? 0) > 0) {
        m.step -= dt;
        e.vel.x = m.sx * p.hopPace;
        e.vel.z = m.sz * p.hopPace;
      } else if ((m.hop -= dt) <= 0) {
        m.turn = rng() < 0.7 ? -m.turn : m.turn;
        // 横へ。離れすぎていれば斜め前へ跳ぶ
        const k = clamp((d - def.move.range) / 30, -0.4, 0.8);
        const x = f.nz * m.turn + f.nx * k;
        const z = -f.nx * m.turn + f.nz * k;
        const l = Math.hypot(x, z) || 1;
        Object.assign(m, { step: p.hopTime, sx: x / l, sz: z / l, hop: p.hop * (0.6 + rng() * 0.8) * (legs ? 1 : 2.4) * pace });
        f.cue('step', { ...e.pos }, vec(x / l, 0, z / l));
      }
      m.wait -= dt;
      if (m.wait > 0 || !f.sees) break;
      const gun = alive(e, 'armL');
      if (gun && (d > p.pace * p.long || rng() > (d < 20 ? 0.8 : 0.5))) {
        go(SHOOT, p.aim);
        m.shots = p.burst;
      } else {
        m.combo = 0;
        wind(p.wind);
      }
      break;
    }
    case WIND: {
      e.vel.x *= 1 - Math.min(1, dt * 9);
      e.vel.z *= 1 - Math.min(1, dt * 9);
      if (m.left > 0) break;
      const read = alive(e, 'head') ? p.read * (d / p.pace) : 0;
      const x = t.pos.x + t.vel.x * read - e.pos.x;
      const z = t.pos.z + t.vel.z * read - e.pos.z;
      const l = Math.hypot(x, z) || 1;
      Object.assign(m, { dx: x / l, dz: z / l, rise: clamp(t.pos.y - e.pos.y + e.alt, 0, p.climb), hit: 0 });
      go(RUSH, clamp((l + p.over) / p.pace, p.short, p.long));
      f.cue('rush', { ...e.pos }, vec(m.dx, 0, m.dz), m.left);
      break;
    }
    case RUSH: {
      e.vel.x = m.dx * p.pace;
      e.vel.z = m.dz * p.pace;
      e.yaw = Math.atan2(m.dx, m.dz);
      e.alt += (m.rise - e.alt) * Math.min(1, dt * 9);
      const body = partPos(e, 'core');
      const near = Math.hypot(t.pos.x - e.pos.x, t.pos.z - e.pos.z) < p.reach && Math.abs(f.aim.y - body.y) < p.tall;
      if (!near && m.left > 0) break;
      const armed = alive(e, 'armR');
      if (near && t.active) f.hurt(armed ? p.blade : p.kick, vec(m.dx, 0, m.dz));
      f.cue(near ? 'slash' : 'miss', body, vec(m.dx, 0, m.dz));
      e.vel.x *= 0.25;
      e.vel.z *= 0.25;
      // 熱が上がると、続けて斬り込む
      if (armed && m.combo < (m.hot ? 2 : 1) && rng() < p.chance + (m.hot ? 0.3 : 0)) {
        m.combo++;
        wind(p.again);
      } else go(REST, p.rest * (near ? 0.7 : 1));
      break;
    }
    case SHOOT: {
      if (!alive(e, 'armL')) {
        go(REST, 0.3);
        break;
      }
      if (m.left > 0) break;
      const from = place(e, [1.55, 4.4, 3]);
      f.shoot({ kind: 'shell', pos: from, vel: velocityTo(from, leadPoint(from, f.aim, t.vel, p.speed), p.speed, f.spread, rng), life: 1.2, damage: p.shot * e.power.damage, aim: null, homing: 0, size: 0.45, arm: null, blast: 0 });
      f.cue('shot', from);
      m.left = p.gap;
      if (--m.shots > 0) break;
      go(FREE, 0);
      m.wait = p.wait * (0.7 + rng() * 0.6) * pace;
      break;
    }
    default:
      if (m.left > 0) break;
      go(FREE, 0);
      m.wait = p.wait * (0.7 + rng() * 0.6) * pace;
      m.hop = Math.min(m.hop, 0.15);
  }
  // 無理に動かしている機体なので、時間が迫ると背中が焼ける
  if (m.hot && (m.fume = (m.fume ?? 0) - dt) <= 0) {
    m.fume = 0.09;
    f.cue('fume', place(e, [0, 6, -1.6]));
  }
};

export const specials = { duelist };
export const steers = { dance };

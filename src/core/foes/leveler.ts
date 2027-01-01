import type { Steer } from '../attacks';
import { alive, enemyDef, partPos, type Enemy, type PartId } from '../enemy';
import { clamp, vec } from '../math';
import { leadPoint, velocityTo } from '../shots';
import type { Special } from './index';

/** 横に並ぶ、まったく同じ4つの列。順番は機体の -X から */
const ROWS: PartId[] = ['armR', 'head', 'armL', 'legs'];
/** 熱を溜めて待つ、床に筋を示しながら流し込む、床を熱が走る、浮いた相手へ撃つ前の溜め、撃つ */
const FILL = 0;
const WARN = 1;
const RUN = 2;
const GLOW = 3;
const SPIT = 4;

/** 流している間は止まる。ほかの間は間合いを保ち、面を向けたまま少しずつ横へずれる */
export const levelSteer: Steer = ({ e, def, d }) => e.mem.phase === WARN || e.mem.phase === RUN ? { near: 0, side: 0 } : { near: clamp((d - def.move.range) / 12, -1, 1), side: e.strafe * 0.35 };

const works = (e: Enemy, part: PartId) => alive(e, part) && e.glitch[part] <= 0;

/**
 * 均し。体の中の熱を、前後の床へまっすぐ流して捨てる。筋は1列につき1本で、もいだ列の分だけ床が空く。
 * 床を伝わるので、板の陰にいても届く。跳ぶか、空いた筋へ入れば当たらない。浮いたままの相手には、列が順に撃つ。
 * mem の中身：phase と left（いまの段と残り秒数）、yaw（流す向き）、row0〜3（流している列）、far（熱の先頭までの距離）、hit、air、shot
 */
export const level: Special = (f, p) => {
  const { e, t, dt, d, rng } = f;
  const m = e.mem;
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const fill = (k: number) => {
    go(FILL, p.wait * k);
    f.cue('fill', e.pos, undefined, p.wait * k);
  };
  if (m.phase === undefined) {
    go(FILL, p.first);
    f.cue('fill', e.pos, undefined, p.first);
  }
  // 止められると、流しかけの熱は消えて溜め直しになる
  if (m.held) {
    m.held = 0;
    f.cue('ease', e.pos);
    fill(1);
  }
  const rows = ROWS.filter((r) => works(e, r));
  m.air = t.pos.y > p.sky ? (m.air ?? 0) + dt : 0;
  m.left -= dt;

  switch (m.phase) {
    case FILL:
      if (m.left > 0 || !rows.length || d > f.def.attacks.range) break;
      if (m.air > p.patience && f.sees) {
        go(GLOW, p.glow);
        f.cue('glow', e.pos, undefined, p.glow);
        break;
      }
      go(WARN, p.warn);
      m.yaw = e.yaw;
      ROWS.forEach((r, i) => (m[`row${i}`] = works(e, r) ? 1 : 0));
      f.cue('warn', { ...e.pos, y: e.pos.y - e.alt }, undefined, p.warn);
      break;
    case WARN:
      // 流し終わる前にもげば、その列の筋は消える
      ROWS.forEach((r, i) => { if (!works(e, r)) m[`row${i}`] = 0; });
      if (m.left > 0) break;
      go(RUN, p.length / p.front);
      m.far = m.hit = 0;
      f.cue('run', { ...e.pos, y: e.pos.y - e.alt });
      break;
    case RUN: {
      // 走っている途中でもいでも、その列の熱は消える
      ROWS.forEach((r, i) => { if (!works(e, r)) m[`row${i}`] = 0; });
      const was = m.far;
      m.far += p.front * dt;
      const x = t.pos.x - e.pos.x;
      const z = t.pos.z - e.pos.z;
      const along = x * Math.sin(m.yaw) + z * Math.cos(m.yaw);
      const side = x * Math.cos(m.yaw) - z * Math.sin(m.yaw);
      const far = Math.abs(along);
      const row = ROWS.findIndex((r, i) => m[`row${i}`] && Math.abs(side - enemyDef(e).parts[r]!.offset[0] * enemyDef(e).scale) < p.half);
      if (!m.hit && row >= 0 && far <= m.far && far >= was - 2 && t.pos.y - (e.pos.y - e.alt) < p.low) {
        m.hit = 1;
        const s = Math.sign(along) || 1;
        f.hurt(p.damage, vec(Math.sin(m.yaw) * s, 0, Math.cos(m.yaw) * s));
      }
      if (m.left <= 0) {
        f.cue('ease', e.pos);
        fill(0.85 + rng() * 0.3);
      }
      break;
    }
    case GLOW:
      if (m.left > 0) break;
      go(SPIT, 0);
      m.shot = 0;
      break;
    default: {
      if (m.left > 0) break;
      while (m.shot < ROWS.length && !works(e, ROWS[m.shot])) m.shot++;
      if (m.shot >= ROWS.length) {
        f.cue('ease', e.pos);
        fill(1);
        break;
      }
      const from = partPos(e, ROWS[m.shot++]);
      f.shoot({ kind: 'shell', pos: from, vel: velocityTo(from, leadPoint(from, f.aim, t.vel, p.speed), p.speed, f.spread, rng), life: p.life, damage: p.sting * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
      f.cue('spit', from, undefined, m.shot - 1);
      m.left = p.gap;
    }
  }
  // 流す間は向きを変えない。示した筋と、熱の走る所をそろえるため
  if (m.phase === WARN || m.phase === RUN) e.yaw = m.yaw;
};

export const specials = { level };
export const steers = { level: levelSteer };

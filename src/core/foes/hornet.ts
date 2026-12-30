import type { Fight, Steer } from '../attacks';
import { alive, place } from '../enemy';
import { damp, vec } from '../math';
import { velocityTo } from '../shots';
import { floorAt } from '../world';
import type { Special } from './index';

/** 飛び方の段。回り込む、前触れをしながら降りる、撃つ、低いまま離れる */
const ROAM = 0;
const DROP = 1;
const FIRE = 2;
const LINGER = 3;
/** 群れで散らばる角度。持ち場のある方角を中心に、1体ずつずらす（ラジアン） */
const SPREAD = [0, 1.1, -1.1, 0.55, -0.55, 1.65];

const lame = (f: Fight) => !alive(f.e, 'legs');

/** 群れで弧に広がって回り、降りている間は近づく。機関砲を失うと、低く飛んで体ごとぶつかる */
export const swarm: Steer = (f) => {
  const { e, def, t, d, nx, nz } = f;
  // 飛べるので、見えている間は建物を迂回しない
  if (f.sees && !lame(f)) f.way = null;
  if (!alive(e, 'armR')) return { near: 1, side: 0 };
  const { phase = ROAM, clock = 0 } = e.mem;
  if (phase === LINGER) return { near: d < def.move.range * 0.6 ? -0.3 : 0, side: e.id % 2 ? 0.55 : -0.55 };
  const close = phase === ROAM ? def.move.range + (e.id % 3) * 4 : def.move.range * 0.5;
  if (phase !== ROAM) return { near: Math.max(-1, Math.min(1, (d - close) / 6)), side: phase === FIRE ? 0.2 : 0 };
  const a = Math.atan2(e.home.x - t.pos.x, e.home.z - t.pos.z) + SPREAD[e.id % SPREAD.length] + Math.sin(clock * 0.7 + e.id) * 0.5;
  const x = t.pos.x + Math.sin(a) * close - e.pos.x;
  const z = t.pos.z + Math.cos(a) * close - e.pos.z;
  const l = Math.max(6, Math.hypot(x, z));
  return { near: (x * nx + z * nz) / l, side: (x * nz - z * nx) / l };
};

/**
 * 低く降りてから、機関砲を短く掃射する。撃つ前から撃ったあとまで、剣や斧の届く高さにいる。
 * 狙いは撃ち始めたときの動きの先に決めてしまうので、動きを変えれば外れる
 */
export const strafe: Special = (f, p) => {
  const { e, def, t, dt, rng } = f;
  const m = e.mem;
  m.clock = (m.clock ?? 0) + dt;
  m.wait ??= p.wait * (0.35 + 0.22 * (e.id % 4));
  m.left = Math.max(0, (m.left ?? 0) - dt);
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });

  // 翼を失うと、まず墜ちる。起き上がっても、もう高くは飛べない
  if (lame(f) && !m.fell) {
    m.fell = 1;
    e.stun = Math.max(e.stun, p.crash);
    go(ROAM, 0);
    m.wait = p.wait * 0.5;
    f.cue('fall', place(e, def.parts.core.offset));
    return;
  }

  const gun = alive(e, 'armR') && e.glitch.armR <= 0;
  if (!gun && m.phase) go(ROAM, 0);
  switch (m.phase ?? ROAM) {
    case ROAM:
      if (gun && f.sees && f.d < def.attacks.range && (m.wait -= dt) <= 0) {
        go(DROP, p.drop);
        f.cue('drop', place(e, def.parts.core.offset), undefined, p.drop);
      }
      break;
    case DROP:
      if (m.left > 0) break;
      go(FIRE, 0);
      Object.assign(m, { shots: p.count, ax: t.pos.x, ay: f.aim.y, az: t.pos.z, vx: t.vel.x, vz: t.vel.z, burst: 0 });
      break;
    case FIRE: {
      m.burst += dt;
      if (m.left > 0) break;
      const from = place(e, [p.muzzleX, p.muzzleY, p.muzzleZ]);
      const ahead = m.burst + f.d / p.speed;
      const to = vec(m.ax + m.vx * ahead, m.ay, m.az + m.vz * ahead);
      f.shoot({ kind: 'rifle', pos: from, vel: velocityTo(from, to, p.speed, f.spread, rng), life: p.life, damage: p.damage * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
      f.cue('shot', from);
      if (--m.shots > 0) m.left = p.gap;
      else go(LINGER, p.linger);
      break;
    }
    default:
      if (m.left > 0) break;
      go(ROAM, 0);
      m.wait = p.wait * (0.85 + rng() * 0.4);
  }

  // 高さ。雷で翼が狂っているときと、相手を見失ったときも低くなる
  const low = m.phase || lame(f) || !gun || e.glitch.legs > 0 || e.hidden > 1;
  const base = lame(f) ? p.limp : low ? p.low : def.move.hover! + Math.sin(m.clock * 1.3 + e.id * 2) * 0.8;
  // 建物の上では、屋根に埋まらない
  const roof = floorAt(f.world, vec(e.pos.x, 999, e.pos.z));
  if (m.alt === undefined || Math.abs(m.alt - e.alt) > 1) m.alt = e.alt;
  m.alt += (Math.max(base, roof ? roof + p.low : 0) - m.alt) * damp(p.agile, dt);
  e.alt = m.alt;
  // 頭の上を通っただけではぶつからない
  if (gun || e.alt > p.low + 1.5) e.ramWait = Math.max(e.ramWait, 2 * dt);
};

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { strafe };
export const steers = { swarm };

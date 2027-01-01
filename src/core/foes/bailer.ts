import type { Steer } from '../attacks';
import { alive, partRatio, type PartId } from '../enemy';
import { vec } from '../math';
import { leadPoint, velocityTo } from '../shots';
import type { Special } from './index';

/** 待つ、床に印を出す、水が昇り続ける */
export const WAIT = 0;
export const WARN = 1;
export const FLOW = 2;
/** 一度に昇る筋と、広がる輪の、いちばん多い数 */
export const WELLS = 6;
export const TIDES = 2;
const FRAMES: PartId[] = ['legs', 'armL', 'armR'];

/**
 * 釣瓶（つるべ）。積み残しの奥で、いまも水を昇らせている主。その場を動かない。
 * 下の枠は床から水を昇らせる。昇り始めに中に居ると突き上げられるが、昇りきったあとは、乗って高い所へ運んでもらえる。
 * 中の枠は、床を低い水の輪で払う。跳ぶか、昇る筋に乗っていれば当たらない。上の枠は、飛び続ける相手へ水の塊を落とす。
 * もいだ枠の攻撃は止まる。天辺の受け皿をもぐと枠の拍子が乱れて、しばらく動けない。
 * 水が昇っている間に雷を当てると、水を伝って全部の枠が止まる。追い詰められると、積み子を呼ぶ。
 * mem の中身：phase と left（段と残り秒数）、n と xN と zN（筋の数と場所）、tideIn と more（次の輪まで、残りの輪）、
 * tideN と hitN（輪の半径。0 は出ていない。当たったか）、air と eye と shot（飛んでいる相手を狙う間、溜め、次まで）、hatch、loose
 */
export const bail: Special = (f, p) => {
  const { e, t, dt, d, aim, rng } = f;
  const m = e.mem;
  const works = (r: PartId) => alive(e, r) && e.glitch[r] <= 0;
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const wild = partRatio(e, 'core') < p.wild || !FRAMES.some((r) => alive(e, r));
  const pace = (alive(e, 'head') ? 1 : p.slack) * (wild ? p.hurry : 1);
  const still = () => {
    Object.assign(m, { n: 0, tideIn: 0, more: 0, eye: 0 });
    f.cue('ease', e.pos);
    go(WAIT, p.wait * pace);
  };
  if (m.phase === undefined) go(WAIT, p.first);
  if (m.held) {
    m.held = 0;
    still();
  }
  if (!alive(e, 'head') && !m.loose) {
    m.loose = 1;
    e.stun = Math.max(e.stun, p.daze);
    f.cue('loose', { ...e.pos });
    return still();
  }
  // 昇る水が、床から天辺まで電気を通す
  if (m.phase === FLOW && m.n && f.events.some((k) => k.type === 'damage' && k.enemy === e.id && k.attr === 'thunder')) {
    for (const r of FRAMES) if (alive(e, r)) e.glitch[r] = Math.max(e.glitch[r], p.shock);
    e.stun = Math.max(e.stun, p.shock);
    f.cue('shock', { ...e.pos });
    return still();
  }

  m.left -= dt;
  const inWell = () => Array.from({ length: m.n ?? 0 }, (_, i) => i).some((i) => Math.hypot(t.pos.x - m[`x${i}`], t.pos.z - m[`z${i}`]) < p.well);
  switch (m.phase) {
    case WAIT: {
      if (m.left > 0 || d > f.def.attacks.range) break;
      // 1本めは走る先へ、残りは跳んで逃げ込める所へ散らす
      const n = works('legs') ? Math.min(WELLS, p.wells + (wild ? 2 : 0)) : 0;
      const room = f.world.radius - p.well - 2;
      const spots: number[][] = [];
      for (let tries = 0; spots.length < n && tries < 60; tries++) {
        const a = rng() * Math.PI * 2;
        const r = spots.length ? p.near + rng() * (p.far - p.near) : 0;
        const [x, z] = spots.length ? [t.pos.x + Math.sin(a) * r, t.pos.z + Math.cos(a) * r] : [t.pos.x + t.vel.x * p.lead, t.pos.z + t.vel.z * p.lead];
        const k = Math.min(1, room / (Math.hypot(x, z) || 1));
        const q = [x * k, z * k];
        if (Math.hypot(q[0] - e.pos.x, q[1] - e.pos.z) < p.well + p.base || (spots.length && spots.some((s) => Math.hypot(s[0] - q[0], s[1] - q[1]) < p.well * 2.4))) continue;
        if (f.world.blocks.some((b) => Math.abs(q[0] - b.x) < b.hx + p.well * 0.6 && Math.abs(q[1] - b.z) < b.hz + p.well * 0.6)) continue;
        spots.push(q);
      }
      m.n = spots.length;
      spots.forEach(([x, z], i) => {
        Object.assign(m, { [`x${i}`]: x, [`z${i}`]: z });
        f.cue('well', vec(x, 0, z), undefined, p.warn);
      });
      go(WARN, p.warn);
      if (works('armL')) Object.assign(m, { tideIn: p.warn + p.tideWait, more: wild ? TIDES : 1 });
      if (!m.n && !m.tideIn) go(WAIT, p.wait * pace);
      break;
    }
    case WARN:
      if (m.left > 0) break;
      for (let i = 0; i < m.n; i++) f.cue('gush', vec(m[`x${i}`], 0, m[`z${i}`]), undefined, p.flow);
      if (inWell() && t.pos.y < p.low * 2) {
        f.hurt(p.damage, vec(0, 1, 0));
        f.shove(vec(0, p.toss, 0));
      }
      go(FLOW, p.flow);
      break;
    default:
      // 昇りきった水は、ただの流れ。乗れば運んでもらえる
      if (inWell() && t.pos.y < p.top) f.shove(vec(0, p.lift, 0));
      if (m.left > 0) break;
      m.n = 0;
      go(WAIT, p.wait * pace * (0.85 + rng() * 0.3));
  }

  // 床を払う、低い水の輪
  if (m.more > 0 && (m.tideIn -= dt) <= 0) {
    const i = m.tide0 > 0 ? 1 : 0;
    if (works('armL')) {
      Object.assign(m, { [`tide${i}`]: p.base, [`hit${i}`]: 0 });
      f.cue('tide', { ...e.pos });
    }
    m.more--;
    m.tideIn = p.again;
  }
  for (let i = 0; i < TIDES; i++) {
    const was = m[`tide${i}`] ?? 0;
    if (!was) continue;
    const now = was + p.speed * dt;
    m[`tide${i}`] = now > f.world.radius + Math.hypot(e.pos.x, e.pos.z) ? 0 : now;
    if (m[`hit${i}`] || d < was - p.thick || d > now || t.pos.y >= p.low) continue;
    m[`hit${i}`] = 1;
    f.hurt(p.sweep, vec(f.nx, 0, f.nz));
  }

  // 飛び続ける相手を、上の枠が狙う。昇る筋に乗っている間は撃たない
  m.air = t.pos.y > p.sky && !(m.phase === FLOW && inWell()) ? (m.air ?? 0) + dt : 0;
  m.shot = Math.max(0, (m.shot ?? 0) - dt);
  if (!works('armR')) m.eye = 0;
  else if (m.eye > 0) {
    if ((m.eye -= dt) <= 0) {
      const from = vec(e.pos.x, p.spout, e.pos.z);
      for (let i = 0; i < p.volley; i++) f.shoot({ kind: 'shell', pos: from, vel: velocityTo(from, leadPoint(from, aim, t.vel, p.fly), p.fly, i ? 0.08 : 0, rng), life: 1.8, damage: p.sting * e.power.damage, aim: null, homing: 0, size: 1.5, arm: null, blast: 0 });
      f.cue('spit', from);
      m.shot = p.rest;
    }
  } else if (m.air > p.patience && m.shot <= 0) {
    m.eye = p.glint;
    f.cue('glint', vec(e.pos.x, p.spout, e.pos.z), undefined, p.glint);
  }

  m.hatch = Math.max(0, (m.hatch ?? 0) - dt);
  if (wild && m.hatch <= 0 && f.fallen('stacker') >= p.call) {
    const a = rng() * Math.PI * 2;
    for (let i = 0; i < p.call; i++) {
      const r = f.world.radius - 12;
      const pos = vec(Math.sin(a + i * 0.28) * r, 3, Math.cos(a + i * 0.28) * r);
      if (f.revive('stacker', pos)) f.cue('leap', pos);
    }
    m.hatch = p.supply;
  }
};

/** 床に据わったまま動かない */
const moor: Steer = () => ({ near: 0, side: 0 });

export const specials = { bail };
export const steers = { moor };

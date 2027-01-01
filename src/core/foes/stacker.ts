import type { Fight, Steer } from '../attacks';
import { enemyDef, type Enemy } from '../enemy';
import { clamp, lerp, turnToward, vec } from '../math';
import type { Params, Special } from './index';

/** 転がって寄る、積み場へ集まる、塔になって狙う、倒れ込む、散らばって動けない */
export const ROAM = 0;
export const GATHER = 1;
export const STAND = 2;
export const FALL = 3;
export const REST = 4;

/** 四角い水の1辺の長さ（大きさ1のとき）。見た目と同じ */
export const SIDE = 5;
export const sideOf = (e: Enemy) => SIDE * enemyDef(e).scale;
/** 同じ塔に居る仲間。下から順 */
export const pile = (mates: Enemy[], base: number) => mates.filter((m) => m.mem.base === base && m.mem.phase && m.mem.phase !== REST).sort((a, b) => a.mem.slot - b.mem.slot);

/** 積めるうちは少し離れて回り、仲間が足りなければ体ごとぶつかる */
export const tumble: Steer = (f) => {
  const { e, def, d, nx, nz } = f;
  const m = e.mem;
  if (m.phase === GATHER && m.slot > 0 && !m.pile) {
    const [x, z] = [m.x - e.pos.x, m.z - e.pos.z];
    const l = Math.hypot(x, z) || 1;
    return { near: ((x * nx + z * nz) / l) * 1.9, side: ((x * nz - z * nx) / l) * 1.9 };
  }
  if (m.phase) return { near: 0, side: 0 };
  if (!m.many) return { near: d > 3 ? 1 : 0, side: 0 };
  return { near: clamp((d - def.move.range) / 6, -1, 1), side: e.strafe * 0.8 };
};

/**
 * 積み子。群れの3体か4体が1か所へ集まり、塔に積み上がり、相手へ倒れ込む。
 * 下の1体を倒すか止めると、上に居た分が崩れ落ちて動けなくなる。塔に雷が当たると、水を伝って全部に回る。
 * 倒れる向きは途中で決まるので、横へよければ当たらない。塔の高さより遠くにも届かない。
 * mem の中身：phase と left（段と残り秒数）、wait（次に積むまで）、base と slot（塔の番号と、下から何番めか）、x と z（積み場）、
 * pile（塔に乗っている印。壁に押し戻されない）、lift（足元の高さ）、under（下に居る分の高さ）、aim（倒れる向き）、th（傾き）、many（仲間が足りている）
 */
export const stack: Special = (f, p) => {
  const { e, t, dt, d, rng } = f;
  const m = e.mem;
  const mates = f.mates();
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const side = sideOf(e);
  const leave = (wait: number) => {
    go(ROAM, 0);
    Object.assign(m, { wait, pile: 0, base: -1, th: 0 });
  };
  if (m.phase === undefined) leave(p.first * (0.7 + 0.6 * rng()));
  /** 崩れる。高い所に居たほど、落ちて長く動けない */
  const crumble = (time: number) => {
    f.cue('crumble', { ...e.pos }, undefined, m.lift ?? 0);
    leave(p.wait);
    e.stun = Math.max(e.stun, time);
  };
  if (m.held) {
    m.held = 0;
    if (m.phase) leave(p.wait);
  }
  // 転がる向きは、進む向き
  const v = Math.hypot(e.vel.x, e.vel.z);
  m.face ??= e.yaw;
  if (!m.pile && v > 2) m.face = turnToward(m.face, Math.atan2(e.vel.x, e.vel.z), 7 * dt);
  e.yaw = m.face;

  const tower = m.phase && m.phase !== REST ? pile(mates, m.base) : [];
  if (tower.length) {
    // 塔に雷が当たると、水を伝って全部が止まる
    const ids = new Set(tower.filter((k) => k.mem.pile).map((k) => k.id));
    if (m.pile && (tower.some((k) => k.mem.pile && k.glitch.core > 0) || f.events.some((k) => k.type === 'damage' && ids.has(k.enemy) && k.attr === 'thunder'))) {
      for (const k of tower) if (k.mem.pile) k.glitch.core = Math.max(k.glitch.core, p.shock);
      if (m.slot === 0) f.cue('shock', { ...e.pos }, undefined, tower.length);
      return crumble(p.shock);
    }
    // 下が居なくなるか止まると、上は崩れる
    if (m.pile && m.slot > 0 && !tower.some((k) => k.mem.slot === m.slot - 1 && k.mem.pile && k.stun <= 0)) return crumble(p.crumble);
    if (!m.pile && !tower.some((k) => k.mem.slot === 0)) leave(p.wait * 0.5);
  }

  m.left -= dt;
  switch (m.phase) {
    case ROAM: {
      const free = mates.filter((k) => !k.mem.phase && k.mode === 'fight' && k.stun <= 0 && k.float <= 0 && k.air < 0.3 && Math.hypot(k.pos.x - e.pos.x, k.pos.z - e.pos.z) < p.call);
      m.many = free.length >= p.least || mates.some((k) => k.mem.phase) ? 1 : 0;
      m.wait -= dt;
      if (m.wait > 0 || !f.sees || d > p.far || d < p.near || free.length < p.least || mates.some((k) => k.mem.phase && k.mem.phase !== REST)) break;
      // 呼んだ1体が、いちばん下になる
      const crew = [e, ...free.filter((k) => k !== e)].slice(0, p.most);
      const [low] = crew;
      let under = 0;
      crew.forEach((k, slot) => {
        Object.assign(k.mem, { phase: GATHER, left: p.gather, base: low.id, slot, x: low.pos.x, z: low.pos.z, under, pile: slot ? 0 : 1, lift: 0, hop: 0, aim: Math.atan2(t.pos.x - low.pos.x, t.pos.z - low.pos.z), ground: low.pos.y, th: 0 });
        under += sideOf(k);
      });
      f.cue('call', { ...low.pos });
      break;
    }
    case GATHER: {
      if (!m.pile) {
        const near = Math.hypot(m.x - e.pos.x, m.z - e.pos.z);
        const ready = tower.some((k) => k.mem.slot === m.slot - 1 && k.mem.pile && k.mem.hop >= 1 || (m.slot === 1 && k.mem.slot === 0));
        if (near < side * 1.5 && ready) {
          Object.assign(m, { pile: 1, hop: 0, fx: e.pos.x, fz: e.pos.z });
          f.cue('hop', { ...e.pos });
        }
      }
      if (m.pile) {
        e.vel.x = e.vel.z = 0;
        if (!m.slot) Object.assign(e.pos, { x: m.x, z: m.z });
        if (m.slot > 0 && m.hop < 1) {
          m.hop = Math.min(1, m.hop + dt / p.hop);
          const k = m.hop;
          Object.assign(e.pos, { x: lerp(m.fx, m.x, k), z: lerp(m.fz, m.z, k) });
          m.lift = m.under * k + Math.sin(k * Math.PI) * side * 0.5;
          if (k >= 1) {
            m.lift = m.under;
            f.cue('set', { ...e.pos }, undefined, m.slot);
          }
        }
        m.face = m.aim;
      }
      if (m.slot !== 0) break;
      const on = tower.filter((k) => k.mem.pile && (k.mem.hop >= 1 || !k.mem.slot));
      const full = on.length === tower.length;
      if (!full && m.left > 0) break;
      // 間に合わなかった分は置いていく。上がりかけの分も待たない
      if (on.length < p.least) {
        for (const k of tower) if (k !== e && !k.mem.pile) Object.assign(k.mem, { phase: ROAM, base: -1, wait: p.wait * 0.6 });
        if (!tower.some((k) => k.mem.pile && k.mem.slot > 0)) leave(p.wait * 0.6);
        else for (const k of tower) if (k.mem.pile && k !== e) k.stun = Math.max(k.stun, 0.5);
        break;
      }
      for (const k of tower) {
        if (on.includes(k)) Object.assign(k.mem, { phase: STAND, left: p.stand });
        else Object.assign(k.mem, { phase: ROAM, base: -1, wait: p.wait * 0.6, pile: 0 });
      }
      m.high = on.reduce((n, k) => n + sideOf(k), 0);
      f.cue('stand', { ...e.pos }, undefined, p.stand);
      break;
    }
    case STAND: {
      const low = tower[0];
      if (!low) return leave(p.wait);
      // 下の1体が向きを決め、途中で決め切る
      if (m.slot === 0) {
        if (m.left > p.lock) m.aim = turnToward(m.aim, Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z), p.track * dt);
        m.high = tower.reduce((n, k) => n + sideOf(k), 0);
        if (m.left <= 0) {
          for (const k of tower) Object.assign(k.mem, { phase: FALL, left: p.fall, aim: m.aim, half: side / 2, hit: 0 });
          f.cue('tip', { ...e.pos }, undefined, m.high);
        }
      } else m.aim = low.mem.aim;
      m.face = m.aim;
      hold();
      break;
    }
    case FALL: {
      const was = m.th;
      m.th = (Math.PI / 2) * clamp(1 - m.left / p.fall, 0, 1) ** 2;
      hold();
      if (m.slot === 0) {
        const [sx, sz] = [Math.sin(m.aim), Math.cos(m.aim)];
        const [x, z] = [t.pos.x - m.x, t.pos.z - m.z];
        const along = x * sx + z * sz - m.half;
        const across = Math.abs(x * sz - z * sx);
        const y = t.pos.y + t.height / 2 - m.ground;
        const far = Math.hypot(along, y);
        const tilt = Math.atan2(along, y);
        const wide = (t.height / 2 + side / 2) / (far || 1);
        if (!m.hit && along > -m.half && across < side * p.width && far < m.high + 1 && tilt - wide < m.th && tilt + wide > was) {
          m.hit = 1;
          f.hurt(p.damage * (tower.length / p.least), vec(sx, 0, sz));
          // 下敷きにはせず、近いほうの横へはじき出す
          const off = x * sz - z * sx >= 0 ? 1 : -1;
          f.shove(vec(sz * off * p.fling, 0, -sx * off * p.fling));
        }
      }
      if (m.left > 0) break;
      if (m.slot === 0) f.cue('crash', vec(m.x, m.ground, m.z), vec(Math.sin(m.aim), 0, Math.cos(m.aim)), m.high ?? side * 3);
      Object.assign(m, { pile: 0, lift: 0, th: 0, base: -1 });
      go(REST, p.rest);
      break;
    }
    case REST:
      if (m.left <= 0) leave(p.wait * (0.8 + rng() * 0.4));
      break;
    default:
  }

  /** 塔の中の自分の場所。塔は、下の1体の前の縁を軸に、ひとかたまりで傾く */
  function hold() {
    e.vel.x = e.vel.z = 0;
    const low = tower[0];
    const half = low ? sideOf(low) / 2 : side / 2;
    const up = m.under + side / 2;
    const [c, s] = [Math.cos(m.th), Math.sin(m.th)];
    const ahead = half - half * c + up * s;
    e.pos.x = m.x + Math.sin(m.aim) * ahead;
    e.pos.z = m.z + Math.cos(m.aim) * ahead;
    m.lift = Math.max(0, half * s + up * c - side / 2);
  }
};

export const specials = { stack } satisfies Record<string, (f: Fight, p: Params) => void>;
export const steers = { tumble };

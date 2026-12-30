import type { Steer } from '../attacks';
import { alive, place } from '../enemy';
import { clamp, vec } from '../math';
import { wallBetween } from '../world';
import type { Special } from './index';

/** 遠くで足を止めて狙い、撃つと横へ走って場所を移す。寄られると下がり続ける */
export const sniperSteer: Steer = ({ e, def, d, sees }) => {
  const near = clamp((d - (sees ? def.move.range : def.attacks.ram.range)) / 14, -1, 1);
  return e.mem.shift > 0 ? { near: near * 0.6, side: e.mem.side } : { near: near * (sees ? 0.45 : 1), side: 0 };
};

/** 赤い線で狙ってから、重い一発を撃つ。最後の lock 秒は向きが動かないので、横へ動けば外れる */
export const sniper: Special = (f, p) => {
  const { e, def, dt, d, aim, rng } = f;
  const m = e.mem;
  m.shift = Math.max(0, (m.shift ?? 0) - dt);
  if (!alive(e, 'armR') || e.glitch.armR > 0) {
    m.on = 0;
    return;
  }
  if (!m.on) {
    if (m.shift > 0 || (e.shellWait -= dt) > 0 || !f.sees || d > def.attacks.range) return;
    m.on = 1;
    m.fixed = 0;
    e.charge = p.charge;
    f.cue('aim', e.pos);
  } else if (e.charge <= 0) {
    // 溜めている間に止められた
    m.on = 0;
    e.shellWait = p.interval;
    return;
  }
  e.charge -= dt;
  const from = place(e, [p.muzzleX, p.muzzleY, p.muzzleZ]);
  if (!m.fixed) {
    const fix = e.charge <= p.lock;
    // 照準器を失うと線が大きく揺れ、決めた向きも必ず外れる
    const shake = f.spread * (fix ? (rng() < 0.5 ? -1 : 1) : Math.sin(e.charge * 11));
    const yaw = Math.atan2(aim.x - from.x, aim.z - from.z) + shake;
    const pitch = Math.atan2(aim.y - from.y, Math.hypot(aim.x - from.x, aim.z - from.z)) + shake * 0.3;
    Object.assign(m, { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
    if (fix) {
      m.fixed = 1;
      f.cue('lock', from);
    }
  }
  if (e.charge > 0) {
    let far = m.y < 0 ? Math.min(p.beam, from.y / -m.y) : p.beam;
    const wall = wallBetween(f.world, from, vec(from.x + m.x * far, from.y + m.y * far, from.z + m.z * far));
    if (wall) far *= wall.t;
    f.cue('line', from, vec(from.x + m.x * far, from.y + m.y * far, from.z + m.z * far), m.fixed);
    return;
  }
  f.shoot({ kind: 'shell', pos: from, vel: vec(m.x * p.speed, m.y * p.speed, m.z * p.speed), life: p.beam / p.speed, damage: p.damage * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
  f.cue('shot', from, vec(from.x + m.x * 30, from.y + m.y * 30, from.z + m.z * 30));
  e.charge = m.on = 0;
  e.shellWait = p.interval * (0.85 + rng() * 0.3);
  m.shift = p.shift;
  m.side = rng() < 0.5 ? -1 : 1;
};

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { sniper };
export const steers = { sniper: sniperSteer };

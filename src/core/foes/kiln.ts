import type { Fight, Steer } from '../attacks';
import { alive, partPos, partRatio } from '../enemy';
import { clamp, vec, type Vec3 } from '../math';
import { leadPoint, velocityTo } from '../shots';
import type { Params } from './index';

/**
 * 百槌炉。鋳込みの間の主。天井の軌道から吊られ、その場で向きだけを変える。
 * mem の中身：hammer と combo（次の槌まで、続けて落とす残り）、pour（次の溶けた鉄まで）、air と eye と shot（飛んでいる相手を狙う間、溜め、次まで）、
 * burst（次の吹き出しまで）、hatch（次に仲間を出すまで）、fell（索が切れて落ちた）
 */
/** 部屋の中に収める */
const inside = (x: number, z: number, room: number): Vec3 => {
  const r = Math.hypot(x, z);
  const k = r > room ? room / r : 1;
  return vec(x * k, 0, z * k);
};

export function kiln({ e, def, t, dt, aim, rng, zone, cue, shoot, events, fallen, revive }: Fight, p: Params) {
  const m = e.mem;
  if (!alive(e, 'legs') && !m.fell) {
    Object.assign(m, { fell: 1, combo: 0, hammer: p.first, pour: p.first });
    e.stun = Math.max(e.stun, p.daze);
    return cue('drop', { ...e.pos });
  }
  if (m.held) Object.assign(m, { held: 0, combo: 0, eye: 0 });
  const works = (part: 'armR' | 'armL' | 'head') => alive(e, part) && e.glitch[part] <= 0;
  const wild = partRatio(e, 'core') < p.wild || (!alive(e, 'armR') && !alive(e, 'armL'));

  // 槌。目があれば走る先を読み、無ければ的が散らばる
  m.hammer = (m.hammer ?? p.first) - dt;
  if (works('armR') && m.hammer <= 0) {
    if (!(m.combo > 0)) m.combo = p.hits + (wild ? 1 : 0);
    const see = works('head');
    const [ox, oz] = see ? [t.vel.x * p.lead, t.vel.z * p.lead] : [(rng() - 0.5) * p.blind, (rng() - 0.5) * p.blind];
    const pos = inside(t.pos.x + ox, t.pos.z + oz, p.room);
    zone(pos, p.crush, p.warn, p.damage);
    cue('hammer', pos, undefined, p.warn);
    m.combo--;
    m.hammer = m.combo > 0 ? p.gap : p.wait * (wild ? 0.75 : 1);
  }

  // 溶けた鉄。相手のまわりへ撒き、逃げ道を狭める
  m.pour = (m.pour ?? p.first * 1.7) - dt;
  if (works('armL') && m.pour <= 0) {
    const from = partPos(e, 'armL');
    for (let i = 0; i < p.drops; i++) {
      const a = rng() * Math.PI * 2;
      const r = i ? 5 + rng() * p.scatter : 0;
      const pos = inside(t.pos.x + Math.sin(a) * r, t.pos.z + Math.cos(a) * r, p.room);
      zone(pos, p.splash, p.fly, p.scald);
      cue('pour', from, pos, p.fly);
    }
    m.pour = p.refill;
  }

  // 目。飛び続ける相手を撃ち落としにかかる
  const high = t.pos.y > p.sky;
  m.air = high ? (m.air ?? 0) + dt : 0;
  m.shot = Math.max(0, (m.shot ?? 0) - dt);
  if (!works('head')) m.eye = 0;
  else if (m.eye > 0) {
    m.eye -= dt;
    if (m.eye <= 0) {
      const from = partPos(e, 'head');
      for (let i = 0; i < p.volley; i++) shoot({ kind: 'shell', pos: from, vel: velocityTo(from, leadPoint(from, aim, t.vel, p.speed), p.speed, i ? 0.07 : 0, rng), life: 1.6, damage: p.sting * e.power.damage, aim: null, homing: 0, size: 0.6, arm: null, blast: 0 });
      events.push({ type: 'enemyFire', enemy: e.id, kind: 'shell', pos: from });
      m.shot = p.again;
    }
  } else if (m.air > p.patience && m.shot <= 0) {
    m.eye = p.glint;
    cue('glint', partPos(e, 'head'), undefined, p.glint);
  }

  // 追い詰められると、炉の口から火を噴く。離れれば当たらない
  m.burst = (m.burst ?? 2.5) - (wild ? dt : 0);
  if (m.burst <= 0) {
    m.burst = p.every;
    zone({ ...e.pos }, p.flare, p.brew, p.blaze);
    cue('brew', { ...e.pos }, undefined, p.brew);
  }

  // 壁の口から、作りかけの群れを出す
  m.hatch = Math.max(0, (m.hatch ?? p.first * 2) - dt);
  if (m.hatch <= 0 && fallen('crawler') >= p.wave) {
    for (let i = 0; i < p.wave; i++) {
      const pos = vec((i % 2 ? -1 : 1) * p.hatches, 2.5, clamp(t.pos.z, -12, 20));
      if (revive('crawler', pos)) cue('leap', pos);
    }
    m.hatch = def.special!.supply as number;
  }
}

/** 吊られているので、その場で向きだけを変える */
const hang: Steer = () => ({ near: 0, side: 0 });

export const specials = { kiln };
export const steers = { hang };

import type { Fight, Steer } from '../attacks';
import { alive, partPos, place } from '../enemy';
import { clamp, vec } from '../math';
import { leadPoint, velocityTo } from '../shots';
import type { Special } from './index';

/** 回り込む、砲を向けて狙う、砲を後ろへ回す、反動で飛び込む、止まる、装填する */
const FREE = 0;
const AIM = 1;
const WIND = 2;
const RUSH = 3;
const REST = 4;
const LOAD = 5;

/** 速く回り込み続ける。狙う間と、止まる間は足を止める */
export const stalk: Steer = ({ e, def, d }: Fight) => {
  const m = e.mem;
  if (m.phase) return { near: 0, side: m.phase === AIM ? 0.25 : 0 };
  // 砲を失うと、脚で踏み込める所まで寄る
  const want = alive(e, 'armL') ? def.move.range : def.move.range * 0.6;
  return { near: clamp((d - want) / 10, -1, 1), side: m.turn ?? 1 };
};

/**
 * 剣と砲を継いだ無人機。砲を後ろへ撃ち、その反動で一息に斬り込む。
 * 飛び込む向きは撃つ瞬間に決まり、あとは曲がれない。弾は狙撃と踏み込みで共に使い、撃ち切ると装填で止まる
 */
export const recoil: Special = (f, p) => {
  const { e, def, t, dt, d, rng } = f;
  const m = e.mem;
  m.wait ??= p.first;
  m.hop ??= p.hop;
  m.turn ??= rng() < 0.5 ? 1 : -1;
  m.shells ??= p.shells;
  m.left = Math.max(0, (m.left ?? 0) - dt);
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const free = () => {
    go(FREE, 0);
    m.wait = p.wait * (0.7 + rng() * 0.6);
  };
  const works = (id: 'armR' | 'armL') => alive(e, id) && e.glitch[id] <= 0;
  const blade = works('armR');
  const gun = works('armL');
  if (m.held) {
    Object.assign(m, { held: 0, step: 0 });
    f.cue('ease', e.pos);
    free();
  }

  switch (m.phase ?? FREE) {
    case FREE: {
      if ((m.step ?? 0) > 0) {
        m.step -= dt;
        e.vel.x = m.sx * p.hopPace;
        e.vel.z = m.sz * p.hopPace;
      } else if ((m.hop -= dt) <= 0 && alive(e, 'legs')) {
        // 横へ跳んで、狙いを外す。ときどき回る向きも変える
        if (rng() < 0.45) m.turn = -m.turn;
        Object.assign(m, { step: p.hopTime, sx: f.nz * m.turn, sz: -f.nx * m.turn, hop: p.hop * (0.6 + rng() * 0.8) });
        f.cue('step', { ...e.pos }, vec(m.sx, 0, m.sz));
      }
      if (gun && m.shells <= 0) {
        go(LOAD, p.load);
        f.cue('load', partPos(e, 'armL'), undefined, p.load);
        break;
      }
      m.wait -= dt;
      if (m.wait > 0 || !f.sees || (!gun && !blade) || d > def.attacks.range) break;
      const rush = blade && (gun ? d < p.pace * p.long && (d < p.near || rng() < 0.65) : d < p.walkPace * p.long);
      if (rush) {
        // 砲が無ければ、自分の脚だけで踏み込む。溜めが長く、遅い
        const time = gun ? p.wind : p.walkWind;
        m.blown = gun ? 1 : 0;
        go(WIND, time);
        f.cue('wind', partPos(e, 'core'), undefined, time);
      } else if (gun) {
        go(AIM, p.aim);
        f.cue('aim', partPos(e, 'armL'), undefined, p.aim);
      } else m.wait = 0.2;
      break;
    }
    case AIM: {
      if (!gun) { f.cue('ease', e.pos); go(REST, 0.3); break; }
      if (m.left > 0) break;
      const from = place(e, [1.55, 5, 3]);
      f.shoot({ kind: 'shell', pos: from, vel: velocityTo(from, leadPoint(from, f.aim, t.vel, p.speed), p.speed, f.spread, rng), life: 1.2, damage: p.shot * e.power.damage, aim: null, homing: 0, size: 1.1, arm: null, blast: 0 });
      f.cue('shot', from);
      m.shells--;
      // 撃った反動で、後ろへ跳ね飛ぶ
      free();
      Object.assign(m, { step: p.kickTime, sx: (-f.nx * p.kick) / p.hopPace, sz: (-f.nz * p.kick) / p.hopPace });
      break;
    }
    case WIND: {
      e.vel.x *= 1 - Math.min(1, dt * 9);
      e.vel.z *= 1 - Math.min(1, dt * 9);
      // 溜めている間に砲か剣をもがれたら、飛び込めない
      if (!blade || (m.blown && !gun)) { f.cue('ease', e.pos); go(REST, p.rest); break; }
      if (m.left > 0) break;
      const pace = m.blown ? p.pace : p.walkPace;
      const read = alive(e, 'head') && !e.glitch.head ? p.read * (d / pace) : 0;
      const x = t.pos.x + t.vel.x * read - e.pos.x;
      const z = t.pos.z + t.vel.z * read - e.pos.z;
      const l = Math.hypot(x, z) || 1;
      Object.assign(m, { dx: x / l, dz: z / l, pace, rise: clamp(t.pos.y - e.pos.y + e.alt, 0, m.blown ? p.climb : 0) });
      go(RUSH, clamp((l + p.over) / pace, p.short, p.long));
      if (m.blown) m.shells--;
      f.cue(m.blown ? 'blow' : 'dash', { ...e.pos }, vec(m.dx, 0, m.dz), m.left);
      break;
    }
    case RUSH: {
      e.vel.x = m.dx * m.pace;
      e.vel.z = m.dz * m.pace;
      e.yaw = Math.atan2(m.dx, m.dz);
      e.alt += (m.rise - e.alt) * Math.min(1, dt * 10);
      const body = partPos(e, 'core');
      const near = Math.hypot(t.pos.x - e.pos.x, t.pos.z - e.pos.z) < p.reach && Math.abs(f.aim.y - body.y) < p.tall;
      if (!near && m.left > 0 && blade) break;
      const hit = near && blade;
      if (hit && t.active) f.hurt(p.blade, vec(m.dx, 0, m.dz));
      f.cue(hit ? 'slash' : 'miss', body, vec(m.dx, 0, m.dz));
      // 当てたら剣の間合いで止まり、半歩下がる。相手に重なると、もぐ部位が見えない
      e.vel.x = hit ? -m.dx * p.back : e.vel.x * 0.2;
      e.vel.z = hit ? -m.dz * p.back : e.vel.z * 0.2;
      // 脚が無いと勢いを受け止められず、長くよろける
      go(REST, p.rest * (hit ? 0.7 : 1) + (alive(e, 'legs') ? 0 : p.trip));
      break;
    }
    case LOAD:
      if (m.left > 0 && gun) break;
      m.shells = p.shells;
      f.cue('ease', e.pos);
      free();
      break;
    default:
      if (m.left <= 0) free();
  }
};

export const specials = { recoil };
export const steers = { stalk };

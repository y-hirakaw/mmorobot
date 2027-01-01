import type { Fight, Steer } from '../attacks';
import { alive, partPos, place } from '../enemy';
import { clamp, vec, type Vec3 } from '../math';
import { wallBetween } from '../world';
import type { Special } from './index';

/** 回り込む、刃を噴かす、踏み込む、止まる、銃を開く、線で狙う、床へほどける、近くで組み上がる */
const FREE = 0;
const WIND = 1;
const RUSH = 2;
const REST = 3;
const DRAW = 4;
const AIM = 5;
const FADE = 6;
const SHOW = 7;

/** 間合いを保って回る。溜める間と、床を渡る間は止まる */
export const circle: Steer = ({ e, def, d }: Fight) => {
  const m = e.mem;
  if (m.phase) return { near: 0, side: m.phase === AIM ? 0.3 * m.turn : 0 };
  return { near: clamp((d - def.move.range) / 10, -1, 1), side: m.turn ?? 1 };
};

/** もぐって出る先。自分から far〜most の所で、相手に近すぎず遠すぎず、板に埋もれず、板に隠れない所 */
function landing(f: Fight, far: number, most: number): Vec3 | null {
  const { e, t, rng, world } = f;
  for (let i = 0; i < 24; i++) {
    const a = rng() * Math.PI * 2;
    const r = far + rng() * (most - far);
    const at = vec(e.pos.x + Math.sin(a) * r, 0, e.pos.z + Math.cos(a) * r);
    const gap = Math.hypot(at.x - t.pos.x, at.z - t.pos.z);
    if (gap < 14 || gap > 42) continue;
    if (Math.hypot(at.x, at.z) > world.radius - 6) continue;
    if (world.blocks.some((b) => Math.abs(at.x - b.x) < b.hx + 4 && Math.abs(at.z - b.z) < b.hz + 4)) continue;
    if (wallBetween(world, vec(at.x, 4, at.z), vec(t.pos.x, 4, t.pos.z))) continue;
    return at;
  }
  return null;
}

/**
 * 裁ち手。腕と一体の刃を噴かして踏み込む。刃をもがれると、左腕に畳んだ銃を開いて撃ち続け、
 * ときどき体を床へほどき、近くで組み上がってから撃つ（本人の案）。出る所は、組み上がる前に床の光で分かる。
 * mem の中身：phase と left、wait（次に攻めるまで）、blink（次に渡るまで）、open（銃を開いたか）、tx と tz（出る所）、gone（体が無く、照準の枠も出さない間）
 */
export const shear: Special = (f, p) => {
  const { e, def, t, dt, d, rng } = f;
  const m = e.mem;
  m.wait ??= p.first;
  m.blink ??= p.blink * 0.5;
  m.turn ??= rng() < 0.5 ? 1 : -1;
  m.left = Math.max(0, (m.left ?? 0) - dt);
  if (!alive(e, 'armR')) m.blink -= dt;
  const go = (phase: number, left: number) => Object.assign(m, { phase, left });
  const free = (k = 1) => {
    go(FREE, 0);
    m.wait = p.wait * k * (0.7 + rng() * 0.6);
    if (rng() < 0.4) m.turn = -m.turn;
  };
  const works = (id: 'armR' | 'armL') => alive(e, id) && e.glitch[id] <= 0;
  const blade = works('armR');
  const gun = works('armL');
  if (m.held) {
    m.held = m.gone = 0;
    f.cue('ease', e.pos);
    free();
  }
  if (e.ramWait < 2 * dt && (blade || gun)) e.ramWait = 2 * dt;

  const wind = (time: number) => {
    go(WIND, time);
    f.cue('wind', partPos(e, 'armR'), undefined, time);
  };
  const aim = (time: number) => {
    go(AIM, time);
    m.fixed = 0;
    f.cue('aim', partPos(e, 'armL'), undefined, time);
  };
  /** いま使える手で攻める。刃があるうちは寄って斬り、刃の届かない高さの相手にだけ、銃を開いて1発撃つ */
  const strike = (k: number) => {
    const high = t.pos.y - e.pos.y > p.high;
    if (blade && !(high && gun)) return d < p.near ? wind(p.wind * k) : free(0.3);
    if (!gun) return free();
    m.shots = alive(e, 'armR') ? 1 : p.burst;
    aim(p.aim * k);
  };
  const stop = () => {
    e.vel.x *= 1 - Math.min(1, dt * 9);
    e.vel.z *= 1 - Math.min(1, dt * 9);
  };

  switch (m.phase ?? FREE) {
    case FREE: {
      // 刃をもがれたら、まず畳んだ銃を開く。開いている間は隙になる
      if (!alive(e, 'armR') && gun && !m.open) {
        m.open = 1;
        go(DRAW, p.draw);
        f.cue('draw', partPos(e, 'armL'), undefined, p.draw);
        break;
      }
      m.wait -= dt;
      if (m.wait > 0 || d > def.attacks.range || (!blade && !gun)) break;
      if (m.blink <= 0 && !alive(e, 'armR') && alive(e, 'legs') && !e.glitch.legs) {
        const at = landing(f, p.far, p.most);
        m.blink = p.blink * (0.85 + rng() * 0.35);
        if (at) {
          Object.assign(m, { tx: at.x, tz: at.z });
          go(FADE, p.fade);
          m.gone = 1;
          f.cue('fade', { ...e.pos }, vec(at.x, 0, at.z), p.fade);
          break;
        }
      }
      if (f.sees) strike(1);
      break;
    }
    case WIND: {
      stop();
      if (!blade) { f.cue('ease', e.pos); go(REST, 0.5); break; }
      if (m.left > 0) break;
      const read = alive(e, 'head') && !e.glitch.head ? p.read * (d / p.pace) : 0;
      const x = t.pos.x + t.vel.x * read - e.pos.x;
      const z = t.pos.z + t.vel.z * read - e.pos.z;
      const l = Math.hypot(x, z) || 1;
      Object.assign(m, { dx: x / l, dz: z / l, rise: clamp(t.pos.y - e.pos.y + e.alt, 0, p.climb) });
      go(RUSH, clamp((l + p.over) / p.pace, p.short, p.long));
      f.cue('rush', { ...e.pos }, vec(m.dx, 0, m.dz), m.left);
      break;
    }
    case RUSH: {
      e.vel.x = m.dx * p.pace;
      e.vel.z = m.dz * p.pace;
      e.yaw = Math.atan2(m.dx, m.dz);
      e.alt += (m.rise - e.alt) * Math.min(1, dt * 10);
      const body = partPos(e, 'core');
      const near = Math.hypot(t.pos.x - e.pos.x, t.pos.z - e.pos.z) < p.reach && Math.abs(f.aim.y - body.y) < p.tall;
      if (!near && m.left > 0 && blade) break;
      const hit = near && blade;
      if (hit && t.active) f.hurt(p.blade, vec(m.dx, 0, m.dz));
      f.cue(hit ? 'slash' : 'miss', body, vec(m.dx, 0, m.dz));
      e.vel.x *= hit ? -0.2 : 0.2;
      e.vel.z *= hit ? -0.2 : 0.2;
      // 外したときだけ、向き直ってもう一度来ることがある
      if (!hit && blade && !m.twice && rng() < p.chance) {
        m.twice = 1;
        wind(p.again);
      } else {
        m.twice = 0;
        go(REST, p.rest * (hit ? 0.7 : 1));
      }
      break;
    }
    case DRAW:
      stop();
      if (!gun) go(REST, 0.3);
      else if (m.left <= 0) strike(1);
      break;
    case AIM: {
      if (!gun) { f.cue('ease', e.pos); go(REST, 0.3); break; }
      const from = place(e, [0.5, 4.9, 4.6]);
      if (!m.fixed) {
        // 決めたあとは向きが動かないので、横へ動けば外れる
        const yaw = Math.atan2(f.aim.x - from.x, f.aim.z - from.z) + (rng() - 0.5) * 2 * f.spread;
        const pitch = Math.atan2(f.aim.y - from.y, Math.hypot(f.aim.x - from.x, f.aim.z - from.z));
        Object.assign(m, { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
        if (m.left <= p.lock) {
          m.fixed = 1;
          f.cue('lock', from);
        }
      }
      let far = m.y < 0 ? Math.min(p.beam, from.y / -m.y) : p.beam;
      const wall = wallBetween(f.world, from, vec(from.x + m.x * far, from.y + m.y * far, from.z + m.z * far));
      if (wall) far *= wall.t;
      const to = vec(from.x + m.x * far, from.y + m.y * far, from.z + m.z * far);
      if (m.left > 0) { f.cue('line', from, to, m.fixed); break; }
      f.shoot({ kind: 'shell', pos: from, vel: vec(m.x * p.speed, m.y * p.speed, m.z * p.speed), life: p.beam / p.speed, damage: p.shot * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
      f.cue('shot', from, to);
      if (--m.shots > 0) aim(p.gap);
      else {
        // 刃が残っていれば、撃ったあとは畳む
        if (alive(e, 'armR')) f.cue('fold', from);
        free(alive(e, 'armR') ? 1 : 0.55);
      }
      break;
    }
    case FADE:
      stop();
      if (m.left > 0) break;
      Object.assign(e.pos, { x: m.tx, z: m.tz });
      Object.assign(e.vel, { x: 0, z: 0 });
      e.yaw = Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z);
      go(SHOW, p.show);
      f.cue('show', { ...e.pos }, undefined, p.show);
      break;
    case SHOW:
      stop();
      if (m.left < p.show * 0.4) m.gone = 0;
      if (m.left <= 0) strike(p.ready / p.wind);
      break;
    default:
      if (m.left <= 0) free();
  }
};

export const specials = { shear };
export const steers = { circle };

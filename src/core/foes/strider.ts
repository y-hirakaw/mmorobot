import ruins from '../../data/ruins.json';
import type { Fight, Steer } from '../attacks';
import { alive, partPos } from '../enemy';
import { clamp, distXZ, lerp, turnToward, vec, type Vec3 } from '../math';
import { hitBlock, wallBetween } from '../world';
import type { Params } from './index';

/**
 * 高脚楼。腹の砲から出した光線を、地面に沿って横へ薙ぐ。
 * mem の中身：phase（0 なし、1 予告、2 照射）、clock（その段の残りか経過）、cx, cz, turn, far, way（薙ぐ弧の中心、向き、半径、回る側）、
 * left と gap（当てられる残り回数と間）、wait（次の光線まで）、lift と rest（足踏みの溜めと、次まで）
 */
const at = (m: Record<string, number>, k: number, half: number): Vec3 => {
  const a = m.turn + m.way * lerp(-half, half, k);
  return vec(m.cx + Math.sin(a) * m.far, 0.4, m.cz + Math.cos(a) * m.far);
};
/** 薙ぐ弧の上の点。k は 0 から 1。予告の線を引くのにも使う */
export const sweepAt = (m: Record<string, number>, p: { arc: number }, k: number) => at(m, k, (p.arc * Math.PI) / 360);

/** 光線の筒が、立っている機体に触れているか。地面に近い所は低いので、跳べば越えられる */
export function touches(from: Vec3, to: Vec3, body: Vec3, width: number, tall: number): boolean {
  const x = to.x - from.x;
  const z = to.z - from.z;
  const k = clamp(((body.x - from.x) * x + (body.z - from.z) * z) / (x * x + z * z || 1), 0, 1);
  const y = lerp(from.y, to.y, k);
  return Math.hypot(from.x + x * k - body.x, from.z + z * k - body.z) < width && y > body.y - 1 && y < body.y + tall;
}

function beam({ e, t, dt, d, sees, rng, hurt, cue, world, events }: Fight, p: Params) {
  const m = e.mem;
  if (!alive(e, 'armR') || e.glitch.armR > 0) {
    if (m.phase) m.wait = p.wait;
    m.phase = 0;
    return;
  }
  const eye = partPos(e, 'armR');
  if (!m.phase) {
    m.wait = (m.wait ?? p.first) - dt;
    if (m.wait > 0 || m.lift > 0 || d < p.under || d > p.range || !(sees || e.hidden > ruins.patience)) return;
    Object.assign(m, { phase: 1, clock: p.warn, way: rng() < 0.5 ? -1 : 1, turn: Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z), far: d, off: alive(e, 'head') && e.glitch.head <= 0 ? 0 : (rng() - 0.5) * 2 * p.blind });
    cue('charge', eye);
  }
  if (m.phase === 1) {
    m.clock -= dt;
    // 予告の線は、しばらく相手を追い、撃つ少し前に止まる
    if (m.clock > p.lock) {
      if (d > p.under) m.turn = turnToward(m.turn, Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z) + m.off, p.track * dt);
      m.far = clamp(d + p.past, p.near, p.range);
      m.cx = e.pos.x;
      m.cz = e.pos.z;
    }
    if (m.clock > 0) return cue('mark', eye);
    Object.assign(m, { phase: 2, clock: 0, left: p.hits, gap: 0 });
    cue('fire', eye);
  }
  m.clock += dt;
  let end = sweepAt(m, { arc: p.arc }, Math.min(1, m.clock / p.sweep));
  const wall = wallBetween(world, eye, end);
  if (wall) {
    // 建物は光線を止めるが、長くはもたない
    end = vec(lerp(eye.x, end.x, wall.t), lerp(eye.y, end.y, wall.t), lerp(eye.z, end.z, wall.t));
    hitBlock(world, wall.block, p.burn * dt, end, events);
  }
  m.gap -= dt;
  if (m.left > 0 && m.gap <= 0 && touches(eye, end, t.pos, p.width, p.tall)) {
    const l = distXZ(eye, end) || 1;
    m.left--;
    m.gap = p.tick;
    hurt(p.damage, vec((end.x - eye.x) / l, 0, (end.z - eye.z) / l));
  }
  cue('beam', eye, end);
  if (m.clock < p.sweep) return;
  m.phase = 0;
  m.wait = p.wait * (0.85 + rng() * 0.3);
}

/** 足元へ潜った相手を、前脚を振り上げて踏み、衝撃の輪で追い払う */
function stomp({ e, t, dt, d, zone, cue }: Fight, p: Params) {
  const m = e.mem;
  if (m.lift > 0) {
    m.lift -= dt;
    if (m.lift <= 0) cue('land', { ...e.pos }, undefined, p.quake);
    return;
  }
  m.rest = Math.max(0, (m.rest ?? 0.8) - dt);
  if (m.rest > 0 || m.phase || !alive(e, 'legs') || e.glitch.legs > 0 || d > p.under || t.pos.y - e.pos.y > p.belly) return;
  m.lift = p.raise;
  m.rest = p.pause;
  zone({ ...e.pos }, p.quake, p.raise, p.stomp);
  cue('raise', { ...e.pos }, undefined, p.raise);
}

export function strider(f: Fight, p: Params) {
  const { e } = f;
  const m = e.mem;
  if (!alive(e, 'legs') && !m.knelt) {
    // 前脚が折れて膝をつく。しばらく立て直せず、胴に刃が届く
    Object.assign(m, { knelt: 1, phase: 0, lift: 0, wait: p.first });
    e.stun = Math.max(e.stun, p.kneel);
    return f.cue('kneel', { ...e.pos });
  }
  if (m.held) {
    if (m.phase) m.wait = p.wait * 0.6;
    Object.assign(m, { held: 0, phase: 0, lift: 0 });
  }
  beam(f, p);
  stomp(f, p);
}

/** 砲が残っている間は光線の届く距離を保ち、失うと踏みに来る。薙ぐ間と足踏みの間は、その場で踏ん張る */
export function stride({ e, def, d }: Fight): ReturnType<Steer> {
  const m = e.mem;
  if (m.phase || m.lift > 0) return { near: 0, side: 0 };
  if (!alive(e, 'armR')) return { near: d > 3 ? 1.35 : 0, side: 0 };
  const p = def.special as unknown as Params;
  if (d < p.under) return { near: 0, side: 0 };
  return { near: clamp((d - def.move.range) / 12, -1, 1), side: e.strafe * 0.4 };
}

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { strider };
export const steers = { stride };

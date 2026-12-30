import type { Fight, Steer } from '../attacks';
import { alive, place } from '../enemy';
import { clamp, vec } from '../math';
import { velocityTo } from '../shots';
import type { Params, Special } from './index';

const params = (f: Fight) => f.def.special as unknown as Params;

/** 盾の陰からじりじり寄る。盾を失うと、間合いを詰めて回り込む */
export const wardenSteer: Steer = (f) => {
  const { e, def, d, sees } = f;
  if (e.mem.brace > 0 || e.mem.rush > 0) return { near: 0, side: 0 };
  const p = params(f);
  const bare = !alive(e, 'armL');
  const want = !sees ? def.attacks.ram.range - 2 : def.move.range * (bare ? p.rageRange : 1);
  return { near: clamp((d - want) / (bare ? 6 : 12), -1, 1) * (bare ? p.rageSpeed : 1), side: sees ? e.strafe * (bare ? 1.1 : 0.4) : 0 };
};

/** 盾で突き飛ばす。盾を引いて溜め、まっすぐ踏み込む。動いている間は true */
function shove(f: Fight, p: Params): boolean {
  const { e, t, dt, d } = f;
  const m = e.mem;
  const front = vec(Math.sin(e.yaw), 0, Math.cos(e.yaw));
  if (m.rush > 0) {
    m.rush -= dt;
    e.vel.x = front.x * p.lunge;
    e.vel.z = front.z * p.lunge;
    // 正面にいて、足元の高さにいるときだけ当たる。横へ抜けるか、跳べば避けられる
    if (m.hit || d > p.reach || front.x * f.nx + front.z * f.nz < 0.5 || t.pos.y - e.pos.y > 6) return true;
    m.hit = 1;
    f.hurt(p.shove, front);
    t.vel.x += front.x * p.push;
    t.vel.z += front.z * p.push;
    f.cue('shove', vec(t.pos.x, t.pos.y + 4, t.pos.z));
    return true;
  }
  if (m.brace > 0) {
    // 溜めの印は missilesLeft に立てる。浮かされる、止められる、雷で狂うと 0 に戻るので、そのときは溜め直す
    if (!alive(e, 'armL') || e.missilesLeft === 0) {
      m.brace = 0;
      f.cue('ease', e.pos);
      return false;
    }
    m.brace -= dt;
    if (m.brace > 0) return true;
    e.missilesLeft = m.hit = 0;
    m.rush = p.rush;
    f.cue('rush', e.pos);
    return true;
  }
  m.wait = (m.wait ?? 0) - dt;
  if (m.wait > 0 || m.shot || d > p.near || !f.sees || !alive(e, 'armL') || e.glitch.armL > 0) return false;
  m.wait = p.shoveWait;
  m.brace = p.brace;
  e.missilesLeft = 1;
  f.cue('brace', e.pos);
  return true;
}

/** 近づいて散弾を撃ち、寄ってきた相手は盾で突き飛ばす。盾を失うと、撃つ間隔が縮む */
export const warden: Special = (f, p) => {
  const { e, def, dt, rng } = f;
  const m = e.mem;
  if (shove(f, p)) return;
  if (!alive(e, 'armR') || e.glitch.armR > 0) {
    m.shot = 0;
    return;
  }
  const pace = p.interval * (alive(e, 'armL') ? 1 : p.rage);
  if (m.shot) {
    if (e.charge <= 0) {
      m.shot = 0;
      e.shellWait = pace * 0.5;
      return;
    }
    if ((e.charge -= dt) > 0) return;
    e.charge = m.shot = 0;
    e.shellWait = pace * (0.85 + rng() * 0.3);
    const from = place(e, [p.muzzleX, p.muzzleY, p.muzzleZ]);
    for (let i = 0; i < p.pellets; i++) {
      f.shoot({ kind: 'rifle', pos: { ...from }, vel: velocityTo(from, f.aim, p.speed, f.spread, rng), life: p.life, damage: p.damage * e.power.damage, aim: null, homing: 0, size: p.size, arm: null, blast: 0 });
    }
    f.cue('scatter', from);
  } else if ((e.shellWait -= dt) <= 0 && f.sees && f.d < def.attacks.range) {
    e.charge = p.charge;
    m.shot = 1;
    f.cue('aim', e.pos);
  }
};

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { warden };
export const steers = { warden: wardenSteer };

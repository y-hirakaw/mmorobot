import type { Steer } from '../attacks';
import { alive, place } from '../enemy';
import { clamp, vec } from '../math';
import { floorAt } from '../world';
import type { Special } from './index';

/** 遠くにとどまり、寄られると砲を向けたまま後ずさる */
export const mortarSteer: Steer = ({ e, def, d, sees }) => ({ near: clamp((d - def.move.range) / 12, -1, 1), side: sees ? e.strafe * 0.2 : 0 });

/** 砲身を起こし、相手の足元へ続けて放り込む。建物越しにも届く。落ちる所には必ず輪が出る */
export const mortar: Special = (f, p) => {
  const { e, def, t, dt, d, rng } = f;
  const m = e.mem;
  if (!alive(e, 'armR') || e.glitch.armR > 0) {
    if (m.up) f.cue('stow', e.pos);
    m.up = m.lay = m.left = 0;
    return;
  }
  if (m.lay) {
    // 止められたら、砲身を起こす所からやり直す
    if (e.charge <= 0) {
      m.lay = m.up = 0;
      e.shellWait = p.interval * 0.4;
      f.cue('stow', e.pos);
      return;
    }
    if ((e.charge -= dt) > 0) return;
    e.charge = m.lay = m.gap = 0;
    m.left = p.count + (rng() < p.extra ? 1 : 0);
  }
  if (m.left > 0) {
    if ((m.gap -= dt) > 0) return;
    // 測距儀を失うと、大きく散らばる
    const r = p.scatter * Math.sqrt(rng()) * (f.spread / def.attacks.spread);
    const a = rng() * Math.PI * 2;
    const lead = p.fall * p.lead * rng();
    const to = vec(t.pos.x + t.vel.x * lead + Math.sin(a) * r, t.pos.y + 1, t.pos.z + t.vel.z * lead + Math.cos(a) * r);
    to.y = floorAt(f.world, to);
    f.zone(to, p.radius, p.fall, p.damage);
    f.cue('launch', place(e, [0, p.muzzleY, p.muzzleZ]), to, p.fall);
    m.gap = p.gap;
    if (--m.left > 0) return;
    e.shellWait = p.interval * (0.85 + rng() * 0.3);
    m.up = 0;
    f.cue('stow', e.pos);
  } else if ((e.shellWait -= dt) <= 0 && d < def.attacks.range) {
    e.charge = p.charge;
    m.lay = m.up = 1;
    f.cue('lay', e.pos);
  }
};

/** この敵が持つ攻撃（special.id）と動き方（move） */
export const specials = { mortar };
export const steers = { mortar: mortarSteer };

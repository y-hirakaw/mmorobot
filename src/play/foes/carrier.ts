import type { GameEvent } from '../../core/events';
import { worksOf } from '../../view/foes/carrier';
import { rnd, type Scene } from '../scene';

type Cue = Extract<GameEvent, { type: 'foe' }>;

/** 母工廠。煙突の煙、扉の開け閉め、群れの飛び降りを見せる */
export function carrier(s: Scene, e: Cue) {
  const { fx, rig, sound } = s;
  const { mech } = s.enemies[e.enemy];
  const works = worksOf(mech);
  if (e.cue === 'smoke') {
    if (!mech.root.visible) return;
    for (const o of works.stacks) {
      const p = o.getWorldPosition(o.position.clone());
      fx.smoke.emit({ x: p.x, y: p.y, z: p.z, vx: 1.5 + rnd(0.8), vy: 5 + Math.random() * 2, vz: rnd(0.8), size: 1.5, grow: 3.2, life: 1.9 + Math.random(), color: '#2f2c2a', alpha: 0.6, drag: 0.6 });
      if (Math.random() < 0.12) fx.sparks.emit({ x: p.x, y: p.y, z: p.z, vx: rnd(2), vy: 7, vz: rnd(2), size: 0.4, grow: 0.2, life: 0.7, color: '#ffb45a' });
    }
  } else if (e.cue === 'open') {
    works.hatch = { t: 0, time: e.size! };
    sound.play('tear', { gain: 0.9, rate: 0.55, at: e.pos });
    sound.play('charge', { gain: 0.7, rate: 1.3, at: e.pos });
    rig.shake(0.2 * s.near(e.pos));
    // 蒸気を吐いて開く
    for (let i = 0; i < 5; i++) s.clock.after(i * 0.12, () => fx.puffs(works.doors.getWorldPosition(works.doors.position.clone()), 3, 6, 2.2, '#c9c2b2', 1));
  } else if (e.cue === 'leap') {
    sound.play('ignite', { gain: 0.8, rate: 1.2, at: e.pos });
    for (let i = 0; i < 10; i++) fx.sparks.emit({ ...e.pos, vx: rnd(7), vy: rnd(6) + 3, vz: rnd(7), size: 0.7, grow: 0.2, life: 0.3, color: i % 2 ? '#ffb45a' : '#fff0c0' });
  }
}

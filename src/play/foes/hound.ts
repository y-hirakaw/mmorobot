import type { GameEvent } from '../../core/events';
import { strike } from '../../view/foes/hound';
import { rnd, type Scene } from '../scene';

/** 伏せて唸る、跳ぶ、着地する */
export function houndCue(s: Scene, e: Extract<GameEvent, { type: 'foe' }>) {
  const { fx, sound, rig } = s;
  const { mech } = s.enemies[e.enemy];
  const sec = e.size ?? 1;
  if (e.cue === 'crouch') {
    strike(mech, 'crouch', sec);
    sound.play('houndGrowl', { gain: 0.95, at: e.pos });
    fx.ring({ ...e.pos, y: 0 }, 9, 6, 1.6);
  } else if (e.cue === 'leap') {
    strike(mech, 'leap', sec);
    sound.play('dash', { gain: 0.9, rate: 1.1, at: e.pos });
    // 蹴った地面がえぐれる
    fx.ring(e.pos, 20, 15, 2.6);
    for (let i = 0; i < 12; i++) fx.smoke.emit({ ...e.pos, vx: rnd(9), vy: 6 + Math.random() * 9, vz: rnd(9), size: 0.6, grow: 0.8, life: 0.7, color: '#6d6148', alpha: 1, gravity: 30 });
  } else if (e.cue === 'land') {
    strike(mech, 'rest', sec);
    sound.play('step', { gain: 1.3, rate: 0.7, at: e.pos });
    fx.ring(e.pos, 14, 10, 2.4);
    rig.shake(0.2 * s.near(e.pos));
  } else if (e.cue === 'bite') {
    sound.play('chopHit', { gain: 0.8, rate: 1.2, at: e.pos });
    rig.shake(0.4);
  } else if (e.cue === 'lame') {
    strike(mech, 'run', 1);
    s.hud.call('前脚 破壊', 'もう飛びかかれない');
  }
}

import { stackOf } from '../../view/foes/stacker';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

/** 積み子。呼び合う、飛び乗る、塔になって狙う、倒れ込む、崩れる */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, hud } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const w = stackOf(mech);
  w.mem = enemy.mem;
  const near = s.near(e.pos);
  const splash = (x: number, y: number, z: number, n: number, force: number) => {
    for (let i = 0; i < n; i++) fx.sparks.emit({ x: x + rnd(1.6), y: y + Math.random() * 2, z: z + rnd(1.6), vx: rnd(force), vy: 3 + Math.random() * force * 0.8, vz: rnd(force), size: 0.5 + Math.random() * 0.7, grow: 0.5, life: 0.35 + Math.random() * 0.4, color: i % 3 ? '#a6ebe2' : '#f4fffc', gravity: 34 });
  };
  if (e.cue === 'call') sound.play('stackCall', { gain: 0.9, at: e.pos });
  else if (e.cue === 'hop') w.jolt(-3);
  else if (e.cue === 'set') {
    w.jolt(5);
    // 上に乗るほど、音が高くなる
    sound.play('stackSet', { gain: 0.9, rate: 0.84 + e.size! * 0.13, at: e.pos });
    splash(e.pos.x, e.pos.y, e.pos.z, 8, 6);
  } else if (e.cue === 'stand') {
    sound.play('stackLean', { gain: 1, at: e.pos });
  } else if (e.cue === 'tip') sound.play('dash', { gain: 0.6, rate: 0.6, at: e.pos });
  else if (e.cue === 'crash') {
    const { x = 0, z = 0 } = e.to!;
    sound.play('stackCrash', { gain: 1.3, at: e.pos });
    const n = Math.max(3, Math.round(e.size! / 3.2));
    for (let i = 0; i < n; i++) {
      const d = (i / n) * e.size! + 2;
      splash(e.pos.x + x * d, e.pos.y, e.pos.z + z * d, 14, 15);
      if (i % 2) fx.ring({ x: e.pos.x + x * d, y: e.pos.y, z: e.pos.z + z * d }, 12, 9, 2, '#bfeee6');
    }
    rig.shake(0.7 * near);
  } else if (e.cue === 'crumble') {
    w.jolt(6);
    splash(e.pos.x, e.pos.y, e.pos.z, 16, 12);
    sound.play('stackSet', { gain: 0.8, rate: 0.7, at: e.pos });
    if (e.size! > 7) hud.call('積みが崩れた', 'しばらく動けない');
  } else if (e.cue === 'shock') {
    sound.play('zap', { gain: 1.1, at: e.pos });
    for (let i = 0; i < 40; i++) fx.sparks.emit({ x: e.pos.x + rnd(3), y: e.pos.y + Math.random() * e.size! * 4, z: e.pos.z + rnd(3), vx: rnd(16), vy: rnd(16), vz: rnd(16), size: 0.5 + Math.random() * 0.7, grow: 0.1, life: 0.12 + Math.random() * 0.3, color: i % 2 ? '#ffe14d' : '#ffffff' });
    rig.shake(0.4 * near);
    hud.call('積んだ水を伝って、全部に回った', 'どれも動けない');
  }
}

import type { Scene } from '../scene';
import { CAPTIVE_PARTS } from '../../core/unpick';
import { captiveOf } from '../captive';
import type { Cue } from './index';
import { burn } from './rival';
import { cue as sniper } from './sniper';

/** 噴射の色。機体の光と同じ、明るい緑 */
const FIRE = '#8ff5c0';

/** ヒナノの機体。狙って撃つ所は狙撃機と同じ線で見せ、跳ぶ、弾を込めるを足す */
export function cue(s: Scene, e: Cue) {
  const { sound, fx, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  // 第4話の、動けない機体
  if (e.cue === 'off') {
    // 外された時は、通信の像も大きく乱れる
    s.hud.comm?.jar(0.8);
    return captiveOf(s)?.shed(CAPTIVE_PARTS[e.to!.x]);
  }
  if (e.cue === 'bitten') return captiveOf(s)?.bite();
  // 戦っている間は、銃を構えたまま動く
  mech.root.userData.armed = true;
  if (e.cue === 'step' && e.to) {
    sound.play('dash', { gain: 0.6, rate: 1.25, at: e.pos });
    burn(s, mech, e.to, 10, FIRE);
    fx.ring(e.pos, 7, 9, 1.7);
  } else if (e.cue === 'load') {
    const time = e.size!;
    for (const [k, rate] of [[0.08, 0.7], [0.35, 1.2], [0.55, 1.25], [0.75, 1.3], [0.95, 0.85]]) clock.after(time * k, () => sound.play('latch', { gain: 0.9, rate, at: enemy.pos }));
    mech.crouchVel += 5;
  } else sniper(s, e);
}

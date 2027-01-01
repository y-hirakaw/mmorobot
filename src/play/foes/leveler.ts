import leveler from '../../data/enemies/leveler.json';
import { alive } from '../../core/enemy';
import { levelOf, ROWS } from '../../view/foes/leveler';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

/** 均し。板に溜まる熱、床の筋、走る熱、浮いた相手への射撃 */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const level = levelOf(mech);
  if (e.cue === 'fill') level.fill(e.size!);
  else if (e.cue === 'warn') {
    level.warn(e.pos, enemy.yaw, e.size!, ROWS.map((r) => alive(enemy, r) && enemy.glitch[r] <= 0));
    sound.play('latch', { gain: 0.9, rate: 0.5, at: e.pos });
    sound.play('charge', { gain: 0.6, rate: 0.6, at: e.pos });
  } else if (e.cue === 'run') {
    level.run();
    // 溶けた鉄が流れ出し、先頭がこちらへ着くときに足元を抜ける
    sound.play('levelerRun', { gain: 1.5, at: e.pos });
    const gap = Math.hypot(s.player.pos.x - e.pos.x, s.player.pos.z - e.pos.z);
    if (gap < leveler.special.length) clock.after(Math.max(0, gap / leveler.special.front - 0.2), () => sound.play('levelerPass', { gain: 1.1, at: { ...s.player.pos } }));
    rig.shake(0.35 * s.near(e.pos));
  } else if (e.cue === 'glow') {
    level.glow(e.size!);
    sound.play('charge', { gain: 0.7, rate: 1.3, at: e.pos });
  } else if (e.cue === 'spit') {
    level.spit(e.size!);
    sound.play('cannon', { gain: 0.5, rate: 1.2, at: e.pos });
    for (let i = 0; i < 6; i++) fx.sparks.emit({ ...e.pos, vx: rnd(5), vy: rnd(5), vz: rnd(5), size: 1.1, grow: 0.3, life: 0.12, color: i % 2 ? '#ff8a3c' : '#fff0c2' });
  } else if (e.cue === 'ease') level.ease();
}

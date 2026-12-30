import type { GameEvent } from '../../core/events';
import { enrage } from '../../view/foes/hornet';
import { rnd, type Scene } from '../scene';

/** 降りてくる羽音、掃射、墜落 */
export function hornetCue(s: Scene, e: Extract<GameEvent, { type: 'foe' }>) {
  const { fx, sound } = s;
  const { mech } = s.enemies[e.enemy];
  if (e.cue === 'drop') {
    enrage(mech, (e.size ?? 0.8) + 0.5);
    sound.play('hornetDive', { gain: 0.75, at: e.pos });
    fx.light(e.pos, 1.5);
  } else if (e.cue === 'shot') {
    sound.play('smg', { gain: 0.5, rate: 1.25, at: e.pos });
    fx.sparks.emit({ ...e.pos, size: 1.5, grow: 0.3, life: 0.06, color: '#ffd98a' });
  } else if (e.cue === 'fall') {
    s.hud.call('薄羽 破壊', 'もう高くは飛べない');
    fx.puffs(e.pos, 7, 4, 1.5, '#2e2b29', 1.3);
    for (let i = 0; i < 16; i++) fx.sparks.emit({ ...e.pos, vx: rnd(14), vy: rnd(8) + 4, vz: rnd(14), size: 0.4, grow: 0.2, life: 0.5, color: i % 2 ? '#8ff4ff' : '#ffffff', gravity: 26 });
  }
}

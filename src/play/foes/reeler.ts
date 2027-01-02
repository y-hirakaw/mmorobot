import { reelOf } from '../../view/foes/reeler';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const GLOW = '#d8f06a';

/** 帯繰り。帯を床へ繰り出す、流す、口で挟む、部品を放る */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const reel = reelOf(mech);
  const near = s.near(e.pos);
  if (e.cue === 'lay') {
    const time = e.to!.z;
    reel.lay(e.pos, enemy.yaw, e.size!, e.to!.x, time);
    // 板が順に床へ落ちる音。終わりに噛み合う
    for (let i = 0; i < 5; i++) clock.after((i / 5) * time * 0.75, () => sound.play('latch', { gain: 0.75, rate: 0.5 + i * 0.03, at: enemy.pos }));
    clock.after(time * 0.78, () => sound.play('thud', { gain: 0.6, rate: 0.9, at: enemy.pos }));
  } else if (e.cue === 'flow') {
    reel.flow(e.to!.x, e.to!.y > 0);
    sound.play('latch', { gain: 0.42, rate: 0.62, at: e.pos });
    // 胴と床の境で、板がこすれる
    for (let i = 0; i < 4; i++) fx.sparks.emit({ x: e.pos.x + rnd(3), y: 0.4, z: e.pos.z + rnd(1), vx: rnd(5), vy: 3 + Math.random() * 5, vz: rnd(5), size: 0.4, grow: 0.3, life: 0.28, color: i % 2 ? GLOW : '#fff6d8', gravity: 30 });
  } else if (e.cue === 'haul') {
    reel.haul(e.pos, enemy.yaw, e.size!, e.to!.z);
    // 近づくほど、巻く音が大きく聞こえる
    sound.play('latch', { gain: 0.34, rate: 0.5, at: e.pos });
    for (let i = 0; i < 2; i++) fx.sparks.emit({ x: e.pos.x + rnd(3), y: 0.4, z: e.pos.z + rnd(1), vx: rnd(4), vy: 2 + Math.random() * 4, vz: rnd(4), size: 0.4, grow: 0.3, life: 0.28, color: i % 2 ? GLOW : '#fff6d8', gravity: 30 });
  } else if (e.cue === 'stop') reel.stop();
  else if (e.cue === 'snap') {
    reel.bite = 0.42;
    sound.play('latch', { gain: 1, rate: 0.45, at: e.pos });
  } else if (e.cue === 'spit') reel.stop();
  else if (e.cue === 'bite') {
    sound.slam(e.pos);
    sound.play('clash', { gain: 0.7, rate: 0.7, at: e.pos });
    rig.shake(0.7 * near);
    const p = s.player.pos;
    fx.hit({ x: p.x, y: p.y + 3.5, z: p.z }, e.to!, true);
    for (let i = 0; i < 14; i++) fx.sparks.emit({ ...e.pos, y: e.pos.y + 1, vx: rnd(16), vy: 4 + Math.random() * 10, vz: rnd(16), size: 0.7, grow: 0.3, life: 0.35, color: i % 2 ? '#ffb347' : '#fff6d8', gravity: 34 });
  } else if (e.cue === 'toss') {
    reel.toss = 1;
    sound.play('cannon', { gain: 0.45, rate: 0.75, at: e.pos });
  }
}

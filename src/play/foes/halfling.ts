import { halfOf } from '../../view/foes/halfling';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const SLOTS = ['armR', 'armL', 'head'] as const;
const GLOW = '#d8f06a';

/** 組みかけ。受け口に部品を付ける、槌を打ち下ろす、びょうを打つ */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const half = halfOf(mech);
  const near = s.near(e.pos);
  if (e.cue === 'fit') {
    const time = e.size!;
    half.bring(SLOTS[e.to!.x], time);
    for (let i = 0; i < 6; i++) clock.after((i / 6) * time * 0.8, () => {
      const a = Math.random() * 6.3;
      const r = 2.4;
      fx.sparks.emit({ x: e.pos.x + Math.sin(a) * r, y: enemy.pos.y + 0.4, z: e.pos.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.4, vy: (e.pos.y - enemy.pos.y) * 2.6, vz: -Math.cos(a) * r * 2.4, size: 0.8, grow: 0.2, life: 0.36, color: i % 3 ? GLOW : '#ffffff' });
    });
    for (const k of [0.15, 0.45, 0.72]) clock.after(time * k, () => sound.play('latch', { gain: 0.6, rate: 0.9 + k * 0.5, at: enemy.pos }));
  } else if (e.cue === 'fitted') {
    half.fit = null;
    half.grow(SLOTS[e.size!]);
    sound.play('latch', { gain: 1.1, rate: 0.7, at: e.pos });
    fx.light(e.pos, 3);
    for (let i = 0; i < 12; i++) fx.sparks.emit({ ...e.pos, vx: rnd(10), vy: rnd(8) + 3, vz: rnd(10), size: 0.5, grow: 0.3, life: 0.3, color: i % 2 ? GLOW : '#fff6d8', gravity: 30 });
  } else if (e.cue === 'unfit') {
    half.take(SLOTS[e.to!.x], e.size!);
    for (const k of [0.05, 0.3]) clock.after(e.size! * k, () => sound.play('latch', { gain: 0.7, rate: 1.3 - k, at: enemy.pos }));
    for (let i = 0; i < 8; i++) fx.sparks.emit({ ...e.pos, vx: rnd(7), vy: rnd(5) + 2, vz: rnd(7), size: 0.5, grow: 0.3, life: 0.3, color: '#f2a63c', gravity: 30 });
  } else if (e.cue === 'unfitted') {
    // 外した部品は、足元の床へ落とす
    half.shed(SLOTS[e.size!]);
    sound.play('latch', { gain: 0.9, rate: 0.55, at: e.pos });
    s.debris.chips({ x: enemy.pos.x + Math.sin(enemy.yaw) * 2.4, y: enemy.pos.y + 1.6, z: enemy.pos.z + Math.cos(enemy.yaw) * 2.4 }, { x: 0, y: -1, z: 0 }, '#e08a34', 5, 1.1);
  } else if (e.cue === 'keep') half.keep();
  else if (e.cue === 'whole') {
    // 仕上がった。光が1周する
    fx.ring(enemy.pos, 8, 9, 1.8, GLOW);
    sound.play('charge', { gain: 0.5, rate: 1.4, at: e.pos });
  } else if (e.cue === 'wind') {
    half.hammer = 1;
    sound.play('charge', { gain: 0.45, rate: 1.25, at: e.pos });
  } else if (e.cue === 'tap') {
    // ヒナノの機体を外す手。振り上げて、軽く打つ。もうすぐ外れるときは、間が詰まる
    half.hammer = 0.55;
    clock.after(0.22, () => {
      half.hammer = -0.55;
      sound.play('latch', { gain: e.size ? 1.05 : 0.7, rate: e.size ? 1.15 : 0.85, at: e.pos });
      for (let i = 0; i < (e.size ? 9 : 5); i++) fx.sparks.emit({ ...e.pos, vx: rnd(8), vy: 3 + Math.random() * 6, vz: rnd(8), size: 0.45, grow: 0.3, life: 0.3, color: i % 2 ? '#ffd34d' : '#fff6d8', gravity: 30 });
    });
    clock.after(0.36, () => half.hammer < 0 && (half.hammer = 0));
  } else if (e.cue === 'pound' || e.cue === 'miss') {
    half.hammer = -1;
    clock.after(0.28, () => half.hammer < 0 && (half.hammer = 0));
    sound.slam(e.pos);
    fx.ring(e.pos, 7, 8, 1.7);
    rig.shake((e.cue === 'pound' ? 0.5 : 0.16) * near);
    if (e.cue === 'pound') {
      const p = s.player.pos;
      fx.hit({ x: p.x, y: p.y + 4, z: p.z }, e.to ?? { x: 0, y: 1, z: 0 }, true);
    }
  } else if (e.cue === 'rivet') {
    half.kick = 1;
    sound.play('smg', { gain: 0.6, rate: 0.72, at: e.pos });
    for (let i = 0; i < 3; i++) fx.sparks.emit({ ...e.pos, vx: Math.sin(enemy.yaw) * 22 + rnd(5), vy: rnd(4), vz: Math.cos(enemy.yaw) * 22 + rnd(5), size: 1, grow: 0.2, life: 0.08, color: i ? '#f2a63c' : '#fff3cf' });
  } else if (e.cue === 'aim') sound.play('latch', { gain: 0.5, rate: 1.5, at: e.pos });
  else if (e.cue === 'ease') {
    half.hammer = 0;
    half.fit = null;
  }
}

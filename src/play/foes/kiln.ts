import * as THREE from 'three';
import { forgeOf } from '../../view/foes/kiln';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const at = new THREE.Vector3();
/** 溶けた鉄の軌跡を、1秒あたり何回描くか */
const RATE = 30;

/** 百槌炉。天井の槌、溶けた鉄、炉の吹き出し、墜落を見せる */
export function cue(s: Scene, e: Cue) {
  const { fx, rig, sound, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const forge = forgeOf(mech);
  const near = s.near(e.pos);
  if (e.cue === 'hammer') {
    const { x, y, z } = e.pos;
    sound.play('latch', { gain: 0.8, rate: 0.45, at: { x, y: 20, z } });
    forge.drop({ x, z, t: 0, time: e.size!, loud: () => {
      sound.play('kilnHammer', { gain: 1.2, at: { x, y, z } });
      rig.shake(0.75 * near);
      rig.punch(6 * near);
      fx.ring({ x, y, z }, 26, 24, 2.6, '#8a7a66');
      for (let i = 0; i < 24; i++) fx.sparks.emit({ x: x + rnd(4), y: y + 0.4, z: z + rnd(4), vx: rnd(24), vy: 6 + Math.random() * 16, vz: rnd(24), size: 0.4, grow: 0.2, life: 0.35 + Math.random() * 0.3, color: i % 3 ? '#ffb347' : '#fff6d8', gravity: 40 });
    } });
  } else if (e.cue === 'pour' && e.to) {
    const { to } = e;
    const time = e.size!;
    mech.recoilL = 1;
    forge.spout.getWorldPosition(at);
    const from = { x: at.x, y: at.y, z: at.z };
    sound.play('ignite', { gain: 0.35, rate: 0.7 + Math.random() * 0.2, at: from });
    const n = Math.floor(time * RATE);
    for (let i = 1; i < n; i++) clock.after((i / n) * time, () => {
      const k = i / n;
      const p = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + 44 * k * (1 - k), z: from.z + (to.z - from.z) * k };
      fx.sparks.emit({ ...p, size: 1.9, grow: 0.5, life: 0.16, color: '#ff7a22' });
      fx.sparks.emit({ ...p, size: 1, grow: 0.4, life: 0.1, color: '#fff0c0' });
      if (i % 4 === 0) fx.sparks.emit({ ...p, vx: rnd(2), vz: rnd(2), size: 0.4, grow: 0.3, life: 0.4, color: '#ff9a3c', gravity: 30 });
    });
    clock.after(time, () => {
      sound.play('kilnPour', { gain: 0.6, at: to });
      for (let i = 0; i < 10; i++) {
        const [a, r] = [Math.random() * 6.28, Math.random() * 4];
        fx.sparks.emit({ x: to.x + Math.sin(a) * r, y: to.y + 0.2, z: to.z + Math.cos(a) * r, size: 1.3, grow: 0.3, life: 0.9 + Math.random() * 0.6, color: i % 2 ? '#ff4a1e' : '#ff8a2c' });
      }
    });
  } else if (e.cue === 'glint') {
    forge.glint = e.size!;
    sound.play('charge', { gain: 0.8, rate: 1.7, at: e.pos });
  } else if (e.cue === 'brew') {
    const time = e.size!;
    forge.heat = 1.4;
    sound.play('kilnBrew', { gain: 1.2, at: e.pos });
    const from = mech.upper.getWorldPosition(at.clone());
    const n = Math.floor(time * 20);
    // 息を吸い込み、床へ向けて吹く
    for (let i = 0; i < n; i++) clock.after((i / n) * time, () => {
      const [a, r] = [Math.random() * 6.28, 9 + Math.random() * 5];
      fx.sparks.emit({ x: from.x + Math.sin(a) * r, y: from.y - 3, z: from.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.6, vy: 1, vz: -Math.cos(a) * r * 2.6, size: 0.9, grow: 0.2, life: 0.36, color: '#ff9a3c' });
    });
    clock.after(time, () => {
      if (enemy.mode === 'dead') return;
      rig.shake(near);
      rig.punch(10 * near);
      fx.light({ ...e.pos, y: 4 }, 12);
      fx.ring(e.pos, 50, 44, 4, '#5a463a');
      for (let i = 0; i < 90; i++) {
        const [a, v] = [Math.random() * 6.28, 20 + Math.random() * 30];
        fx.sparks.emit({ x: e.pos.x, y: e.pos.y + 1.5, z: e.pos.z, vx: Math.sin(a) * v, vy: Math.random() * 7, vz: Math.cos(a) * v, size: 2.6, grow: 1.4, life: 0.3 + Math.random() * 0.25, color: i % 3 ? '#ff7a22' : '#ffe0a0', drag: 1.6 });
      }
    });
  } else if (e.cue === 'drop') {
    sound.play('tear', { gain: 1.1, rate: 0.5, at: e.pos });
    clock.after(0.5, () => {
      sound.slam(e.pos);
      sound.play('kilnHammer', { gain: 1.1, rate: 0.8, at: e.pos });
      rig.shake(1.1 * near);
      rig.punch(9 * near);
      mech.crouchVel += 6;
      fx.ring(e.pos, 50, 30, 4);
    });
  } else if (e.cue === 'leap') {
    sound.play('latch', { gain: 0.9, rate: 0.7, at: e.pos });
    fx.puffs(e.pos, 7, 6, 2, '#8a8074', 0.9);
  }
}

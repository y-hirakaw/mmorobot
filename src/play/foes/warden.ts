import * as THREE from 'three';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const at = new THREE.Vector3();

/** 盾持ちの演出。受ける、引いて溜める、突き飛ばす、散弾を撃つ */
export function warden(s: Scene, e: Cue) {
  const v = s.enemies[e.enemy];
  const { mech, enemy } = v;
  const { fx, sound } = s;
  const arm = mech.root.userData;
  if (e.cue === 'block') {
    v.hit('armL', false);
    sound.play('chopHit', { gain: 0.45, rate: 1.35, at: e.pos });
    for (let i = 0; i < 7; i++) fx.sparks.emit({ ...e.pos, vx: Math.sin(enemy.yaw) * 9 + rnd(16), vy: rnd(12) + 5, vz: Math.cos(enemy.yaw) * 9 + rnd(16), size: 0.45, grow: 0.2, life: 0.12 + Math.random() * 0.2, color: i % 3 ? '#ffd23d' : '#ffffff', gravity: 34 });
  } else if (e.cue === 'brace') {
    arm.pull = 1;
    v.hit('armL', true);
    sound.play('wardenBrace', { gain: 1, at: e.pos });
    // 足元の土を踏みしめる
    fx.ring(e.pos, 14, 7, 2);
  } else if (e.cue === 'ease') {
    arm.pull = 0;
  } else if (e.cue === 'rush') {
    arm.pull = 0;
    arm.thrust = 1;
    sound.play('dash', { gain: 1, rate: 0.8, at: e.pos });
    fx.ring(e.pos, 18, 12, 2.6);
    s.rig.shake(0.2 * s.near(e.pos));
  } else if (e.cue === 'shove') {
    sound.play('wardenShove', { gain: 1.1 });
    fx.burst(e.pos, { x: Math.sin(enemy.yaw), y: 0, z: Math.cos(enemy.yaw) }, 0.35);
    s.rig.shake(0.9);
    s.rig.punch(5);
    s.clock.stop(0.07);
  } else if (e.cue === 'scatter') {
    mech.recoilR = 1;
    mech.muzzleR.getWorldPosition(at);
    const p = { x: at.x, y: at.y, z: at.z };
    sound.play('wardenShot', { gain: 1.1, at: p });
    fx.light(p, 4);
    s.rig.shake(0.25 * s.near(p));
    for (let i = 0; i < 20; i++) {
      const k = 10 + Math.random() * 34;
      const a = enemy.yaw + rnd(0.32);
      fx.sparks.emit({ ...p, vx: Math.sin(a) * k, vy: rnd(5), vz: Math.cos(a) * k, size: 1.8, grow: 0.3, life: 0.05 + Math.random() * 0.09, color: i % 3 ? '#ff8a3a' : '#fff1c4' });
    }
    fx.puffs(p, 5, 6, 1.6, '#a59c87', 0.8);
  }
}

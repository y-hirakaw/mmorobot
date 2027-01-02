import * as THREE from 'three';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const at = new THREE.Vector3();

/** 第4話の戦いで、棟の奥から来る前。黄色い灯りが点滅し、重い足音が近づく */
function alarm(s: Scene, e: Cue) {
  const { fx, sound, clock } = s;
  const time = e.size!;
  const from = { ...e.pos };
  sound.play('wardenBrace', { gain: 1.2, rate: 0.6, at: from });
  for (let i = 0; i < 5; i++) clock.after((time * i) / 5, () => {
    sound.play('step', { gain: 0.7 + i * 0.12, rate: 0.55, at: { x: from.x, y: 0, z: from.z } });
    fx.light({ x: from.x, y: 9, z: from.z }, 9);
    for (const side of [-1, 1]) fx.sparks.emit({ x: from.x, y: 9, z: from.z + side * 3, vx: 0, vy: 0, vz: 0, size: 11, grow: 0.5, life: 0.2, color: '#ffd23d' });
    s.rig.shake(0.05 + i * 0.02);
  });
}

/** 盾持ちの演出。受ける、引いて溜める、突き飛ばす、散弾を撃つ */
export function cue(s: Scene, e: Cue) {
  const v = s.enemies[e.enemy];
  const { mech, enemy } = v;
  const { fx, sound } = s;
  if (e.cue === 'alarm') return alarm(s, e);
  if (e.cue === 'clang') {
    // 盾が弾をはじく。白い火花が、手前と横へ大きく跳ね返る
    sound.play('parry', { gain: 0.7, rate: 1.15 + Math.random() * 0.2, at: e.pos });
    fx.light(e.pos, 3.2, '#cfe6ff');
    const [x, z] = [Math.sin(enemy.yaw), Math.cos(enemy.yaw)];
    for (let i = 0; i < 16; i++) {
      const side = rnd(30);
      fx.sparks.emit({ ...e.pos, vx: x * 15 + z * side, vy: rnd(16) + 7, vz: z * 15 - x * side, size: i % 4 ? 0.7 : 1.3, grow: 0.15, life: 0.14 + Math.random() * 0.2, color: i % 3 ? '#ffffff' : '#9fd0ff', gravity: 26 });
    }
    return;
  }
  const arm = mech.root.userData;
  if (e.cue === 'block') {
    v.hit('armL', false);
    sound.play('parry', { gain: 0.45, rate: 1.35, at: e.pos });
    for (let i = 0; i < 7; i++) fx.sparks.emit({ ...e.pos, vx: Math.sin(enemy.yaw) * 9 + rnd(16), vy: rnd(12) + 5, vz: Math.cos(enemy.yaw) * 9 + rnd(16), size: 0.45, grow: 0.2, life: 0.12 + Math.random() * 0.2, color: i % 3 ? '#ffd23d' : '#ffffff', gravity: 34 });
  } else if (e.cue === 'brace') {
    arm.pull = 1;
    v.hit('armL', true);
    sound.play('wardenBrace', { gain: 1, at: e.pos });
    // 足元の土を踏みしめる
    fx.ring(e.pos, 14, 7, 2);
  } else if (e.cue === 'ease') {
    arm.pull = 0;
  } else if (e.cue === 'bar') {
    // 盾を床へ突いて、立ちふさがる
    sound.play('wardenBrace', { gain: 1.1, rate: 0.85, at: e.pos });
    sound.play('thud', { gain: 1, rate: 0.8, at: e.pos });
    fx.ring(e.pos, 16, 10, 2.6);
    s.rig.shake(0.3 * s.near(e.pos));
  } else if (e.cue === 'jarred') {
    // 盾がはじかれて、横が空く
    arm.pull = 0;
    sound.play('parry', { gain: 1, rate: 0.7, at: e.pos });
    fx.light({ x: e.pos.x, y: 5, z: e.pos.z }, 5);
    fx.ring(e.pos, 20, 12, 2.4);
    for (let i = 0; i < 26; i++) fx.sparks.emit({ x: e.pos.x + rnd(2), y: 4.5 + rnd(2), z: e.pos.z + rnd(2), vx: rnd(20), vy: 5 + Math.random() * 14, vz: rnd(20), size: 0.9, grow: 0.3, life: 0.4, color: i % 3 ? '#ffd23d' : '#ffffff', gravity: 30 });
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

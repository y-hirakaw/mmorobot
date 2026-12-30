import * as THREE from 'three';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const at = new THREE.Vector3();
/** 弾の軌跡を何コマに分けて描くか（1秒あたり）と、山なりの高さの割合 */
const RATE = 40;
const ARC = 0.55;

/** 臼砲の演出。砲身を起こし、火を噴いて沈み、弾が山なりに落ちてくる */
export function mortar(s: Scene, e: Cue) {
  const { mech } = s.enemies[e.enemy];
  const { fx, sound, clock } = s;
  const seat = mech.root.userData;
  if (e.cue === 'lay') {
    seat.lay = 1;
    sound.play('latch', { gain: 0.9, rate: 0.5, at: e.pos });
  } else if (e.cue === 'stow') {
    seat.lay = 0;
  } else if (e.cue === 'launch' && e.to) {
    mech.recoilR = 1;
    mech.crouchVel += 7;
    mech.muzzleR.getWorldPosition(at);
    const from = { x: at.x, y: at.y, z: at.z };
    const yaw = s.enemies[e.enemy].enemy.yaw;
    sound.play('mortarShot', { gain: 1.1, at: from });
    fx.light(from, 4);
    s.rig.shake(0.22 * s.near(from));
    // 砲口から上へ抜ける火と、輪になって残る煙
    for (let i = 0; i < 16; i++) {
      const v = 8 + Math.random() * 20;
      fx.sparks.emit({ ...from, vx: Math.sin(yaw) * v * 0.4 + rnd(3), vy: v * 0.9, vz: Math.cos(yaw) * v * 0.4 + rnd(3), size: 2.4, grow: 0.4, life: 0.08 + Math.random() * 0.1, color: i % 3 ? '#ff9a3c' : '#fff1c4' });
    }
    fx.puffs(from, 9, 6, 2, '#b5ab93', 1.3);
    fx.ring({ x: mech.root.position.x, y: mech.root.position.y, z: mech.root.position.z }, 12, 9, 2.2);
    // 弾。落ちる時刻は、輪が満ちる時刻と同じ
    const time = e.size ?? 1;
    const { to } = e;
    const far = Math.hypot(to.x - from.x, to.z - from.z);
    const high = Math.max(16, far * ARC);
    const n = Math.floor(time * RATE);
    for (let i = 1; i < n; i++) clock.after((i / n) * time, () => {
      const k = i / n;
      const p = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + high * 4 * k * (1 - k), z: from.z + (to.z - from.z) * k };
      fx.sparks.emit({ ...p, size: 2.6, grow: 0.4, life: 0.07, color: '#ff5a3c' });
      fx.sparks.emit({ ...p, size: 1.3, grow: 0.4, life: 0.09, color: '#fff0c8' });
      if (i % 2) fx.smoke.emit({ ...p, size: 0.9, grow: 2, life: 0.7, color: '#7b7467', alpha: 0.6 });
    });
    clock.after(Math.max(0, time - 0.95), () => sound.play('mortarFall', { gain: 0.55, at: to }));
  }
}

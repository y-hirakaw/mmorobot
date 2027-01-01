import * as THREE from 'three';
import { Fencer, type Stroke } from '../../view/blade';
import { blendArm, type ArmPose } from '../../view/hold';
import { after } from '../../view/machine';
import type { Mech } from '../../view/mechModel';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';
import { burn } from './rival';

const at = new THREE.Vector3();
const MOVES: Stroke['move'][] = ['kesa', 'sweep', 'back'];
type Shape = 'fore' | 'back' | 'open';
type Pose = 'none' | Shape;
/** 噴射の色。火薬の黄みの強い炎 */
const FIRE = '#ffa83c';
interface Hands { fencer: Fencer; turn: number; pose: Pose; w: number; poses: Record<Shape, ArmPose>; shown: Shape }
const hands = new WeakMap<Mech, Hands>();

/** 斬る動きは自機と同じ物。砲の腕は、後ろへ回す形と、口を上げて弾を込める形を混ぜる */
function handsOf(s: Scene, mech: Mech): Hands {
  let h = hands.get(mech);
  if (!h) {
    const { L } = mech.arms!;
    const face = (x: number, y: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0, 'YXZ'));
    const poses = {
      fore: L.aim,
      back: L.reach(new THREE.Vector3(0.85, -1.55, -1.1), new THREE.Vector3(1, 0.2, -0.3), face(0.12, Math.PI - 0.1)),
      open: L.reach(new THREE.Vector3(1.15, -0.75, 0.75), new THREE.Vector3(0.6, -1, -0.5), face(-0.85, 0.95)),
    };
    h = { fencer: new Fencer(s.stage.scene), turn: 0, pose: 'none', w: 0, poses, shown: 'back' };
    hands.set(mech, h);
    const k = h;
    after.set(mech, (dt) => {
      k.w += ((k.pose === 'none' ? 0 : 1) - k.w) * (1 - Math.exp(-dt * (k.pose === 'none' ? 7 : 16)));
      if (k.pose !== 'none') k.shown = k.pose;
      if (k.w > 0.01) blendArm(L, k.poses[k.shown], k.w);
      k.fencer.update(mech, dt, true);
    });
  }
  return h;
}
const muzzle = (mech: Mech) => {
  mech.muzzleL.getWorldPosition(at);
  return { x: at.x, y: at.y, z: at.z };
};
/** 砲口の炎。dir へ噴き出す */
function flash(s: Scene, p: { x: number; y: number; z: number }, dir: { x: number; z: number }, n: number, pace: number) {
  s.fx.light(p, 5);
  for (let i = 0; i < n; i++) s.fx.sparks.emit({ ...p, vx: dir.x * pace * Math.random() + rnd(7), vy: rnd(6), vz: dir.z * pace * Math.random() + rnd(7), size: 1.7, grow: 0.3, life: 0.1 + Math.random() * 0.14, color: i % 3 ? '#ff9a3c' : '#fff3cf' });
}

/** 継ぎ武者。横へ跳ぶ、砲で狙う、砲を後ろへ回す、反動で飛び込む、斬る、装填する */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const near = s.near(e.pos);
  const h = handsOf(s, mech);
  const gun = enemy.parts.armL > 0;
  if (e.cue === 'step' && e.to) {
    sound.play('dash', { gain: 0.5, rate: 1.3, at: e.pos });
    burn(s, mech, e.to, 8, FIRE);
    fx.ring(e.pos, 6, 8, 1.6);
  } else if (e.cue === 'aim') {
    h.pose = 'fore';
    sound.play('latch', { gain: 0.8, rate: 1.1, at: e.pos });
    // 撃つ前ぶれ。砲口が明るくなっていく
    for (let i = 0; i < 5; i++) clock.after((i / 5) * e.size!, () => gun && fx.light(muzzle(mech), 1 + i * 0.5));
  } else if (e.cue === 'shot') {
    mech.recoilL = 1;
    clock.after(0.3, () => h.pose === 'fore' && (h.pose = 'none'));
    flash(s, muzzle(mech), { x: Math.sin(enemy.yaw), z: Math.cos(enemy.yaw) }, 12, 40);
    sound.play('cannon', { gain: 0.9, rate: 1.05, at: e.pos });
    fx.ring(enemy.pos, 9, 9, 1.8);
  } else if (e.cue === 'wind') {
    h.pose = gun ? 'back' : 'none';
    h.fencer.ready({ move: MOVES[h.turn++ % MOVES.length], side: 'R', color: 'heavy', span: [1, 6.4], wind: e.size });
    sound.play('latch', { gain: 1, rate: 0.75, at: e.pos });
    sound.play('charge', { gain: 0.7, rate: 1.5, at: e.pos });
    // 後ろへ回した砲口に火が溜まる
    for (let i = 0; i < 9; i++) clock.after((i / 9) * e.size!, () => {
      if (!gun || h.pose !== 'back') return;
      const p = muzzle(mech);
      fx.light(p, 1 + i * 0.35);
      for (let n = 0; n < 4; n++) fx.sparks.emit({ ...p, vx: rnd(4), vy: rnd(4) + 2, vz: rnd(4), size: 0.6 + i * 0.08, grow: 0.2, life: 0.22, color: n ? '#ff9a3c' : '#fff3cf' });
    });
  } else if ((e.cue === 'blow' || e.cue === 'dash') && e.to) {
    const dir = e.to;
    const back = { x: -dir.x, z: -dir.z };
    if (e.cue === 'blow') {
      const p = muzzle(mech);
      flash(s, p, back, 34, 62);
      fx.puffs(p, 9, 5, 2.4, '#4a4540', 1.3);
      sound.play('cannon', { gain: 1.25, rate: 0.85, at: e.pos });
      fx.ring(e.pos, 22, 18, 2.8);
      rig.shake(0.3 * near);
      clock.after(0.12, () => (h.pose = 'none'));
    }
    sound.play('dash', { gain: 1, rate: 0.9, at: e.pos });
    for (let i = 0; i < Math.floor((e.size ?? 0.3) * 40); i++) clock.after(i / 40, () => burn(s, mech, dir, 2, FIRE));
  } else if (e.cue === 'slash' || e.cue === 'miss') {
    const hit = e.cue === 'slash';
    h.pose = 'none';
    h.fencer.strike(mech, hit);
    sound.play(hit ? 'clash' : 'swing', { gain: 1, at: e.pos });
    fx.ring(enemy.pos, 9, 9, 2);
    if (!hit) return;
    rig.shake(0.7);
    rig.punch(6);
    clock.stop(0.08);
    const p = s.player.pos;
    fx.hit({ x: p.x, y: p.y + 5, z: p.z }, e.to ?? { x: 0, y: 1, z: 0 }, true);
  } else if (e.cue === 'load') {
    // 空の薬莢を捨て、砲口を上げて込める。湯気が出ている間が攻めどき
    h.pose = 'open';
    const time = e.size!;
    sound.play('latch', { gain: 1.1, rate: 0.6, at: e.pos });
    for (let i = 0; i < 26; i++) clock.after((0.14 + (i / 26) * 0.76) * time, () => h.pose === 'open' && fx.puffs(muzzle(mech), 2, 3.2, 1.9, '#e4ddcd', 1.5));
    for (const [k, rate] of [[0.3, 1.2], [0.52, 1.25], [0.74, 1.3], [0.93, 0.8]]) clock.after(time * k, () => h.pose === 'open' && sound.play('latch', { gain: 0.9, rate, at: enemy.pos }));
  } else if (e.cue === 'ease') {
    h.pose = 'none';
    h.fencer.clear();
  }
}

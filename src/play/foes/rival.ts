import * as THREE from 'three';
import { Fencer, type Stroke } from '../../view/blade';
import { after } from '../../view/machine';
import type { Mech } from '../../view/mechModel';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const at = new THREE.Vector3();
const MOVES: Stroke['move'][] = ['kesa', 'back', 'sweep'];
const hands = new WeakMap<Mech, { fencer: Fencer; turn: number }>();

/** 斬る動きは自機と同じ物を使う。機体を組み直したら作り直す */
function handsOf(s: Scene, mech: Mech) {
  let h = hands.get(mech);
  if (!h) {
    h = { fencer: new Fencer(s.stage.scene), turn: 0 };
    hands.set(mech, h);
    const { fencer } = h;
    after.set(mech, (dt) => fencer.update(mech, dt, true));
  }
  return h;
}

/** 噴射の炎。向いている先と反対へ噴く */
export function burn(s: Scene, mech: Mech, dir: { x: number; z: number }, n: number, color = '#ff4a2c') {
  for (const k of mech.nozzles) {
    k.getWorldPosition(at);
    for (let i = 0; i < n; i++) s.fx.sparks.emit({ x: at.x + rnd(0.3), y: at.y + rnd(0.3), z: at.z + rnd(0.3), vx: -dir.x * 26 + rnd(5), vy: rnd(4), vz: -dir.z * 26 + rnd(5), size: 1.5, grow: 0.2, life: 0.12 + Math.random() * 0.14, color: i % 3 ? color : '#ffe0b0' });
  }
}

/** 謎の乗り手。横へ跳ぶ、刀を引く、踏み込む、斬る、撃つ、背中が焼ける */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const near = s.near(e.pos);
  const armed = enemy.parts.armR > 0;
  if (e.cue === 'step' && e.to) {
    sound.play('dash', { gain: 0.7, rate: 1.15, at: e.pos });
    burn(s, mech, e.to, 14);
    fx.ring(e.pos, 9, 11, 1.9);
  } else if (e.cue === 'wind') {
    if (armed) {
      const h = handsOf(s, mech);
      h.fencer.ready({ move: MOVES[h.turn++ % MOVES.length], side: 'R', color: 'heavy', span: [1.2, 7.8], wind: e.size });
    }
    sound.play('charge', { gain: 0.75, rate: 1.9, at: e.pos });
    // 踏み込む前触れ。目と刀が光る
    fx.light(e.pos, 5);
    for (let i = 0; i < 16; i++) fx.sparks.emit({ x: e.pos.x + rnd(1.6), y: e.pos.y + rnd(2.4), z: e.pos.z + rnd(1.6), vx: rnd(5), vy: 5 + Math.random() * 8, vz: rnd(5), size: 0.7, grow: 0.2, life: 0.35, color: i % 3 ? '#ff4a2c' : '#ffe0b0' });
    fx.ring(enemy.pos, 8, 6, 1.6);
  } else if (e.cue === 'rush' && e.to) {
    sound.play('dash', { gain: 1.1, rate: 0.85, at: e.pos });
    const n = Math.floor((e.size ?? 0.3) * 40);
    const dir = e.to;
    for (let i = 0; i < n; i++) clock.after(i / 40, () => burn(s, mech, dir, 4));
    fx.ring(e.pos, 20, 16, 2.6);
    rig.shake(0.2 * near);
  } else if (e.cue === 'slash' || e.cue === 'miss') {
    const hit = e.cue === 'slash';
    if (armed) {
      handsOf(s, mech).fencer.strike(mech, hit);
      sound.play(hit ? 'clash' : 'swing', { gain: 1, at: e.pos });
    }
    if (!hit) return;
    rig.shake(0.8);
    rig.punch(7);
    clock.stop(0.09);
    const p = s.player.pos;
    fx.hit({ x: p.x, y: p.y + 5, z: p.z }, e.to ?? { x: 0, y: 1, z: 0 }, true);
  } else if (e.cue === 'shot') {
    mech.recoilL = 0.6;
    mech.muzzleL.getWorldPosition(at);
    const p = { x: at.x, y: at.y, z: at.z };
    sound.play('smg', { gain: 0.8, rate: 0.8, at: p });
    fx.light(p, 2.4);
    for (let i = 0; i < 5; i++) fx.sparks.emit({ ...p, vx: Math.sin(enemy.yaw) * 24 + rnd(6), vy: rnd(5), vz: Math.cos(enemy.yaw) * 24 + rnd(6), size: 1.2, grow: 0.2, life: 0.08, color: i % 2 ? '#ff6a3a' : '#fff1c4' });
  } else if (e.cue === 'fume') {
    fx.puffs(e.pos, 2, 2.2, 1.3, '#1f1b1a', 1.6);
    if (Math.random() < 0.4) fx.sparks.emit({ ...e.pos, vx: rnd(6), vy: 6 + Math.random() * 6, vz: rnd(6), size: 0.5, grow: 0.3, life: 0.5, color: '#ff6a2c', gravity: 22 });
  }
}

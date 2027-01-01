import * as THREE from 'three';
import { Fencer, type Stroke } from '../../view/blade';
import { blendArm } from '../../view/hold';
import { after } from '../../view/machine';
import { MAIN_ONLY } from '../../view/layers';
import type { Mech } from '../../view/mechModel';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';
import { burn } from './rival';

const at = new THREE.Vector3();
const MOVES: Stroke['move'][] = ['quake', 'kesa'];
/** この土地の機械に共通の、溜まった熱の色 */
const HEAT = '#ff6a2c';
const HOT = '#fff0c2';
/** 光の線が残る時間（秒） */
const LINGER = 0.07;

interface Hands { fencer: Fencer; turn: number; open: boolean; w: number; /** 床へほどけた割合。1で見えなくなる */ flat: number; want: number; pace: number; line: THREE.Mesh; mat: THREE.MeshBasicMaterial; beat: number; size: THREE.Vector3 | null }
const hands = new WeakMap<Mech, Hands>();

function handsOf(s: Scene, mech: Mech): Hands {
  let h = hands.get(mech);
  if (h) return h;
  const mat = new THREE.MeshBasicMaterial({ color: HEAT, transparent: true, opacity: 0.8, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  // 焼けた床の上でも見えるよう、芯は白く、まわりを暗くふちどる
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: '#1a0f16', transparent: true, opacity: 0.62, depthWrite: false, fog: false }));
  const line = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), mat);
  rim.scale.set(2.6, 2.6, 1);
  rim.renderOrder = 1;
  line.renderOrder = 2;
  line.add(rim);
  line.traverse((o) => o.layers.set(MAIN_ONLY));
  line.visible = false;
  h = { fencer: new Fencer(s.stage.scene), turn: 0, open: false, w: 0, flat: 0, want: 0, pace: 3, line, mat, beat: 0, size: null };
  // 刃は腕と一体なので、左手を柄に添えない
  h.fencer.oneHand = true;
  // この土地では、熱いほど橙に見える（W27）
  h.fencer.most = 0.45;
  hands.set(mech, h);
  const k = h;
  const { L } = mech.arms!;
  after.set(mech, (dt) => {
    // 畳んでいる間は腕を下ろし、開いたら前へ構える
    k.w += ((k.open ? 1 : 0) - k.w) * (1 - Math.exp(-dt * 9));
    blendArm(L, L.rest, 1);
    blendArm(L, L.aim, k.w);
    // 畳んだ銃は、開くと倍の長さに伸びる
    L.grip.scale.z = 0.6 + k.w * 0.75;
    k.fencer.update(mech, dt, true);
    k.flat += Math.sign(k.want - k.flat) * Math.min(Math.abs(k.want - k.flat), dt * k.pace);
    k.size ??= mech.root.scale.clone();
    // 体が薄い板にほどけて、床へ広がる
    const f = k.flat * k.flat;
    mech.root.scale.set(k.size.x * (1 + f * 0.9), k.size.y * Math.max(0.02, 1 - f), k.size.z * (1 + f * 0.9));
  });
  return h;
}
const muzzle = (mech: Mech) => {
  mech.muzzleL.getWorldPosition(at);
  return { x: at.x, y: at.y, z: at.z };
};

/** 裁ち手。刃を噴かして踏み込む、銃を開いて撃つ、床へもぐって近くで組み上がる */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const near = s.near(e.pos);
  const h = handsOf(s, mech);
  if (e.cue === 'wind') {
    h.fencer.ready({ move: MOVES[h.turn++ % MOVES.length], side: 'R', color: 'heavy', span: [2, 9.9], wind: e.size, jets: true });
    sound.play('charge', { gain: 0.7, rate: 1.7, at: e.pos });
    sound.play('latch', { gain: 0.8, rate: 1.3, at: e.pos });
  } else if (e.cue === 'rush' && e.to) {
    const dir = e.to;
    sound.play('dash', { gain: 1.1, rate: 1.05, at: e.pos });
    for (let i = 0; i < Math.floor((e.size ?? 0.3) * 40); i++) clock.after(i / 40, () => burn(s, mech, dir, 2, HEAT));
    fx.ring(e.pos, 12, 13, 2);
    rig.shake(0.18 * near);
  } else if (e.cue === 'slash' || e.cue === 'miss') {
    const hit = e.cue === 'slash';
    h.fencer.strike(mech, hit);
    sound.play(hit ? 'clash' : 'swing', { gain: 1, rate: 1.1, at: e.pos });
    if (!hit) return;
    rig.shake(0.7);
    rig.punch(6);
    clock.stop(0.08);
    const p = s.player.pos;
    fx.hit({ x: p.x, y: p.y + 5, z: p.z }, e.to ?? { x: 0, y: 1, z: 0 }, true);
  } else if (e.cue === 'draw') {
    h.open = true;
    for (const [k, rate] of [[0.1, 1.5], [0.35, 1.3], [0.6, 1.1], [0.85, 0.9]]) clock.after(e.size! * k, () => sound.play('latch', { gain: 0.9, rate, at: enemy.pos }));
  } else if (e.cue === 'aim') {
    h.open = true;
    sound.play('charge', { gain: 0.5, rate: 2, at: e.pos });
  } else if (e.cue === 'fold') {
    h.open = false;
    sound.play('latch', { gain: 0.7, rate: 1.2, at: e.pos });
  } else if (e.cue === 'lock') {
    sound.play('sniperLock', { gain: 0.7, rate: 1.2, at: e.pos });
  } else if (e.cue === 'line' && e.to) {
    if (!h.line.parent) mech.root.parent?.add(h.line);
    const p = muzzle(mech);
    const beat = ++h.beat;
    const wide = e.size ? 0.28 : 0.14;
    h.line.position.set(p.x, p.y, p.z);
    h.line.lookAt(e.to.x, e.to.y, e.to.z);
    h.line.scale.set(wide, wide, at.distanceTo(e.to as THREE.Vector3));
    h.mat.color.set(e.size ? '#ffffff' : HOT);
    h.line.visible = true;
    clock.after(LINGER, () => h.beat === beat && (h.line.visible = false));
  } else if (e.cue === 'shot' && e.to) {
    mech.recoilL = 1;
    const p = muzzle(mech);
    sound.play('zap', { gain: 0.95, rate: 0.85, at: p });
    fx.light(p, 4);
    // 撃った光が、線の上に一瞬だけ太く残る
    const beat = ++h.beat;
    if (!h.line.parent) mech.root.parent?.add(h.line);
    h.line.position.set(p.x, p.y, p.z);
    h.line.lookAt(e.to.x, e.to.y, e.to.z);
    h.line.scale.set(0.7, 0.7, at.distanceTo(e.to as THREE.Vector3));
    h.mat.color.set(HOT);
    h.line.visible = true;
    clock.after(0.09, () => h.beat === beat && (h.line.visible = false));
    for (let i = 0; i < 8; i++) fx.sparks.emit({ ...p, vx: rnd(9), vy: rnd(9), vz: rnd(9), size: 1.1, grow: 0.2, life: 0.12, color: i % 2 ? HEAT : HOT });
    // 当たった所が焼ける
    for (let i = 0; i < 10; i++) fx.sparks.emit({ ...e.to, vx: rnd(10), vy: 4 + Math.random() * 12, vz: rnd(10), size: 0.7, grow: 0.2, life: 0.35, color: i % 2 ? HEAT : HOT, gravity: 34 });
  } else if (e.cue === 'fade' && e.to) {
    const time = e.size!;
    const to = e.to;
    Object.assign(h, { want: 1, pace: 1 / time });
    h.fencer.clear();
    h.line.visible = false;
    sound.play('liftOn', { gain: 0.8, rate: 1.5, at: e.pos });
    fx.ring(e.pos, 7, 8, 1.6, HEAT);
    // 熱が床を走り、出る所に集まる
    const n = 26;
    for (let i = 0; i < n; i++) clock.after((i / n) * time, () => {
      const k = i / (n - 1);
      const x = e.pos.x + (to.x - e.pos.x) * k;
      const z = e.pos.z + (to.z - e.pos.z) * k;
      for (let j = 0; j < 3; j++) fx.sparks.emit({ x: x + rnd(0.5), y: 0.25, z: z + rnd(0.5), size: 1.3, grow: 0.2, life: 0.35, color: j ? HEAT : HOT });
    });
  } else if (e.cue === 'show') {
    const time = e.size!;
    Object.assign(h, { want: 0, pace: 1 / time });
    sound.play('latch', { gain: 1, rate: 1.6, at: e.pos });
    sound.play('charge', { gain: 0.5, rate: 2.2, at: e.pos });
    fx.ring(e.pos, 9, 8, 1.8, HEAT);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      fx.sparks.emit({ x: e.pos.x + Math.sin(a) * 3.4, y: 0.3, z: e.pos.z + Math.cos(a) * 3.4, vx: -Math.sin(a) * 5, vy: 7 + Math.random() * 6, vz: -Math.cos(a) * 5, size: 0.9, grow: 0.2, life: time, color: i % 3 ? HEAT : HOT });
    }
  } else if (e.cue === 'ease') {
    h.fencer.clear();
    h.want = 0;
    h.line.visible = false;
  }
}

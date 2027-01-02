import type { GameEvent } from '../../core/events';
import { PlateView, paverOf, shard } from '../../view/foes/layer';
import { asActor } from '../../view/layers';
import { rnd, type Scene } from '../scene';
import type { Cue } from './index';

const PALE = '#fff6d8';
const DUST = '#8b9886';
const views = new WeakMap<Scene, PlateView>();
/** 板の形は、初めて板が出たときに1つだけ置く。土地を移っても使い回す */
function platesOf(s: Scene) {
  let v = views.get(s);
  if (!v) {
    v = new PlateView(() => s.game.world, (id) => (id < 0 ? s.player.pos : (s.game.enemies[id]?.pos ?? null)), s.rig.camera);
    views.set(s, v);
  }
  if (!v.parent) s.stage.scene.add(v);
}

/** 床の板に起きたこと。敷き手の板も、自機の「床起こし」の板も同じ */
export function plateCue(s: Scene, e: Extract<GameEvent, { type: 'plate' }>) {
  const { fx, sound, rig, debris } = s;
  const { plate: p } = e;
  platesOf(s);
  /** 立つ所の、横に t（-1〜1）ずらした位置 */
  const at = (t: number, y = 0.3, out = 0) => ({ x: p.x + p.uz * p.half * t + p.ux * out, y, z: p.z - p.ux * p.half * t + p.uz * out });
  const near = s.near(p);
  if (e.how === 'mark') {
    sound.play('latch', { gain: 0.6, rate: 0.55, at: at(0) });
    if (p.by < 0) {
      s.mech.recoilL = rig.recoilL = 1;
      const from = s.player.pos;
      sound.play('thud', { gain: 0.8, rate: 0.8, at: from });
      fx.ring(from, 6, 6, 1.4);
    }
  } else if (e.how === 'rise') {
    sound.slam(at(0));
    sound.play('clash', { gain: 0.35, rate: 0.55, at: at(0) });
    rig.shake((p.role === 'flip' ? 0.5 : 0.28) * near);
    // 板の下にあった埃が、縁に沿って吹き出す
    for (let i = 0; i < 7; i++) fx.puffs(at(rnd(1), 0.6, Math.random() * p.h), 1, 2, 1.7, DUST, 0.7);
    if (p.by < 0) {
      // 自機が起こした分は、床が割れて土煙が噴き上がるところをはっきり見せる
      sound.play('tear', { gain: 0.7, rate: 0.7, at: at(0) });
      for (let i = 0; i < 16; i++) fx.smoke.emit({ ...at((i / 15) * 2 - 1, 0.5, p.h * (0.2 + 0.8 * Math.random())), vx: rnd(5), vy: 9 + Math.random() * 9, vz: rnd(5), size: 1.6, grow: 4.5, life: 0.9, color: i % 3 ? '#c3c9b4' : DUST, alpha: 0.75 });
      for (const t of [-0.8, 0, 0.8]) debris.chips(at(t, 0.8, p.h), { x: -p.ux * 0.5, y: 0, z: -p.uz * 0.5 }, '#6a7a6c', 3, 1);
      const mid = at(0, 0, p.h / 2);
      for (const v of s.enemies) if (v.enemy.mode !== 'dead' && Math.hypot(v.enemy.pos.x - mid.x, v.enemy.pos.z - mid.z) < p.h) v.mech.crouchVel -= 9;
      rig.shake(0.4 * near);
    }
    for (let i = 0; i < 12; i++) fx.sparks.emit({ ...at(rnd(1), 0.4), vx: p.ux * 6 + rnd(6), vy: 6 + Math.random() * 10, vz: p.uz * 6 + rnd(6), size: 0.45, grow: 0.3, life: 0.35, color: i % 3 ? '#ffb347' : PALE, gravity: 34 });
  } else if (e.how === 'pin') {
    sound.play('hammer', { gain: 0.5, rate: 0.55, at: at(0, 3) });
    for (const t of [-0.75, 0, 0.75]) for (let i = 0; i < 4; i++) fx.sparks.emit({ ...at(t, 1 + Math.random() * 4, -0.8), vx: -p.ux * 9 + rnd(7), vy: rnd(7) + 2, vz: -p.uz * 9 + rnd(7), size: 0.5, grow: 0.2, life: 0.25, color: i % 2 ? '#ffb347' : PALE, gravity: 30 });
  } else if (e.how === 'hit') {
    const q = e.pos ?? at(0, 3);
    if (Math.random() < 0.4) sound.hit(q);
    if (Math.random() < 0.3) debris.chips(q, { x: 0, y: 0, z: 0 }, '#6a7a6c', 1, 0.5);
  } else if (e.how === 'fall') {
    sound.play('thud', { gain: 0.55, rate: 0.7, at: at(0) });
    s.clock.after(0.34, () => {
      for (let i = 0; i < 6; i++) fx.puffs(at(rnd(1), 0.5, Math.random() * p.h), 1, 3, 1.4, DUST, 0.6);
    });
  } else {
    sound.breakOff(at(0, 3));
    rig.shake(0.35 * near);
    for (const t of [-0.66, 0, 0.66]) for (const y of [0.25, 0.75]) {
      const m = asActor(shard(p.half * 0.6, p.h * 0.42));
      m.position.set(at(t).x, p.h * y, at(t).z);
      m.rotation.y = Math.atan2(p.ux, p.uz);
      const way = e.pos ? { x: Math.sign(p.x - s.player.pos.x) * Math.abs(p.ux), z: Math.sign(p.z - s.player.pos.z) * Math.abs(p.uz) } : { x: p.ux, z: p.uz };
      debris.throw(m, { x: way.x * 9 + rnd(5), y: 4 + y * 8, z: way.z * 9 + rnd(5) }, 5, 0, 5);
    }
    for (let i = 0; i < 6; i++) fx.puffs(at(rnd(1), Math.random() * p.h), 1, 3, 2, DUST, 0.9);
  }
}

/** 敷き手。桁を上げる、床を突く、すくい上げる、びょうを打つ */
export function cue(s: Scene, e: Cue) {
  const { fx, sound, rig, clock } = s;
  const { mech, enemy } = s.enemies[e.enemy];
  const paver = paverOf(mech);
  const near = s.near(e.pos);
  const pose = (arm: number, left: number) => Object.assign(paver, { arm, left });
  if (e.cue === 'plant') {
    pose(1, e.size! + 0.1);
    sound.play('charge', { gain: 0.5, rate: 1.1, at: e.pos });
  } else if (e.cue === 'pound') {
    pose(-1, 0.45);
    sound.slam(e.pos);
    sound.play('thud', { gain: 0.8, rate: 0.65, at: e.pos });
    fx.ring(e.pos, 14, 14, 2.2, DUST);
    rig.shake(0.4 * near);
  } else if (e.cue === 'scoop') {
    // 爪を床へ差し込んでから、板が起きる瞬間にすくい上げる
    pose(-1, e.size!);
    clock.after(e.size! * 0.96, () => enemy.mode !== 'dead' && pose(2, 0.5));
  } else if (e.cue === 'aim') {
    paver.aim = e.size! + 1.6;
    sound.play('latch', { gain: 0.7, rate: 1.2, at: e.pos });
  } else if (e.cue === 'rivet') {
    paver.kick = 1;
    sound.play('smg', { gain: 0.8, rate: 0.55, at: e.pos });
    fx.light(e.pos, 1.6);
    for (let i = 0; i < 4; i++) fx.sparks.emit({ ...e.pos, vx: Math.sin(enemy.yaw) * 24 + rnd(6), vy: rnd(5), vz: Math.cos(enemy.yaw) * 24 + rnd(6), size: 1.1, grow: 0.2, life: 0.09, color: i ? '#f2a63c' : '#fff3cf' });
  } else if (e.cue === 'ease') pose(0, 0);
}

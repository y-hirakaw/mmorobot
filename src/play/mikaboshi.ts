import cfg from '../data/mikaboshi.json';
import { PART_IDS, alive, enemyDef, isBig, partPos, type PartId } from '../core/enemy';
import type { GameEvent } from '../core/events';
import { girth, movable, toneOf, weightOf } from '../core/mikaboshi';
import type { Vec3 } from '../core/math';
import { floorAt } from '../core/world';
import { GRAVITY } from '../view/stars';
import { rnd, type Scene } from './scene';

type Cue = Extract<GameEvent, { type: 'mikaboshi' }>;
type Cast = Extract<GameEvent, { type: 'cast' }>;
/** 塊になった所。次に来る「星になった」の知らせで、そこから星を出す */
const hubs = new Map<string, Vec3>();
/** 同じ瞬間の音を1つにまとめる */
const heard: Record<string, number> = {};
const once = (id: string, gap: number, run: () => void) => {
  const now = performance.now();
  if (now - (heard[id] ?? 0) < gap) return;
  heard[id] = now;
  run();
};
export const starReset = (s: Scene) => {
  hubs.clear();
  s.stars?.clear();
};

/** スキルごとの体の動き */
export function starCast(s: Scene, e: Cast) {
  if (e.art === 'compress') s.rig.punch(3);
  else if (e.art === 'starShot') {
    s.mech.recoilR = 1;
    s.rig.punch(1.2);
  } else if (e.art === 'starFall') s.mech.crouchVel += 7;
}

/** 引き寄せられない敵を圧縮している間、数字を、部位から画面の右へ離した所に出す */
export function pressAside(s: Scene, e: Extract<GameEvent, { type: 'damage' }>) {
  const foe = s.enemies[e.enemy].enemy;
  if (movable(foe) || !s.game.mikaboshi?.marks.some((q) => q.enemy === e.enemy && q.left >= cfg.compress.after)) return e;
  const d = ASIDE * Math.hypot(e.pos.x - s.rig.camera.position.x, e.pos.z - s.rig.camera.position.z);
  const { yaw } = s.player;
  return { ...e, pos: { x: e.pos.x - Math.cos(yaw) * d, y: e.pos.y - d * 0.3, z: e.pos.z + Math.sin(yaw) * d } };
}
/** 剥がれた欠片が、1つに集まるまでの秒数 */
const GATHER = 0.5;
/** 部位から離す割合（カメラからの距離に対して） */
const ASIDE = 0.24;
/** 圧し縮められて、部位がもげた */
export function pressBreak(s: Scene, id: number, part: PartId) {
  const v = s.enemies[id];
  const at = v.crush(part, girth(weightOf(v.enemy, part)));
  hubs.set(`${id}:${part}`, at);
  inward(s, at, enemyDef(v.enemy).look.colors.main, 5, 2.6 * enemyDef(v.enemy).scale);
}
/** 圧し縮められて倒れた。燃えず、1つの塊へ詰まる */
export function pressDown(s: Scene, id: number, pos: Vec3) {
  const v = s.enemies[id];
  const { scale, look } = enemyDef(v.enemy);
  const at = v.collapse(girth(weightOf(v.enemy, 'core')));
  hubs.set(`${id}:core`, at);
  inward(s, at, look.colors.main, 9, 4.5 * scale);
  once('implode', 60, () => s.sound.play('starForm', { gain: isBig(v.enemy) ? 1.1 : 0.8, rate: isBig(v.enemy) ? 0.86 : 1.05, at: pos }));
  s.rig.shake((isBig(v.enemy) ? 0.5 : 0.25) * s.near(pos));
}
/** 圧縮の途中で傷みが進んだ。外れた外装を飛ばさず、体の中へ引き込む。圧縮の途中でなければ false */
export function pressShed(s: Scene, id: number, part: PartId, stage: number): boolean {
  // 締めている間だけ、残り秒数が満ちている
  if (!s.game.mikaboshi?.marks.some((q) => q.enemy === id && q.left >= cfg.compress.after)) return false;
  const v = s.enemies[id];
  const { scale, look } = enemyDef(v.enemy);
  v.shed(part, stage, { x: 0, y: 0, z: 0 }, (at) => s.stars!.suck(at, { x: v.enemy.pos.x, y: v.enemy.pos.y + 4.2 * scale, z: v.enemy.pos.z }, 0.9 * Math.sqrt(scale), look.colors.main));
  return true;
}
/** 装甲の欠片と火花が、中心へ吸い込まれる */
function inward(s: Scene, at: Vec3, color: string, n: number, wide: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const from = { x: at.x + Math.sin(a) * wide, y: at.y + rnd(wide * 0.7), z: at.z + Math.cos(a) * wide };
    s.stars!.suck(from, at, 0.4 + Math.random() * 0.5, i % 3 ? color : '#4a4f55');
  }
  for (let i = 0; i < n * 3; i++) {
    const a = Math.random() * Math.PI * 2;
    const [x, y, z] = [Math.sin(a) * wide, rnd(wide * 0.8), Math.cos(a) * wide];
    s.fx.sparks.emit({ x: at.x + x, y: at.y + y, z: at.z + z, vx: -x * 4, vy: -y * 4, vz: -z * 4, size: 0.34, grow: 0.3, life: 0.24, color: i % 4 === 0 ? GRAVITY.pale : i % 2 ? '#ffb45a' : '#fff0c8' });
  }
}

/** ミカボシの演出 */
export function starCue(s: Scene, e: Cue) {
  const { stars, sound, rig, fx, game, clock } = s;
  if (!stars) return;
  const ground = { ...e.pos, y: floorAt(game.world, { ...e.pos, y: 0 }) + 0.3 };
  const inside = () => s.enemies.filter((v) => v.enemy.mode !== 'dead' && v.enemy.arrive <= 0 && Math.hypot(v.enemy.pos.x - e.pos.x, v.enemy.pos.z - e.pos.z) < e.radius! + enemyDef(v.enemy).radius * enemyDef(v.enemy).scale);
  if (e.cue === 'press') {
    stars.press(e.pos, e.radius!);
    // 群れの数字が体を隠すと、潰れるのが見えない。狙った敵の合計1つが、軋むたびに上がっていくのを見せる
    if (game.lock.enemy !== null) s.nums.grand(game.lock.enemy);
    sound.play('starPress', { gain: 1, at: e.pos });
  } else if (e.cue === 'crack' || e.cue === 'clench') {
    const last = e.cue === 'clench';
    const k = last ? 1 : (e.n! + 1) / (cfg.compress.cracks.length + 1);
    stars.squeeze(e.pos, k, last);
    for (const v of inside()) {
      const held = movable(v.enemy);
      const spot = v.enemy.id === game.lock.enemy && alive(v.enemy, game.lock.part) ? game.lock.part : 'core';
      // 6回の軋みで少しずつ潰し、最後に一気に詰める。主と動かない敵は、狙った部位だけ
      if (held) v.pressure?.press(last ? 1 : 0.1 + 0.56 * k ** 1.4);
      else v.grip(spot, last ? 1 : 0.12 + 0.6 * k ** 1.3);
      const { scale, look } = enemyDef(v.enemy);
      const list = PART_IDS.filter((p) => alive(v.enemy, p));
      // 1回ごとに表面を探して傷を付けると、群れで重い。傷は最後の1回だけにし、欠片も飛ばさない
      for (const p of PART_IDS) v.spare(p);
      if (last) v.scar(2);
      const mid = { x: v.enemy.pos.x, y: v.enemy.pos.y + 4.2 * scale, z: v.enemy.pos.z };
      // 折れた装甲の端が、体の真ん中へ引き込まれる
      const eye = rig.camera.position;
      const [cx, cz] = [eye.x - mid.x, eye.z - mid.z];
      const cl = Math.hypot(cx, cz) || 1;
      for (let i = 0; i < (held ? (last ? 6 : 2) : 1); i++) {
        const at = partPos(v.enemy, held ? list[Math.floor(Math.random() * list.length)] : spot);
        // 体の手前から中心へ吸わせる。奥から出すと、体に隠れて見えない
        at.x += (cx / cl) * 2.4 * scale;
        at.z += (cz / cl) * 2.4 * scale;
        stars.suck({ x: at.x + rnd(2 * scale), y: at.y + rnd(1.5), z: at.z + rnd(2 * scale) }, mid, (last ? 1 + Math.random() * 0.7 : 0.7 + Math.random() * 0.5) * Math.sqrt(scale), i % 3 === 2 ? '#50555a' : i % 3 ? toneOf(v.enemy) : look.colors.main);
        for (let q = 0; q < 5; q++) {
          const f = { x: at.x + rnd(2.4 * scale), y: at.y + rnd(2), z: at.z + rnd(2.4 * scale) };
          fx.sparks.emit({ ...f, vx: (mid.x - f.x) * 5, vy: (mid.y - f.y) * 5, vz: (mid.z - f.z) * 5, size: 0.3, grow: 0.3, life: 0.2, color: q % 3 ? '#ffb45a' : '#fff6d8' });
        }
      }
      if (last && v.pressure) clock.after(0.3, () => v.pressure?.free());
    }
    // 砂ぼこりが、外から中心へ地を這って集まる
    for (let i = 0; i < (last ? 0 : 8); i++) {
      const a = Math.random() * Math.PI * 2;
      const r = e.radius! * (1 - 0.6 * k) * (0.8 + Math.random() * 0.4);
      fx.smoke.emit({ x: ground.x + Math.sin(a) * r, y: ground.y + Math.random(), z: ground.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 1.9, vy: 1, vz: -Math.cos(a) * r * 1.9, size: 1.3, grow: 1.5, life: 0.42, color: '#a8967a', alpha: 0.4, drag: 1.4 });
    }
    if (last) {
      sound.play('starClench', { gain: 1.25, at: e.pos });
      sound.play('starCrack', { gain: 0.9, rate: 0.7, at: e.pos });
      rig.shake(0.85 * s.near(e.pos));
      rig.punch(12);
      clock.stop(0.17);
    } else {
      // 軋みごとに、低く、大きく、長く止まる
      sound.play('starCrack', { gain: 0.6 + 0.5 * k, rate: 1.2 - 0.36 * k, at: e.pos });
      if (inside().length) clock.stop(0.016 + 0.034 * k);
      rig.shake((0.18 + 0.32 * k) * s.near(e.pos));
      rig.punch(1 + 3 * k);
    }
  } else if (e.cue === 'star') {
    const key = `${e.enemy}:${e.part}`;
    const foe = s.enemies[e.enemy!];
    const tone = toneOf(foe.enemy);
    if (e.scrap) {
      // 装甲の板が何枚も剥がれ、敵と自機の間の、右の空いた所で1つに固まってから飛んでくる
      const me = s.player.pos;
      const { scale } = enemyDef(foe.enemy);
      const { yaw } = s.player;
      const hub = { x: e.pos.x + (me.x - e.pos.x) * 0.4 - Math.cos(yaw) * 7.5, y: s.player.pos.y + 6, z: e.pos.z + (me.z - e.pos.z) * 0.4 + Math.sin(yaw) * 7.5 };
      for (let i = 0; i < 14; i++) stars.suck({ x: e.pos.x + rnd(2.2 * scale), y: e.pos.y + rnd(2.2 * scale), z: e.pos.z + rnd(2.2 * scale) }, hub, 0.9 + Math.random() * 0.7, i % 4 ? tone : '#50555a', GATHER);
      foe.scar(2);
      stars.born(e.star!, e.weight!, tone, hub, GATHER * 0.8, 0.45);
      return void clock.after(GATHER * 0.8, () => sound.play('starForm', { gain: 0.7, rate: 1.25, at: hub }));
    }
    stars.born(e.star!, e.weight!, tone, hubs.get(key) ?? e.pos, hubs.has(key) ? undefined : 0);
    hubs.delete(key);
    if (e.part !== 'core') once('form', 90, () => sound.play('starForm', { gain: 0.7, rate: 1.2, at: e.pos }));
  } else if (e.cue === 'merge') {
    stars.merge(e.from!, e.star!);
    clock.after(0.5, () => once('merge', 90, () => sound.play('starMerge', { gain: 0.6 })));
  } else if (e.cue === 'throw') {
    stars.leave(e.star!, 'fly', e.pos);
    sound.play('starThrow', { gain: 0.85, rate: 1.12 - 0.05 * Math.min(6, e.weight!) });
  } else if (e.cue === 'strike') {
    const k = Math.min(1, e.weight! / 4);
    stars.smash(e.star!, e.pos, e.dir!, 14 + Math.round(8 * k));
    fx.hit(e.pos, e.dir!, true);
    fx.burst(e.pos, e.dir!, 0.3 + 0.3 * k);
    fx.ring(ground, 12 + Math.round(10 * k), 13, 2.2);
    fx.puffs(e.pos, 7, 11, 1.8 + k, '#6d645a', 0.8);
    for (let i = 0; i < 12; i++) fx.sparks.emit({ ...e.pos, vx: e.dir!.x * 14 + rnd(20), vy: rnd(16) + 4, vz: e.dir!.z * 14 + rnd(20), size: 0.5, grow: 0.2, life: 0.28, color: i % 2 ? GRAVITY.core : GRAVITY.pale, gravity: 20 });
    if (e.enemy !== undefined) {
      const v = s.enemies[e.enemy];
      v.hit(e.part!, true);
      v.wound(e.part!, e.pos, e.dir!, 260 + 200 * k);
      v.pressure?.press(0.45 + 0.4 * k);
      clock.after(0.1, () => v.pressure?.free());
      clock.stop(0.045 + 0.05 * k);
    }
    sound.play('starHit', { gain: 0.85 + 0.35 * k, rate: 1.12 - 0.3 * k, at: e.pos });
    rig.shake((0.3 + 0.45 * k) * s.near(e.pos));
    rig.punch(2 + 4 * k);
  } else if (e.cue === 'rise') {
    (game.mikaboshi?.falling ?? []).forEach((f, i) => stars.leave(f.star.id, 'rise', undefined, i));
    sound.play('starRise', { gain: 0.9 });
    rig.punch(-5);
    fx.ring(s.player.pos, 20, 12, 2.4);
  } else if (e.cue === 'crash') {
    const k = Math.min(1, e.weight! / 4);
    const left = game.mikaboshi?.falling.filter((f) => f.left > 0).length ?? 0;
    const up = { ...ground, y: ground.y + 1 };
    stars.smash(e.star!, up, null, 8 + Math.round(6 * k));
    stars.crater(ground, e.radius! * (left ? 1.25 : 4));
    if (!left) stars.shock(ground, e.radius! * 3.2);
    fx.ring(ground, 18 + Math.round(10 * k), e.radius! * 2.4, 2.8 + k, '#a3957a');
    for (let i = 0; i < 16 + 14 * k; i++) {
      // 割れた地面が、柱のように噴き上がる
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * e.radius! * 0.55;
      fx.smoke.emit({ x: ground.x + Math.sin(a) * r, y: ground.y, z: ground.z + Math.cos(a) * r, vx: Math.sin(a) * 5, vy: 14 + Math.random() * 22 * (0.7 + k), vz: Math.cos(a) * 5, size: 0.5 + Math.random() * 0.8, grow: 1, life: 0.5 + Math.random() * 0.4, color: ['#7f7159', '#5c5346', '#b3a381'][i % 3], alpha: 1, gravity: 52 });
    }
    if (!left) for (let i = 0; i < 44; i++) {
      // 最後の1つは、土の壁が敵の背より高く、輪になって立ち上がる
      const a = (i / 44) * Math.PI * 2;
      const r = e.radius! * (0.75 + Math.random() * 0.5);
      fx.smoke.emit({ x: ground.x + Math.sin(a) * r, y: ground.y, z: ground.z + Math.cos(a) * r, vx: Math.sin(a) * 9, vy: 26 + Math.random() * 16, vz: Math.cos(a) * 9, size: 1.3 + Math.random() * 1.5, grow: 1.7, life: 0.9 + Math.random() * 0.4, color: ['#8d7c60', '#6b5f4c', '#b8a684'][i % 3], alpha: 0.9, gravity: 40 });
    }
    for (let i = 0; i < 14; i++) fx.sparks.emit({ ...up, vx: rnd(26), vy: 6 + Math.random() * 16, vz: rnd(26), size: 0.5, grow: 0.2, life: 0.3, color: i % 3 ? GRAVITY.core : '#ffd9a0', gravity: 36 });
    sound.play('starCrash', { gain: 0.7 + 0.4 * k, rate: 1.14 - 0.24 * k, at: ground });
    rig.shake((0.35 + 0.4 * k + (left ? 0 : 0.2)) * s.near(ground));
    if (!left) {
      clock.stop(0.09);
      rig.punch(9);
    }
  } else if (e.cue === 'spin') {
    sound.play('starSpin', { gain: 0.8 });
    // 圧縮と同じく、狙った敵の合計とクリティカル1つに絞る。回している間に投げた星弾の数字は、そのまま出す
    if (game.lock.enemy !== null) s.nums.grand(game.lock.enemy, false);
    rig.punch(2);
  } else if (e.cue === 'grind') {
    for (let i = 0; i < 9; i++) fx.sparks.emit({ x: e.pos.x + rnd(1), y: e.pos.y + rnd(1.4), z: e.pos.z + rnd(1), vx: e.dir!.x * (16 + Math.random() * 22) + rnd(6), vy: rnd(9) + 3, vz: e.dir!.z * (16 + Math.random() * 22) + rnd(6), size: 0.36, grow: 0.2, life: 0.26, color: i % 4 ? '#ffb45a' : '#fff6d8', gravity: 22 });
    s.enemies[e.enemy!].hit(e.part!, false);
    s.enemies[e.enemy!].spare(e.part!);
    once('grind', 110, () => sound.play('starGrind', { gain: 0.55, rate: 0.94 + Math.random() * 0.14, at: e.pos }));
  } else if (e.cue === 'block') {
    for (let i = 0; i < 8; i++) fx.sparks.emit({ ...e.pos, vx: rnd(15), vy: rnd(12) + 3, vz: rnd(15), size: 0.34, grow: 0.2, life: 0.22, color: i % 3 ? '#ffce8a' : GRAVITY.pale, gravity: 24 });
    once('block', 70, () => sound.play('parry', { gain: 0.35, rate: 1.3, at: e.pos }));
  }
}

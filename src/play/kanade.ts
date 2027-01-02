import type { GameEvent } from '../core/events';
import { stepOf } from '../core/kanade';
import { isBig } from '../core/enemy';
import { equipped } from '../core/inventory';
import type { Stroke } from '../view/blade';
import { CHOIR } from '../view/ensemble';
import { rnd, type Scene } from './scene';

type Cue = Extract<GameEvent, { type: 'kanade' }>;
type Cast = Extract<GameEvent, { type: 'cast' }>;
/** 連ね縮地は、つなぐたびに振り方が変わる。抜き打ち、斬り返し、深い薙ぎ */
const LINKS: Stroke['move'][] = ['rise', 'kesa', 'sweep'];
/** 知らせの来ない振りは、溜めの長さからこの秒数だけ遅れて始まる（view/blade.ts）。当たる瞬間に合わせて引く */
const LATE = 0.1;
let heard = 0;

/** スキルごとの体の動き。大剣を持っている時は、ほかのスキルと同じく大剣で振る */
export function kanadeCast(s: Scene, e: Cast) {
  const { game, fencer, rig, player } = s;
  const { melee, great } = { melee: game.stats.armR.melee, great: !!game.stats.armR.melee?.great };
  const draw = (move: Stroke['move'], big: Stroke['move'], wind?: number, color: Stroke['color'] = 'steel') => fencer.ready(great
    ? { move: big, side: 'R', color: 'burner', span: [2.2, 11.2], jets: true, wind }
    : { move, side: 'R', color, span: melee ? [0.8, 7.4] : [1.4, 7.9], art: !melee, wind });
  if (e.art === 'chainRush') {
    const n = (game.kanade?.chain.n ?? 1) - 1;
    draw(LINKS[n % 3], (['mow', 'reap', 'quake'] as const)[n % 3], undefined, 'art');
    start = { ...player.pos };
    // 弧は引かず、走り抜けた1本の線だけを見せる（kanadeSlash）
    fencer.narrow(0);
    rig.kickFov(14 + n * 3);
  } else if (e.art === 'rondo') {
    draw('sweep', 'mow', 0.14 - LATE);
    // 輪は別に描く。刃の跡も出すと、2本目の輪に見える
    fencer.narrow(0);
  } else if (e.art === 'salvo') {
    // 腰を落として、両腕の反動に備える
    s.mech.crouchVel += 9;
    fired = false;
    if (melee) draw('sweep', 'mow', 0.1);
    else if (game.stats.armL.melee) fencer.ready({ move: 'sweep', side: 'L', color: 'choir', span: [2.6, 5.4], wind: 0.1 });
    fencer.narrow(0);
  } else if (e.art === 'finale') {
    // まっすぐ突く。残像も同じ姿で四方から突き抜けるので、弧は引かない
    draw('bash', 'bash', 0.42 - LATE);
    fencer.narrow(0);
  }
}

/** 連ね縮地で斬った。踏み切った所から敵の向こうまで、1本の線を引く */
export function kanadeSlash(s: Scene, pos: Cue['pos'], dir: Cue['pos']) {
  if (!start || !s.ensemble) return;
  s.ensemble.line({ x: start.x, y: start.y + 4.4, z: start.z }, { x: pos.x + dir.x * 15, y: s.player.pos.y + 4.4, z: pos.z + dir.z * 15 }, 1.15, 0.4, '#a9d8ff', s.rig.camera.position);
  start = null;
}
/** 連ね縮地で踏み切った所 */
let start: Cue['pos'] | null = null;

/** 調子と残像の演出 */
export function kanadeCue(s: Scene, e: Cue) {
  const { ensemble, sound, rig, fx, game, player, clock } = s;
  if (!ensemble) return;
  if (e.cue === 'step') {
    // 上がった時だけ知らせる。下がった時は、表示と残像の数で分かる
    const up = e.n > was;
    was = e.n;
    if (!up) return;
    sound.play('kanadeStep', { gain: 0.34 + 0.1 * e.n, rate: 0.94 + 0.05 * e.n, steady: true });
    for (let i = 0; i < 14; i++) fx.sparks.emit({ x: player.pos.x + rnd(2.4), y: player.pos.y + Math.random() * 2, z: player.pos.z + rnd(2.4), vx: player.vel.x * 0.6, vy: 10 + Math.random() * 9, vz: player.vel.z * 0.6, size: 0.4, grow: 0.1, life: 0.3 + Math.random() * 0.25, color: i % 3 ? CHOIR.rim : CHOIR.edge });
  } else if (e.cue === 'echo') {
    const a = player.yaw + (e.n === 1 ? 0.7 : -0.7);
    // 残像の分で、敵の傷を計算し直さない。1回ごとに表面を何度も探すので重い
    s.enemies[e.enemy!].spare(e.part ?? 'core');
    ensemble.slit(e.pos, { x: Math.sin(a), y: 0, z: Math.cos(a) }, 7, e.n === 1 ? 0.55 : -0.55, 0.13);
    // 群れに当たった分は、1つの音にまとめる
    if (performance.now() - heard < 70) return;
    heard = performance.now();
    sound.play('kanadeTrace', { gain: 0.42, rate: e.n === 1 ? 1 : 1.1, at: e.pos });
  } else if (e.cue === 'again') {
    sound.play('latch', { gain: 0.55, rate: 1.1 + e.n * 0.12 });
  } else if (e.cue === 'ring') {
    ensemble.ring(e.pos, e.radius!, e.n, player.yaw);
    if (e.n) sound.play('kanadeWheel', { gain: 0.34, rate: 1.1 + 0.08 * e.n, at: e.pos });
    else rig.shake(0.3);
  } else if (e.cue === 'volley') {
    if (!e.n) return;
    const arm = e.n === 1 ? 'armR' as const : 'armL' as const;
    const w = game.stats[arm];
    if (!fired) ensemble.bundle(game, rig.camera.position, !!game.stats.armR.melee);
    fired = true;
    rig.shake(0.12);
    rig.punch(1.6);
    if (w.melee) return sound.play('swing', { gain: 0.6, rate: 1.25 });
    sound.gun(equipped(game.inv, arm)!.item);
    if (rig.mode === 'chase') fx.muzzle(s.muzzle[arm], player.yaw, arm === 'armL');
    s.mech[arm === 'armR' ? 'recoilR' : 'recoilL'] = 1;
  } else if (e.cue === 'gather') {
    ensemble.gather(e.pos, player.yaw);
    if (e.enemy !== undefined) sums = { enemy: e.enemy, pos: e.pos };
    sound.play('kanadeGather', { gain: 1 });
    rig.punch(-4);
  } else {
    if (!e.n && sums) s.nums.grand(sums.enemy);
    ensemble.pierce(e.n, 5);
    sound.play('kanadeCut', { gain: 0.75 + 0.1 * e.n, rate: 1.12 - 0.06 * e.n, at: e.pos });
    rig.shake(0.35);
    if (e.n < 3) return;
    const foe = game.enemies.find((k) => k.id === game.lock.enemy);
    clock.stop(foe && isBig(foe) ? 0.12 : 0.08);
    rig.punch(9);
    fx.light(e.pos, 6);
  }
}
/** 総奏で狙った敵 */
let sums: { enemy: number; pos: Cue['pos'] } | null = null;
let was = 0;
/** この斉射で、束の線をもう引いたか */
let fired = false;
/** 場所を移ったとき */
export const kanadeReset = (s: Scene) => {
  was = s.game.kanade ? stepOf(s.game.kanade) : 0;
  s.ensemble?.clear();
};

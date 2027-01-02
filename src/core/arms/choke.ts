import { clamp, lerp } from '../math';
import type { Game } from '../game';
import type { Weapon } from '../inventory';

/** すぼめ散弾。止まっている間に銃口が閉じ、散りが1点へ集まる。動くと開く */
export interface Choke {
  /** 絞り切るまでと、開ききるまでの秒数 */
  time: number;
  open: number;
  /** これより遅ければ（m/秒）、止まっているとみなす */
  slow: number;
  /** 絞り切ったときの散りと、弾の届く秒数 */
  tight: number;
  life: number;
}

/** 銃口の閉じ具合（0〜1）を進める */
export function stepChoke(g: Game, dt: number) {
  const c = g.stats.armR.choke;
  if (!c) return void (g.tight = 0);
  const still = Math.hypot(g.player.vel.x, g.player.vel.z) < c.slow && g.player.dashTime <= 0;
  g.tight = clamp(g.tight + (still ? dt / c.time : -dt / c.open), 0, 1);
}

/** いまの閉じ具合での、散りと弾の寿命 */
export function choked(w: Weapon, tight: number): { spread: number; life: number } {
  if (!w.choke) return w;
  return { spread: lerp(w.spread, w.choke.tight, tight), life: lerp(w.life, w.choke.life, tight) };
}

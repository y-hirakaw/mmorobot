import { alert, alive, damagePart, enemyDef, partPos, type Enemy, type PartId } from '../enemy';
import type { GameEvent } from '../events';
import type { Game } from '../game';
import { distXZ, vec } from '../math';

/** 繋ぎ糸。弾の当たった敵と、もう1体を光の糸で結ぶ。片方の受けたダメージが、もう片方にも伝わる */
export interface Thread {
  /** 結んでおく秒数、もう1体を探す距離、伝わる割合 */
  time: number;
  range: number;
  share: number;
}
interface End { enemy: number; part: PartId }
/** いま結んでいる糸。1本だけ。同じ敵の部位どうしを結ぶこともある */
export interface Tie { a: End; b: End; left: number; w: Thread }
const ties = new WeakMap<Game['world'], Tie>();
export const tieOf = (g: Pick<Game, 'world'>) => ties.get(g.world) ?? null;

const fit = (e: Enemy, part: PartId): PartId => (alive(e, part) ? part : 'core');
const live = (e?: Enemy) => !!e && e.mode !== 'dead' && e.arrive <= 0;

/** 結ぶ相手。戦っているか同じ群れの、いちばん近い敵。居なければ、同じ敵の別の部位 */
function partner(g: Game, e: Enemy, part: PartId, w: Thread): End | null {
  const other = g.enemies.filter((k) => k !== e && live(k) && (k.mode === 'fight' || k.group === e.group) && distXZ(k.pos, e.pos) < w.range).sort((a, b) => distXZ(a.pos, e.pos) - distXZ(b.pos, e.pos))[0];
  if (other) return { enemy: other.id, part: fit(other, part) };
  // 1体だけなら、部位と胴を結ぶ。部位を撃つほど、胴にも響く
  if (part !== 'core') return { enemy: e.id, part: 'core' };
  const limb = [g.lock.part, ...(enemyDef(e).aimOrder as PartId[])].find((k) => k !== 'core' && alive(e, k));
  return limb ? { enemy: e.id, part: limb } : null;
}

/** 弾が当たった所から結ぶ。もう結んである敵なら、時間だけ戻す */
export function tie(g: Game, e: Enemy, hit: PartId, w: Thread, events: GameEvent[], left = w.time) {
  if (!live(e)) return;
  const now = tieOf(g);
  const part = fit(e, hit);
  const foe = now && [now.a, now.b].map((k) => k.enemy).find((id) => id !== e.id);
  const keep = now && foe !== undefined && [now.a.enemy, now.b.enemy].includes(e.id) && live(g.enemies[foe!]) && distXZ(g.enemies[foe!].pos, e.pos) < w.range;
  const to = keep ? { enemy: foe!, part: fit(g.enemies[foe!], part) } : partner(g, e, part, w);
  if (!to) return void ties.delete(g.world);
  ties.set(g.world, { a: { enemy: e.id, part }, b: to, left, w });
  alert(g.enemies[to.enemy], events);
  events.push({ type: 'thread', how: keep ? 'again' : 'tie', from: partPos(e, part), to: partPos(g.enemies[to.enemy], to.part) });
}

/** 糸を1コマ進め、このコマで受けた分を伝える。伝わった分は、もう一度は伝わらない */
export function stepThread(g: Game, dt: number, events: GameEvent[]) {
  const t = tieOf(g);
  if (!t) return;
  const same = t.a.enemy === t.b.enemy;
  // ここから足す出来事は読まないので、伝わった分が戻ってこない
  for (const k of events.slice()) {
    if (k.type !== 'damage' || k.attr === 'wreck' || k.amount <= 0) continue;
    const from = same ? [t.a, t.b].find((q) => q.enemy === k.enemy && q.part === k.part) : [t.a, t.b].find((q) => q.enemy === k.enemy);
    if (!from) continue;
    const to = from === t.a ? t.b : t.a;
    const e = g.enemies[to.enemy];
    if (!live(e)) continue;
    // ほかの敵へは、同じ部位に伝わる
    const part = same ? to.part : fit(e, k.part);
    if (!alive(e, part)) continue;
    to.part = part;
    if (!same) from.part = fit(g.enemies[from.enemy], k.part);
    const pos = partPos(e, part);
    const d = distXZ(k.pos, pos) || 1;
    events.push({ type: 'thread', how: 'pass', from: { ...k.pos }, to: pos, amount: k.amount * t.w.share });
    alert(e, events);
    damagePart(e, part, k.amount * t.w.share, vec((pos.x - k.pos.x) / d, 0, (pos.z - k.pos.z) / d), events, { attr: 'wreck', rate: 1, why: [], pos });
  }
  t.left -= dt;
  const [a, b] = [g.enemies[t.a.enemy], g.enemies[t.b.enemy]];
  const cut = () => {
    ties.delete(g.world);
    events.push({ type: 'thread', how: 'cut', from: partPos(a ?? b, 'core'), to: partPos(b ?? a, 'core') });
  };
  if (t.left <= 0 || g.player.down > 0 || (!live(a) && !live(b))) return cut();
  // 片方が先に落ちたら、残りの時間のぶん、次の相手へ結び直す
  const lone = !live(a) ? t.b : !live(b) ? t.a : same && (!alive(a, t.a.part) || !alive(a, t.b.part)) ? (alive(a, t.a.part) ? t.a : t.b) : null;
  if (lone || distXZ(a.pos, b.pos) > t.w.range * 1.3) {
    ties.delete(g.world);
    const end = lone ?? t.a;
    tie(g, g.enemies[end.enemy], end.part, t.w, events, t.left);
  } else {
    t.a.part = fit(a, t.a.part);
    t.b.part = fit(b, t.b.part);
  }
}

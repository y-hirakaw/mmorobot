import cfg from '../data/heat.json';
import ruins from '../data/ruins.json';
import { artDef } from './arts';
import { createEnemy, type Enemy } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { clamp, distXZ, vec, type Vec3 } from './math';
import { mapDef } from './world';

/** 作り替えの終わった土地で、自機がどれだけ熱を出しているか。人ではなく熱に反応する土地なので、気づかれるかはこれだけで決まる */
export interface Heat {
  /** 0 で冷えている、1 で片付けの対象になる */
  level: number;
  /** 熱を出してからの秒数。すぐには冷め始めない */
  still: number;
  /** 冷えたまま過ぎた秒数 */
  calm: number;
  /** 次に組み上がるまで空ける秒数 */
  gap: number;
  noticed: boolean;
  /** 床に集まりかけている所 */
  gather: { enemy: number; pos: Vec3; left: number } | null;
}
export const createHeat = (): Heat => ({ level: 0, still: 9, calm: 0, gap: 0, noticed: false, gather: null });
export const feelsHeat = (g: Pick<Game, 'map'>) => !!mapDef(g.map).heat;

/** 土地に入ったとき。片付ける機械は、要るときにしか組み上がらない */
export function hush(enemies: Enemy[]) {
  for (const e of enemies) Object.assign(e, { mode: 'dead', respawn: Infinity });
}

/** 組み上がる所。相手の前のほうで、板に埋もれない所を探す。組み上がるころに相手が居る所から測るので、走っていても後ろに出ない */
function spot(g: Game): Vec3 | null {
  const { near, far, room } = cfg.gather;
  const p = g.player;
  const ahead = cfg.gather.time + cfg.rising;
  for (let i = 0; i < 24; i++) {
    // 探すほど、正面から離れた向きも許す
    const a = p.yaw + (g.rng() - 0.5) * (0.8 + i * 0.25);
    const r = near + g.rng() * (far - near);
    const at = vec(p.pos.x + p.vel.x * ahead + Math.sin(a) * r, 0, p.pos.z + p.vel.z * ahead + Math.cos(a) * r);
    if (Math.hypot(at.x, at.z) > g.world.radius - room) continue;
    if (g.world.blocks.some((b) => Math.abs(at.x - b.x) < b.hx + room && Math.abs(at.z - b.z) < b.hz + room)) continue;
    if (g.enemies.some((e) => e.mode !== 'dead' && distXZ(e.pos, at) < room * 2)) continue;
    return at;
  }
  return null;
}

/** 熱を足し引きし、上がりきったら機械を組み上げ、冷えたままなら床へ戻す。events はこのコマに起きたこと */
export function stepHeat(g: Game, dt: number, events: GameEvent[]) {
  if (!feelsHeat(g)) return;
  const h = g.heat;
  const p = g.player;
  let add = 0;
  // 刃を振るのは熱くない。撃つ、噴かす、炎と雷のスキルが熱い。
  // 弾の熱は撃つ間隔に合わせ、連射する武器だけが損をしないようにする
  for (const e of events) {
    if (e.type === 'fire') add += cfg.shot * g.stats[e.arm].interval;
    else if (e.type === 'dash') add += cfg.dash;
    else if (e.type === 'cast') add += (cfg.art as Record<string, number>)[artDef(e.art).school] ?? 0;
  }
  if (p.down <= 0) add += ((p.boosting ? cfg.boost : 0) + (p.rising ? cfg.rise : 0)) * dt;
  h.still = add > 0 ? 0 : h.still + dt;
  h.level = clamp(h.level + add - (h.still > cfg.linger ? cfg.cool * dt : 0), 0, 1);
  h.gap = Math.max(0, h.gap - dt);
  // 戦っている間は帰らない。部位をもいでいる途中で消えると、狩りにならない
  const fought = events.some((e) => e.type === 'damage');
  h.calm = h.level < cfg.calm.level && !fought ? h.calm + dt : 0;
  // 熱いうちは、どれだけ離れても見失わない
  if (h.level >= cfg.calm.level && p.down <= 0) for (const e of g.enemies) if (e.mode === 'fight') e.provoked = Math.max(e.provoked, 1);

  if (!h.noticed && h.level > cfg.notice) {
    h.noticed = true;
    events.push({ type: 'heatNotice' });
  } else if (h.noticed && h.level < cfg.calm.level) h.noticed = false;

  // 倒されても上空から代わりは来ない。次も熱で組み上がる
  for (const e of g.enemies) if (e.mode === 'dead') e.respawn = Infinity;

  if (p.down > 0) h.gather = null;
  if (h.gather) {
    if ((h.gather.left -= dt) <= 0) {
      const { enemy, pos } = h.gather;
      const was = g.enemies[enemy];
      Object.assign(was, createEnemy(was.id, was.type, pos.x, pos.z, was.group, was.power), { mode: 'fight', provoked: ruins.grudge, arrive: cfg.rising, under: cfg.depth });
      events.push({ type: 'enemySpawn', enemy });
      h.gather = null;
      h.gap = cfg.gather.gap;
    }
    return;
  }
  if (h.level >= 1 && h.gap <= 0 && p.down <= 0) {
    const idle = g.enemies.find((e) => e.mode === 'dead');
    const at = idle && spot(g);
    if (idle && at) {
      h.gather = { enemy: idle.id, pos: at, left: cfg.gather.time };
      h.level = cfg.gather.left;
      events.push({ type: 'heatGather', pos: at, time: cfg.gather.time });
    }
  }
  // 冷えた物と、動かなくなった物は、もう片付ける相手ではない
  if (h.calm <= cfg.calm.time && p.down <= 0) return;
  let first = true;
  for (const e of g.enemies) if (e.mode !== 'dead' && e.arrive <= 0) {
    Object.assign(e, { mode: 'dead', respawn: Infinity });
    events.push({ type: 'enemySink', enemy: e.id, time: cfg.calm.sink, tell: first && p.down <= 0 });
    first = false;
  }
}

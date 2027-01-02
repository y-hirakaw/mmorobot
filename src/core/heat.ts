import cfg from '../data/heat.json';
import ruins from '../data/ruins.json';
import { artDef } from './arts';
import { createEnemy, type Enemy } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { clamp, distXZ, vec, wrapAngle, type Vec3 } from './math';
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
  gather: { enemy: number; pos: Vec3; left: number; side: number; far: number } | null;
  /** 相手の向きと、1秒に曲がる角度 */
  face: number;
  turn: number;
}
export const createHeat = (): Heat => ({ level: 0, still: 9, calm: 0, gap: 0, noticed: false, gather: null, face: 0, turn: 0 });
export const feelsHeat = (g: Pick<Game, 'map'>) => !!mapDef(g.map).heat;

/** 初めから持ち場に居る機械か。ほかは、熱に呼ばれて組み上がる */
const stays = (g: Pick<Game, 'map' | 'inv'>, e: Enemy) => !!mapDef(g.map, g.inv.place.pattern).groups[e.group]?.stay;
/** 持ち場の機械に気づかれる距離の割合。冷えていれば、すぐそばまで寄れる */
export const quiet = (g: Pick<Game, 'map' | 'heat'>) => (feelsHeat(g) ? cfg.cold + (1 - cfg.cold) * Math.min(1, g.heat.level / cfg.notice) : 1);

/** 土地に入ったとき。片付ける機械は、要るときにしか組み上がらない */
export function hush(g: Pick<Game, 'map' | 'inv' | 'enemies'>) {
  for (const e of g.enemies) if (!stays(g, e)) Object.assign(e, { mode: 'dead', respawn: Infinity });
}

/** いまの速さと曲がり方のまま進んだとき、seconds 秒後に相手が居る所と向き */
function ahead(g: Game, seconds: number) {
  const { pos, vel, yaw } = g.player;
  const turn = g.heat.turn * seconds;
  // 曲がりながら進むと円を描く。速度を回しながら足し合わせた分だけ進む
  const [s, c] = Math.abs(turn) < 0.01 ? [1, 0] : [Math.sin(turn) / turn, (1 - Math.cos(turn)) / turn];
  return { x: pos.x + (vel.x * s + vel.z * c) * seconds, z: pos.z + (vel.z * s - vel.x * c) * seconds, yaw: yaw + turn };
}
/** 組み上がる所の候補。組み上がるころの相手から見た、向きと距離で決める。板に埋もれるなら null */
function place(g: Game, side: number, far: number, seconds: number): Vec3 | null {
  const { room } = cfg.gather;
  const to = ahead(g, seconds);
  const at = vec(to.x + Math.sin(to.yaw + side) * far, 0, to.z + Math.cos(to.yaw + side) * far);
  if (Math.hypot(at.x, at.z) > g.world.radius - room) return null;
  if (g.world.blocks.some((b) => Math.abs(at.x - b.x) < b.hx + room && Math.abs(at.z - b.z) < b.hz + room)) return null;
  if (g.enemies.some((e) => e.mode !== 'dead' && distXZ(e.pos, at) < room * 2)) return null;
  return at;
}
function spot(g: Game) {
  const { near, far, time } = cfg.gather;
  for (let i = 0; i < 24; i++) {
    // 探すほど、正面から離れた向きも許す
    const side = (g.rng() - 0.5) * (0.8 + i * 0.25);
    const r = near + g.rng() * (far - near);
    const pos = place(g, side, r, time + cfg.rising);
    if (pos) return { pos, side, far: r };
  }
  return null;
}

/** 光を相手の前へ動かす。よける所も無ければ、その場で待つ */
function follow(g: Game, gather: NonNullable<Heat['gather']>) {
  for (const slip of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
    const pos = place(g, gather.side + slip, gather.far, gather.left + cfg.rising);
    if (!pos) continue;
    gather.side += slip;
    gather.pos = pos;
    return;
  }
}

/** 熱を足し引きし、上がりきったら機械を組み上げ、冷えたままなら床へ戻す。events はこのコマに起きたこと */
export function stepHeat(g: Game, dt: number, events: GameEvent[]) {
  if (!feelsHeat(g)) return;
  const h = g.heat;
  const p = g.player;
  h.turn += (clamp(wrapAngle(p.yaw - h.face) / dt, -4, 4) - h.turn) * Math.min(1, dt * 8);
  h.face = p.yaw;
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

  // 倒されても上空から代わりは来ない。持ち場の機械は床から組み直され、ほかは次の熱を待つ
  for (const e of g.enemies) {
    if (e.mode !== 'dead') continue;
    if (!stays(g, e)) e.respawn = Infinity;
    else if (e.respawn < 0.1) {
      // 目の前には出さない。相手が離れるまで待つ
      if (distXZ(e.home, p.pos) < cfg.gather.near) e.respawn = 1;
      else {
        Object.assign(e, createEnemy(e.id, e.type, e.home.x, e.home.z, e.group, e.power), { arrive: cfg.rising, under: cfg.depth, fresh: 1 });
        events.push({ type: 'enemySpawn', enemy: e.id });
      }
    }
  }

  if (p.down > 0) h.gather = null;
  if (h.gather) {
    h.gather.left -= dt;
    // 光は相手の前を追いかけ、せり上がる少し前に止まる。板に掛かるときは、左右へよける
    if (h.gather.left > cfg.gather.fix) follow(g, h.gather);
    if (h.gather.left <= 0) {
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
    const idle = g.enemies.find((e) => e.mode === 'dead' && !stays(g, e));
    const at = idle && spot(g);
    if (idle && at) {
      h.gather = { enemy: idle.id, ...at, left: cfg.gather.time };
      h.level = cfg.gather.left;
      events.push({ type: 'heatGather', pos: at.pos, time: cfg.gather.time });
    }
  }
  // 冷えた物と、動かなくなった物は、もう片付ける相手ではない
  if (h.calm <= cfg.calm.time && p.down <= 0) return;
  let first = true;
  for (const e of g.enemies) if (e.mode !== 'dead' && e.arrive <= 0) {
    // 持ち場の機械は消えず、冷えた相手を見失って戻る
    if (stays(g, e)) {
      if (e.mode === 'fight' && e.provoked <= 0) {
        e.mode = 'return';
        events.push({ type: 'enemyGiveUp', enemy: e.id });
      }
      continue;
    }
    Object.assign(e, { mode: 'dead', respawn: Infinity });
    events.push({ type: 'enemySink', enemy: e.id, time: cfg.calm.sink, tell: first && p.down <= 0 });
    first = false;
  }
}

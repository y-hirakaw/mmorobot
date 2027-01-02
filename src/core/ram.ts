import cfg from '../data/player.json';
import ruins from '../data/ruins.json';
import type { GameEvent } from './events';
import { clamp, vec } from './math';
import type { Player } from './player';
import { hitBlock, STEP, type Block, type World } from './world';

/** 体当たりで壊せる建物か。種類の付いた物（屋内の壁、部品の箱、水、板、棟）と、敷き手の板には効かない */
export const breakable = (b: Block) => b.hp !== undefined && b.hp > 0 && !b.kind && !b.plate;

/** 噴かした勢いで建物にぶつかる。崩れれば、ほとんど減速せずに突き抜ける。押し戻す前に呼ぶ。歩きでは何も起きず、自機も傷つかない */
export function ramBlocks(world: World, p: Player, events: GameEvent[]) {
  if (!p.boosting && p.dashTime <= 0 && !p.dashFast) return;
  const { speed, damage, keep, wait, reach } = ruins.through;
  for (const b of world.blocks) {
    const near = cfg.radius + reach;
    if (Math.abs(p.pos.x - b.x) >= b.hx + near || Math.abs(p.pos.z - b.z) >= b.hz + near) continue;
    if (!breakable(b) || p.pos.y >= b.h - STEP) continue;
    const at = vec(clamp(p.pos.x, b.x - b.hx, b.x + b.hx), p.pos.y + cfg.bodyHeight, clamp(p.pos.z, b.z - b.hz, b.z + b.hz));
    const [dx, dz] = [at.x - p.pos.x, at.z - p.pos.z];
    const d = Math.hypot(dx, dz);
    if (d >= near) continue;
    // 壁へ向かう速さ。かすめただけなら、いつも通り滑る
    const into = d > 1e-6 ? (p.vel.x * dx + p.vel.z * dz) / d : Math.hypot(p.vel.x, p.vel.z);
    if (into < speed || p.ramWait > 0) continue;
    const amount = damage * Math.max(1, into / cfg.boostSpeed);
    // 崩れる建物は、機体の先が壁に触れた所で崩す。崩れない建物は、止まる所まで近づいてから傷つける
    if (d >= cfg.radius && b.hp! > amount) continue;
    const l = Math.hypot(p.vel.x, p.vel.z);
    const dir = vec(p.vel.x / l, 0, p.vel.z / l);
    // 重い機体のブーストでも、小さい建物は1回で崩れるようにする
    hitBlock(world, b, amount, at, events, dir);
    const broke = b.hp! <= 0;
    events.push({ type: 'through', block: b, pos: at, dir, broke, weak: !broke && b.hp! <= damage });
    if (broke) {
      p.vel.x *= keep;
      p.vel.z *= keep;
    } else p.ramWait = wait; // ダッシュの間、毎コマ当たり続けないようにする
  }
}

import { alive, enemyDef, PART_IDS, partPos, type Enemy, type PartId } from '../enemy';
import type { GameEvent } from '../events';
import type { Game } from '../game';
import type { Weapon } from '../inventory';
import weapons from '../../data/weapons.json';
import { distXZ, toWorld, vec, wrapAngle, type Vec3 } from '../math';
import { blocked } from '../world';
import { useOf } from '../use';
import playerCfg from '../../data/player.json';

/** 束ね筒。小さい弾を少しずつずらして放ち、見えている敵と部位へ1発ずつ分ける */
export interface Swarm {
  /** 弾と弾の間（秒） */
  gap: number;
  /** 出た直後に、左右と上へばらける幅（ラジアン） */
  fan: number;
  /** 曲がりやすさの増え方（1秒あたり）。だんだん強く曲がり、回り続けない */
  turn: number;
  /** 分け先にする距離と、正面からの角度（度） */
  range: number;
  arc: number;
  /** 箱がこれより近いと、ばらけを減らして箱へ向けて出す（m）。ばらけたままだと曲がりきれず、箱のまわりを回る */
  near: number;
}
interface Aim { enemy: number; part: PartId }
interface Nest { use?: number; left: number; sent: number; wait: number; w: Weapon; aims: Aim[]; spot: Vec3 | null }
const nests = new WeakMap<Game['world'], Nest>();
/** まだ放ち終えていない数 */
export const nestLeft = (g: Pick<Game, 'world'>) => nests.get(g.world)?.left ?? 0;

const partsOf = (e: Enemy, first?: PartId): PartId[] => {
  const live = PART_IDS.filter((k) => alive(e, k));
  const order = [...(first ? [first] : []), ...(enemyDef(e).aimOrder as PartId[]), ...live];
  return [...new Set(order)].filter((k) => live.includes(k));
};
/** 分け先。狙っている敵から始め、敵をひと回りしてから次の部位へ移る。まだ戦っていない、ほかの群れは巻き込まない */
export function share(g: Game, s: Swarm, target: Enemy | null): Aim[] {
  const p = g.player;
  const eye = vec(p.pos.x, p.pos.y + playerCfg.eyeHeight, p.pos.z);
  const seen = (e: Enemy) => {
    if (e.mode === 'dead' || e.arrive > 0) return false;
    if (e === target) return true;
    // 狙う敵が居ないまま撃っても、気づいていない敵は起こさない
    if (e.mode !== 'fight' && e.group !== target?.group) return false;
    const d = distXZ(e.pos, p.pos);
    return d < s.range && Math.abs(wrapAngle(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - p.yaw)) < (s.arc * Math.PI) / 360 && !blocked(g.world, eye, partPos(e, 'core'));
  };
  const list = g.enemies.filter(seen).sort((a, b) => Number(b === target) - Number(a === target) || distXZ(a.pos, p.pos) - distXZ(b.pos, p.pos)).map((e) => ({ e, parts: partsOf(e, e === target && alive(e, g.lock.part) ? g.lock.part : undefined) }));
  return PART_IDS.flatMap((_, i) => list.flatMap(({ e, parts }) => (parts[i] ? [{ enemy: e.id, part: parts[i] }] : [])));
}

/** spot は、敵の代わりに狙う部品の箱 */
export function openNest(g: Game, w: Weapon, target: Enemy | null, spot: Vec3 | null = null) {
  nests.set(g.world, { use: useOf(g, w.tally), left: w.pellets ?? 1, sent: 0, wait: 0, w, aims: spot ? [] : share(g, w.swarm!, target), spot });
}

export function stepSwarm(g: Game, dt: number, events: GameEvent[]) {
  const n = nests.get(g.world);
  const p = g.player;
  if (n && (p.down > 0 || !g.stats.armR.swarm)) nests.delete(g.world);
  else if (n) for (n.wait -= dt; n.wait <= 0 && n.left > 0; n.wait += n.w.swarm!.gap) {
    const { w } = n;
    const s = w.swarm!;
    const i = n.sent++;
    n.left--;
    // 1発ずつ、左右と上へ順に振り分けて出す。乱数だけだと、同じ所へ固まる
    const side = (((i * 0.618) % 1) * 2 - 1) * s.fan;
    const up = (0.25 + ((i * 0.377) % 1)) * s.fan * 0.8 + p.pitch;
    const yaw = p.yaw + side;
    const [mx, my, mz] = weapons.muzzle.armR;
    const pos = toWorld(p.pos, p.yaw, vec(mx, my + 0.6, mz - 1.5));
    let way = vec(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up));
    if (n.spot) {
      const to = vec(n.spot.x - pos.x, n.spot.y - pos.y, n.spot.z - pos.z);
      const far = Math.hypot(to.x, to.y, to.z) || 1;
      const k = Math.min(1, far / s.near) ** 2;
      way = vec(way.x * k + (to.x / far) * (1 - k), way.y * k + (to.y / far) * (1 - k), way.z * k + (to.z / far) * (1 - k));
    }
    const pace = w.speed / (Math.hypot(way.x, way.y, way.z) || 1);
    const vel: Vec3 = vec(way.x * pace, way.y * pace, way.z * pace);
    g.shots.push({ id: g.nextShot++, kind: w.kind, arm: 'armR', blast: w.blast, pos, vel, life: w.life, damage: w.damage, homing: w.homing, size: w.size, attr: w.attr, look: 'chick', use: n.use, ...(n.spot ? { spot: n.spot } : {}), aim: n.aims.length ? n.aims[i % n.aims.length] : null });
    events.push({ type: 'hatch', pos, n: i });
    if (!n.left) nests.delete(g.world);
  }
  const turn = g.stats.armR.swarm?.turn ?? 0;
  for (const s of g.shots) {
    if (s.look !== 'chick') continue;
    s.homing += turn * dt;
    if (s.spot) continue;
    const e = s.aim && g.enemies[s.aim.enemy];
    if (e && e.mode !== 'dead' && alive(e, s.aim!.part)) continue;
    // 行き先が先に落ちたら、残っている部位か、いちばん近い敵へ移る
    const next = e && e.mode !== 'dead' ? e : g.enemies.filter((k) => k.mode === 'fight' && k.arrive <= 0 && distXZ(k.pos, s.pos) < 40).sort((a, b) => distXZ(a.pos, s.pos) - distXZ(b.pos, s.pos))[0];
    const parts = next && partsOf(next);
    s.aim = parts?.length ? { enemy: next!.id, part: parts[s.id % parts.length] } : null;
  }
}

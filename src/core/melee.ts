import cfg from '../data/melee.json';
import playerCfg from '../data/player.json';
import { deal, type Attr } from './damage';
import { enchantHit } from './cast';
import { alert, alive, enemyDef, PART_IDS, partPos, partRadius, partRatio, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import type { Blow } from './inventory';
import { played } from './kanade';
import { foePlates, shut } from './plates';
import { spend } from './player';
import { cratesOf } from './crates';
import { clamp, damp, distXZ, vec, wrapAngle, type Vec3 } from './math';
import { hitBlock, type Block } from './world';

/** 振っている途中の近接武器。left は刃が届くまで、step は連続で振った番号、rest は連続が切れるまでの残り、recover は振ったあとの隙、finish は剣の続きの斧か、leap は浮いた敵へ跳び上がる切り上げか */
export interface Swing { left: number; step: number; rest: number; recover: number; finish: boolean; leap: boolean; /** 加速器が使えず、大剣の重さに負けた振りか */ tired: boolean; /** 引き爪で着いた所の裂きか（core/arms/hook.ts） */ rip?: boolean }
const still = (): Swing => ({ left: 0, step: 0, rest: 0, recover: 0, finish: false, leap: false, tired: false });
export const createSwings = (): Record<'armR' | 'armL', Swing> => ({ armR: still(), armL: still() });

/** いまの組み合わせでの振り方。もう片方が銃か近接武器かで変わる */
export function comboOf(g: Game, arm: 'armR' | 'armL'): Blow[] {
  const m = g.stats[arm].melee!;
  const both = g.stats.armR.melee && g.stats.armL.melee && !g.inv.cargo.hand;
  return (both && m.pair) || m.combo;
}

/**
 * いま、この腕を使ってよいか。片方で斬っている間は、もう片方を止める。
 * 両手とも近接武器のときは、剣で続けて斬ってから斧でとどめ、の順につなぐ
 */
export function mayUse(g: Game, arm: 'armR' | 'armL'): boolean {
  if (g.stats.armR.melee?.great) return arm === 'armR';
  const other = arm === 'armR' ? 'armL' : 'armR';
  if (g.swing[other].left > 0 || g.swing[other].recover > 0) return false;
  if (!g.stats.armR.melee || !g.stats.armL.melee || g.inv.cargo.hand) return true;
  const { rest, step } = g.swing.armR;
  const due = rest > 0 && step >= cfg.handoff && g.wait.armL <= 0;
  return due === (arm === 'armL');
}

/** 箱の面までの距離 */
const boxGap = (p: Vec3, b: Block) => Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.hx), Math.max(0, Math.abs(p.z - b.z) - b.hz));
const size = (e: Enemy) => enemyDef(e).radius * enemyDef(e).scale;

/** 当たり判定の上下の端。もいだ部位は数えない */
function span(e: Enemy) {
  const live = PART_IDS.filter((id) => enemyDef(e).parts[id] && alive(e, id));
  return { low: Math.min(...live.map((id) => partPos(e, id).y - partRadius(e, id))), top: Math.max(...live.map((id) => partPos(e, id).y + partRadius(e, id))) };
}

/** 刃を届かせるのに要る上がり下がり。体の上下の幅に刃が届く高さなら 0 */
function climb(e: Enemy, y: number) {
  const { low, top } = span(e);
  // 下の端が刃の高さにあれば、地面に立ったまま斬れる
  return low - y > cfg.leap.from ? low - y : Math.min(0, top - y);
}

/** 踏み込む向き。敵の左脇へ抜けるようにずらし、後ろからの視点で敵が自機に隠れないようにする */
export function beside(from: Vec3, to: Vec3) {
  const d = distXZ(from, to) || 1;
  const x = (to.x - from.x) / d;
  const z = (to.z - from.z) / d;
  const aim = vec(to.x + z * cfg.beside, 0, to.z - x * cfg.beside);
  const l = distXZ(from, aim) || 1;
  return { x: (aim.x - from.x) / l, z: (aim.z - from.z) / l };
}

/** 地面からの刃が届く部位。胴の高い敵は、跳び上がるか脚を壊すまで、脚にしか当たらない */
export function reachable(g: Game, e: Enemy, part: PartId): PartId {
  const high = partPos(e, part).y - partRadius(e, part) - g.player.pos.y;
  return enemyDef(e).stilts && alive(e, 'legs') && high > cfg.high ? 'legs' : part;
}

/** 斬る、または叩き潰す（blunt）。倒したときは、切り口や潰した向きを倒れた知らせに添える */
export function slash(g: Game, e: Enemy, part: PartId, damage: number, dir: Vec3, tilt: number, events: GameEvent[], attr: Attr = 'slash', blunt: { flat: boolean } | null = null) {
  part = reachable(g, e, part);
  const clean = PART_IDS.every((id) => !enemyDef(e).parts[id] || partRatio(e, id) >= 1);
  alert(e, events);
  deal(g, e, part, damage, attr, dir, events);
  const down = events.find((k) => k.type === 'enemyDown' && k.enemy === e.id);
  if (down?.type !== 'enemyDown') return;
  if (blunt) down.crush ??= { dir, flat: blunt.flat, clean };
  else down.cut ??= { dir, tilt, clean };
}

/**
 * 振り始める。当たる見込みがなければ振らずに false。
 * 刃が届く距離ならその場で振り、その外なら踏み込めるときだけ間合いを詰めて振る。
 * 右腕が銃で左腕が近接武器のときは、撃ち合いの途中で勝手に突っ込まないよう、前へ進んでいるときだけ踏み込む。浮いた敵は隙なので、進んでいなくても跳びかかる
 */
export function startSwing(g: Game, arm: 'armR' | 'armL', target: Enemy | null, forward: number, events: GameEvent[]): boolean {
  const m = g.stats[arm].melee!;
  const p = g.player;
  const s = g.swing[arm];
  const combo = comboOf(g, arm);
  const tired = !!m.great && (p.overheated || !!g.inv.cargo.hand);
  let time = tired ? m.great!.wind : m.windup;
  // 頭上に浮いている敵へは、跳び上がって切り上げる
  const leap = !tired && !!target && climb(target, p.pos.y) > 0;
  if (leap && p.overheated) return false;
  // 目の前の板に隠れているなら、踏み込まずに板を斬る
  const walled = !!target && shut(g.world, p.pos, target) && foePlates(g.world).some((b) => boxGap(p.pos, b) < m.reach);
  if (target && !walled) {
    const d = distXZ(p.pos, target.pos) - size(target);
    if (d > m.reach) {
      const wary = !leap && arm === 'armL' && !g.stats.armR.melee && forward < cfg.charge;
      if (tired || d > m.reach + m.lunge || wary || p.overheated || p.dashTime > 0) return false;
    }
    const go = d - m.reach * cfg.stop;
    if (go > 1 && !tired && p.dashTime <= 0 && !p.overheated) {
      p.dashDir = beside(p.pos, target.pos);
      p.dashTime = go / playerCfg.dash.speed;
      // 高さが届いているのに跳ぶと、飛び越えて外す
      const rise = climb(target, p.pos.y);
      if (rise || p.vel.y > 0) p.vel.y = clamp(rise / p.dashTime, -cfg.leap.down, 60);
      time = Math.max(time, p.dashTime + 0.02);
    }
  }
  // 狙う敵がいない間は、近くに敵がいるか、両手とも近接武器のときだけ振る
  if (!target && !(g.stats.armR.melee && g.stats.armL.melee) && !cratesOf(g).some((b) => boxGap(p.pos, b) < m.reach) && !g.enemies.some((e) => e.mode !== 'dead' && e.arrive <= 0 && distXZ(e.pos, p.pos) - size(e) < m.reach)) return false;
  s.step = s.rest > 0 ? (s.step + 1) % combo.length : 0;
  s.left = time;
  s.leap = leap;
  s.tired = tired;
  s.rip = false;
  s.finish = arm === 'armL' && !!g.stats.armR.melee && g.swing.armR.rest > 0;
  if (s.finish) g.swing.armR.rest = 0;
  s.rest = time + g.stats[arm].interval + cfg.chainWait;
  events.push({ type: 'swing', arm, step: s.step, move: leap ? cfg.leap.blow.move : tired ? m.great!.tired.move : combo[s.step].move, time, ...(tired ? { tired } : {}) });
  // 加速器を噴かす。使い切ると、この振りのあとは重さに負ける
  if (m.great && !tired) spend(p, m.great.energy * p.thrift, events);
  return true;
}

/** 振りを進める。刃が届く瞬間に、前にいる敵をまとめて斬る */
export function stepSwings(g: Game, target: Enemy | null, dt: number, events: GameEvent[]) {
  const p = g.player;
  for (const arm of ['armR', 'armL'] as const) {
    const s = g.swing[arm];
    s.rest = Math.max(0, s.rest - dt);
    s.recover = Math.max(0, s.recover - dt);
    if (s.left <= 0) continue;
    s.left -= dt;
    // 浮いた敵には、刃が届く瞬間に高さが合うように上がり下がりする
    if (target && target.mode !== 'dead' && !p.overheated && (s.leap || target.air > 0.5)) {
      p.vel.y = clamp((target.pos.y - cfg.leap.low - p.pos.y) / Math.max(dt, s.left), -cfg.leap.down, cfg.leap.up);
    }
    if (p.dashTime <= 0) {
      // 溜めている間に、踏み込みの勢いで流れない
      const f = 1 - damp(cfg.plant, dt);
      p.vel.x *= f;
      p.vel.z *= f;
    }
    const m = g.stats[arm].melee;
    if (p.down > 0 || !m || (s.rip && !g.stats[arm].hook)) s.left = 0;
    if (s.left > 0 || p.down > 0 || !m) continue;
    const { tired } = s;
    s.recover = tired ? m.great!.recover : m.recover;
    const combo = comboOf(g, arm);
    s.step %= combo.length;
    const blow: Blow = s.rip ? g.stats[arm].hook!.rip : s.leap ? cfg.leap.blow : tired ? m.great!.tired : combo[s.step];
    const { tilt, arc = m.arc } = blow;
    const rate = blow.rate * (s.finish ? cfg.finish : 1);
    const dir = vec(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    const inReach = (e: Enemy) => {
      if (e.mode === 'dead' || e.arrive > 0 || distXZ(e.pos, p.pos) > m.reach + size(e)) return false;
      const { low, top } = span(e);
      if (low - p.pos.y > m.reach || top - p.pos.y < -cfg.low) return false;
      return e === target || distXZ(e.pos, p.pos) < size(e) || Math.abs(wrapAngle(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - p.yaw)) < (arc * Math.PI) / 360;
    };
    const hits = g.enemies.filter((e) => inReach(e) && !shut(g.world, p.pos, e));
    events.push({ type: 'swingHit', arm, step: s.step, move: blow.move, last: s.step === combo.length - 1, hits: hits.length, ...(tired ? { tired } : {}) });
    if (tired) {
      const damage = Math.min(p.hp - 1, p.maxHp * m.great!.self);
      p.hp -= damage;
      events.push({ type: 'strain', damage });
    }
    const from = events.length;
    for (const e of hits) {
      const main = e === target;
      const part = reachable(g, e, main && alive(e, g.lock.part) ? g.lock.part : 'core');
      events.push({ type: 'slash', by: arm, enemy: e.id, pos: partPos(e, part), dir });
      // 狙った敵には全部、巻き込んだ敵には一部が入る
      slash(g, e, part, g.stats[arm].damage * rate * (main || !target ? 1 : cfg.sweep), dir, arm === 'armL' ? -tilt : tilt, events, m.blunt ? 'gravity' : 'slash', m.blunt ? { flat: blow.move !== 'bash' } : null);
      enchantHit(g, e, part, arm, rate * (main || !target ? 1 : cfg.sweep), events);
    }
    played(g, arm, events, from);
    // 前にある箱と、敵の起こした板も、まとめて壊す。板は幅があるので、いちばん近い所で測る
    for (const b of [...cratesOf(g), ...foePlates(g.world)]) {
      const [x, z] = b.plate ? [clamp(p.pos.x, b.x - b.hx, b.x + b.hx), clamp(p.pos.z, b.z - b.hz, b.z + b.hz)] : [b.x, b.z];
      if (boxGap(p.pos, b) > m.reach || p.pos.y > b.h + cfg.low || Math.abs(wrapAngle(Math.atan2(x - p.pos.x, z - p.pos.z) - p.yaw)) > (arc * Math.PI) / 360) continue;
      hitBlock(g.world, b, g.stats[arm].damage * rate, vec(x, b.h * 0.6, z), events);
    }
    // 切り上げたあとは、続けて斬れるようしばらく宙にとどまる
    if (hits.some((e) => e.air > 0.5)) p.vel.y = Math.max(p.vel.y, cfg.leap.hang);
    // 振り抜いたところで踏みとどまる
    p.vel.x *= cfg.brake;
    p.vel.z *= cfg.brake;
  }
}

import { artDef, type Kind } from '../../src/core/arts';
import { whyNot } from '../../src/core/cast';
import { createEnemy, ENEMIES, enemyDef, type Enemy, type EnemyType, type PartId, type Power } from '../../src/core/enemy';
import { foesIn, LANDS } from '../../src/core/atlas';
import { applyLoadout, createGame, stepGame, type Game } from '../../src/core/game';
import { emptyInput, type Input } from '../../src/core/input';
import { chipDef, deriveStats, equipped, itemDef, type ItemId } from '../../src/core/inventory';
import { spoilsOf } from '../../src/core/loot';
import { distXZ } from '../../src/core/math';
import { mapDef, type MapId } from '../../src/core/world';
import { Bot } from './bot';
import { chipsOf, grownUp, isCaster, isUpper, nameOf, picksOf, stagesOf, WHO, type Change, type Stage } from './grown';

/**
 * 実際に出た毎秒のダメージを測る。計算式ではなく、ゲームのルールのまま自動の乗り手に戦わせ、敵の残りが減った分だけを数える。
 * 倒した時に余った分と、部位がもげて胴に響く分（誘爆）は、装備の力ではないので数えない
 */
const DT = 1 / 30;
/** 測る相手がもつ秒数の狙い。すぐ倒れると初めの一撃しか測れず、硬すぎると部位がもげない */
const LAST = 15;
const SEEDS = 11;
const KILLS = 9;

/** 人がスキルのボタンを続けて押す間（秒）。無いと、1コマずつ3つの技を出して、0.1秒で倒したことになる */
const PRESS = 0.3;
/** 強さの表の乗り手（bot.ts）が知らない使い方を足す。bot.ts を変えると、強さの表まで変わるので、ここに書く */
class Hand extends Bot {
  constructor(private readonly game: Game, rng: () => number, private readonly skilled: boolean) { super(game, rng, skilled); }
  private rest = 0;
  override fight(e: Enemy): Input {
    const i = this.choose(e);
    this.rest -= DT;
    if (i.art < 0) return i;
    if (this.rest > 0) i.art = -1;
    else this.rest = PRESS;
    return i;
  }
  private choose(e: Enemy): Input {
    const i = super.fight(e);
    const { game: g } = this;
    if (!this.skilled || i.art >= 0) return i;
    const { set } = g.inv.arts;
    const p = g.player;
    const d = distXZ(p.pos, e.pos);
    const can = (a: (typeof set)[number]) => !!a && p.energy > artDef(a).energy + 10 && !whyNot(g, a);
    if (g.inv.type === 'thunder') {
      // 狂わせてから、大電流を流す
      const mad = Object.values(e.glitch).filter((t) => t > 0).length;
      const order = [mad > 1 || (mad > 0 && !can('bind') && !can('bolt')) ? 'surge' : null, 'bind', 'bolt', 'chain'] as const;
      const next = order.find((a) => a && can(a) && d < 65);
      if (next) i.art = set.indexOf(next);
    } else if (g.inv.type === 'gravity' && !g.mikaboshi && e.air <= 0) i.art = set.findIndex((a) => (a === 'shards' || a === 'drop') && can(a) && d < (a === 'drop' ? 30 : 60));
    return i;
  }
}
const prng = (seed: number) => {
  let s = seed * 2654435761;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** その乗り手で始める。change は試算で、ここでだけ数値を差し替える */
function ready(k: Kind, s: Stage, change: Change, seed = 1): Game {
  const inv = grownUp(k, s, change);
  const g = createGame(seed, inv);
  applyLoadout(g);
  g.player.hp = g.player.maxHp;
  const { stats } = g;
  if (change.again !== undefined) {
    const count = new Map<string, number>();
    for (const p of inv.parts.filter((q) => Object.values(inv.equip).includes(q.uid))) for (const c of p.chips) {
      const n = (count.get(c) ?? 0) + 1;
      count.set(c, n);
      if (n < 2) continue;
      const d = chipDef(c);
      for (const [b, v] of Object.entries(d.bonus ?? {})) (stats.bonus as Record<string, number>)[b] -= v * (1 - change.again);
      if (d.interval) for (const w of [stats.armR, stats.armL]) w.interval /= d.interval ** (1 - change.again);
    }
  }
  if (change.arm) {
    for (const slot of ['armR', 'armL'] as const) {
      const d = itemDef(equipped(inv, slot)!.item);
      if (!d.staff) stats[slot].damage *= change.arm;
      else stats.magic += Math.round(d.staff.magic * (change.arm - 1) * (1 + equipped(inv, slot)!.roll) * (1 + 0.06 * equipped(inv, slot)!.level));
    }
    if (!isCaster(k)) stats.fire = { any: stats.fire.any * change.arm, melee: stats.fire.melee * change.arm };
  }
  return g;
}

interface Ring { type: EnemyType; map: MapId; n: number; /** 硬さと攻撃を、土地の値から差し替える */ hp?: number; damage?: number; limit: number; /** 倒れないようにする */ stay?: boolean; arts: boolean; seed: number }
interface Bout { won: boolean; time: number; /** 初めて当ててからの秒数 */ span: number; dealt: number; hurt: number }
const lairOf = (type: EnemyType) => (['foundry', 'spring', 'proof'] as MapId[]).find((m) => mapDef(m).groups.some((g) => g.once && g.type === type));

function bout(k: Kind, s: Stage, change: Change, r: Ring): Bout {
  const g = ready(k, s, change, r.seed);
  const p = g.player;
  const base = mapDef(r.map).power;
  const power: Power = { ...base, hp: r.hp ?? base.hp, damage: r.damage ?? base.damage, ...(r.type === 'halfling' && r.stay ? { make: { fit: 3 } } : {}) };
  const lair = lairOf(r.type);
  // 上位タイプの仕組みは、土地に入った時に付く。ボスはその部屋で、ほかは平らな所で戦う
  g.leaving = { map: lair ?? r.map, at: [0, lair ? -34 : 0, 0] };
  stepGame(g, emptyInput(), DT);
  if (lair) {
    g.world.portals = [];
    for (const e of g.enemies) {
      const k = power.hp / e.power.hp;
      for (const id of Object.keys(e.parts) as PartId[]) e.parts[id] *= k;
      e.power = { ...e.power, ...power };
    }
  } else {
    g.world = { radius: 400, blocks: [] };
    g.enemies = Array.from({ length: r.n }, (_, i) => {
      const a = (i / r.n) * Math.PI * 2;
      return createEnemy(i, r.type, Math.sin(a) * (r.n > 1 ? 7 : 0), 55 + Math.cos(a) * (r.n > 1 ? 7 : 0), 1, power);
    });
    Object.assign(p.pos, { x: 0, y: 0, z: 0 });
    p.yaw = 0;
  }
  const bot = new Hand(g, prng(r.seed + 99), r.arts);
  const out: Bout = { won: false, time: r.limit, span: 0, dealt: 0, hurt: 0 };
  let first = -1;
  for (let t = 0; t < r.limit; t += DT) {
    const live = g.enemies.filter((e) => e.mode !== 'dead');
    out.time = t;
    if (!live.some((e) => e.type === r.type)) {
      out.won = true;
      break;
    }
    for (const e of g.enemies) if (e.mode === 'dead') e.respawn = 999;
    const near = live.filter((e) => e.type === r.type).sort((a, b) => distXZ(a.pos, p.pos) - distXZ(b.pos, p.pos))[0];
    const left = new Map(g.enemies.map((e) => [e.id, { ...e.parts }]));
    for (const e of stepGame(g, bot.fight(near), DT)) {
      if (e.type === 'playerHit') out.hurt += e.damage;
      if (e.type !== 'damage') continue;
      const had = left.get(e.enemy);
      if (!had) continue;
      const got = Math.min(had[e.part], e.amount);
      had[e.part] -= got;
      if (e.attr === 'wreck') continue;
      if (first < 0) first = t;
      out.dealt += got;
    }
    if (r.stay && p.down <= 0) p.hp = p.maxHp;
    if (p.down > 0) break;
  }
  out.span = first < 0 ? 0 : Math.max(DT, out.time - first);
  return out;
}

/** 測る相手。1体（速く動く中くらいの敵）、群れ、ボス（硬く、部位の守りがあり、休みがある） */
export const AIMS = [
  { id: 'one', name: '1体', type: 'graft', map: 'yard', n: 1, limit: 30, rate: 1 },
  { id: 'pack', name: '群れ6体', type: 'halfling', map: 'yard', n: 6, limit: 30, rate: 1 },
  { id: 'boss', name: 'ボス', type: 'gauger', map: 'proof', n: 1, limit: 45, rate: 2 },
] as const satisfies readonly { id: string; name: string; type: EnemyType; map: MapId; n: number; limit: number; rate: number }[];
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
export interface Rate { mid: number; low: number; high: number }
/** 毎秒のダメージの、中央の値と幅。弱点はタイプの比べをゆがめるので、測る間だけ外す */
function rateOf(k: Kind, s: Stage, change: Change, aim: (typeof AIMS)[number], arts: boolean): Rate {
  const def = ENEMIES[aim.type];
  const { weak } = def;
  def.weak = {};
  try {
    const run = (hp: number, seed: number, limit: number) => bout(k, s, change, { ...aim, hp, damage: s.hurt, limit, stay: true, arts, seed });
    // 1体を倒しきるまでに減らす量（硬さ1倍の時）
    const d = enemyDef(aim);
    const need = aim.n * (d.parts.core.hp * (1 - d.breakCoreDamage) + d.parts.armR!.hp);
    const st = deriveStats(grownUp(k, s, change));
    let hp = (Math.max(st.fire.any, st.magic) * 2 * LAST) / need;
    for (const limit of [8, LAST]) {
      const b = run(hp, 90, limit);
      hp = Math.max(0.05, ((b.dealt / Math.max(1, b.span)) * LAST * aim.rate) / need);
    }
    const list = Array.from({ length: SEEDS }, (_, i) => run(hp, i + 1, aim.limit)).map((b) => (b.span ? b.dealt / b.span : 0));
    return { mid: Math.round(mid(list)), low: Math.round(Math.min(...list)), high: Math.round(Math.max(...list)) };
  } finally {
    def.weak = weak;
  }
}
export interface Kill { time: number | null; win: number; /** 受けたダメージの、最大耐久に対する割合（%） */ hurt: number }
function killOf(k: Kind, s: Stage, type: EnemyType, map: MapId, change: Change = {}, hp = 1, damage = 1): Kill {
  const { power } = mapDef(map);
  const full = ready(k, s, change).player.maxHp;
  const list = Array.from({ length: KILLS }, (_, i) => bout(k, s, change, { type, map, n: 1, hp: power.hp * hp, damage: power.damage * damage, limit: 120, arts: true, seed: i + 1 }));
  const won = list.filter((b) => b.won);
  return { win: won.length / KILLS, time: won.length ? Math.round(mid(won.map((b) => b.time)) * 10) / 10 : null, hurt: Math.round((mid(list.map((b) => b.hurt)) / full) * 100) };
}

/**
 * 計算1件ずつの名前。run.mjs と同じく、手分けして計算してから report で表にする。
 *   rate|カナデの段|敵|土地|相手|スキルを使うか  毎秒のダメージ
 *   kill|カナデの段|敵|土地                      今ある土地の強さのまま、倒すまで
 */
export const CHANGES: Record<string, Change> = {};
type Aim = (typeof AIMS)[number];
export const rateId = (k: Kind, s: Stage, a: Aim, arts: boolean, change = '') => `rate|${k}/${s.id}|${a.type}|${a.map}|${a.id}|${arts ? 1 : 0}${change && `|${change}`}`;
export const killId = (k: Kind, s: Stage, type: EnemyType, map: MapId, hard = '', change = '') => `kill|${k}/${s.id}|${type}|${map}${hard || change ? `|${hard}|${change}` : ''}`;
export function solve(id: string): Rate | Kill {
  const [kind, who, a, b, c, d, e] = id.split('|');
  const [k, sid] = who.split('/') as [Kind, string];
  const s = stagesOf(k).find((q) => q.id === sid)!;
  if (kind === 'rate') return rateOf(k, s, CHANGES[e] ?? {}, AIMS.find((q) => q.id === c)!, d === '1');
  const [hp, damage] = (c || '1,1').split(',').map(Number);
  return killOf(k, s, a as EnemyType, b as MapId, CHANGES[d] ?? {}, hp, damage);
}
/** 表の本体の計算 */
const mainOf = (k: Kind) => stagesOf(k).flatMap((s) => [...AIMS.flatMap((a) => [rateId(k, s, a, false), rateId(k, s, a, true)]), ...s.foes.map(([t, m]) => killId(k, s, t, m))]);
/** 35から先で回る、今ある土地の敵 */
const AHEAD: [EnemyType, MapId][] = [['colossus', 'graveyard'], ['hound', 'brine'], ['wringer', 'brine'], ['colossus', 'brine'], ['halfling', 'yard'], ['graft', 'yard'], ['colossus', 'yard'], ['leveler', 'still'], ['cutter', 'still']];
const aheadOf = (k: Kind) => (isUpper(k) ? stagesOf(k).flatMap((s) => AHEAD.map(([t, m]) => killId(k, s, t, m))) : []);
const pick = (only: string[]) => WHO.filter((k) => !only.length || only.includes(nameOf(k)));
export const NAMES = WHO.map(nameOf);
export const jobs = (only: string[] = []) => [...new Set(pick(only).flatMap((k) => [...mainOf(k), ...aheadOf(k)]))];
/** テストで計算し直して、表が古くなっていないかを見る物。軽くて、タイプの散る組 */
export const WATCH = (['gravity/b', 'thunder/c', 'thermal/b', 'bulwark/b', 'tuner/c', 'mikaboshi/c', 'kanade/c'] as const).map((who) => {
  const [k, sid] = who.split('/') as [Kind, string];
  return rateId(k, stagesOf(k).find((s) => s.id === sid)!, AIMS[0], true);
});

const solved = new Map<string, unknown>();
export const put = (id: string, value: unknown) => void solved.set(id, value);
const rate = (id: string) => solved.get(id) as Rate;
const kill = (id: string) => solved.get(id) as Kill;
const num = (n: number) => n.toLocaleString('ja-JP');
const table = (rows: string[][]) => [rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((r) => `| ${r.join(' | ')} |`).join('\n');
const foeName = (t: EnemyType, m: MapId) => `${mapDef(m).name}の${enemyDef({ type: t }).name}`;
const showKill = (c: Kill, hurt = false) => `${c.time === null ? '勝てない' : `${c.time}秒`}${c.win < 1 && c.time !== null ? `（勝率${Math.round(c.win * 100)}%）` : ''}${hurt ? `<br>被害${c.hurt}%` : ''}`;

/** 手応えの目安（秒）。中くらいの敵は4秒、ボスは20秒。何倍外れたら印を付けるか */
export const AIM_TIME = { mid: 4, boss: 20 } as const;
const OFF = [2, 4] as const;
type Gauge = keyof typeof AIM_TIME;
/** 目安から何倍外れているか。1より大きいと速すぎ、小さいと遅すぎ。ボスは、長いほうへは外れとしない（勝てない時だけ） */
const offOf = (c: Kill, g: Gauge) => (c.time === null ? 0 : AIM_TIME[g] / Math.max(0.1, c.time));
const markOf = (c: Kill, g: Gauge) => {
  const v = offOf(c, g);
  if (v === 0) return '勝てない';
  if (v >= OFF[0]) return `${v >= OFF[1] ? '✕' : '▲'} 速い ${v.toFixed(1)}倍`;
  if (g === 'mid' && v <= 1 / OFF[0]) return `${v <= 1 / OFF[1] ? '✕' : '▲'} 遅い ${(1 / v).toFixed(1)}倍`;
  return '○';
};
const showRate = (k: Kind, s: Stage, a: Aim) => {
  const all = rate(rateId(k, s, a, true));
  return `**${num(all.mid)}**<br>${num(all.low)}〜${num(all.high)}<br>武器だけ ${num(rate(rateId(k, s, a, false)).mid)}`;
};
const screenOf = (k: Kind, s: Stage) => {
  const st = deriveStats(grownUp(k, s));
  return isCaster(k) ? { name: '魔導力', n: st.magic } : { name: '火力', n: Math.round(st.fire.any) };
};
const typeTable = (k: Kind) => table([
  ['段', `画面の${isCaster(k) ? '魔導力' : '火力'}`, ...AIMS.map((a) => a.name), '1体÷画面', 'その段の土地の敵1体', 'ボス', '印（敵／ボス）'],
  ...stagesOf(k).map((s) => {
    const { n } = screenOf(k, s);
    const at = (w: 'most' | 'mid' | 'boss') => s.foes.find((f) => f[2] === w)!;
    const cell = (w: 'most' | 'mid' | 'boss') => kill(killId(k, s, at(w)[0], at(w)[1]));
    const line = (w: 'most' | 'mid' | 'boss') => `${foeName(at(w)[0], at(w)[1])} ${showKill(cell(w))}`;
    return [s.name, num(n), ...AIMS.map((a) => showRate(k, s, a)), `${(rate(rateId(k, s, AIMS[0], true)).mid / n).toFixed(1)}倍`, `${line('mid')}<br>${line('most')}`, line('boss'), `${markOf(cell('mid'), 'mid')}<br>${markOf(cell('boss'), 'boss')}`];
  }),
]);

/** その装備を落とす土地。店と、始めに選べる物も書く */
function whereIs(item: ItemId): string {
  if (itemDef(item).price) return '交易所';
  const lands = LANDS.filter((m) => foesIn(m).some((f) => Object.values(enemyDef(f).drops.parts).includes(item) || spoilsOf(f).some((q) => q.from !== 'common' && q.items.includes(item))));
  return lands.slice(0, 4).map((m) => mapDef(m).name).join('、') || 'はじめの装備';
}
const gearLines = (k: Kind) => stagesOf(k).map((s) => {
  const p = picksOf(k, s);
  const list = (['armR', 'armL', 'focus'] as const).flatMap((q) => p[q] ?? []);
  const chips = [...chipsOf(k, s)].map(([c, n]) => `${chipDef(c).name.replace('のチップ', '')}${n > 1 ? `×${n}` : ''}`).join('、');
  return [s.name, list.map((i) => `${itemDef(i).name}（${s.kit === 'first' ? 'はじめの装備' : whereIs(i)}）`).join('<br>'), chips || 'なし'];
});

/** 1タイプだけの速報 */
export const brief = (only: string[]) => pick(only).map((k) => `■ ${nameOf(k)}\n${typeTable(k).replaceAll('<br>', '、').replaceAll('**', '')}`).join('\n\n');

/** 目安から外れている順 */
function worst(): string[][] {
  const list = WHO.flatMap((k) => stagesOf(k).flatMap((s) => s.foes.filter((f) => f[2] !== 'most').map(([t, m, w]) => {
    const c = kill(killId(k, s, t, m));
    const v = offOf(c, w as Gauge);
    return { k, s, t, m, c, w: w as Gauge, v: v === 0 ? 0 : w === 'boss' ? v : Math.max(v, 1 / v) };
  })));
  return list.filter((r) => r.v >= OFF[0]).sort((a, b) => b.v - a.v).slice(0, 12).map((r) => [nameOf(r.k), r.s.name, foeName(r.t, r.m), showKill(r.c), `${AIM_TIME[r.w]}秒`, markOf(r.c, r.w)]);
}

export function report(): string {
  const out = ['# 装備の伸びごとの、毎秒のダメージ', '', '`npm run dps` が作る表です。手で書き換えないでください。読み取ったことと、調整の案は [memo/dps.md](memo/dps.md)。', '',
    `画面なしで戦う自動の乗り手（\`tools/balance/rates.ts\`）が、ゲームのルールのまま実際に与えたダメージです。太字がスキル込みの中央の値で、その下が${SEEDS}回の幅、武器だけで戦った時の中央の値。人の上手さは表しません。`, '',
    `- 1体は、速く動く中くらいの敵（${enemyDef(AIMS[0]).name}）。群れは${enemyDef(AIMS[1]).name}が6体で、全員に与えた合計。ボスは${enemyDef(AIMS[2]).name}（硬く、休みをはさみ、3つの部位がある）`,
    `- 相手の硬さは、どの乗り手でも1体と群れが${LAST}秒、ボスが${LAST * 2}秒ほどもつように合わせた。弱点は外し、倒れないようにした。倒して余った分と、もげた部位が胴に響く分は数えない`,
    '- 右の3列は、硬さも弱点も本編のまま。55m離れた所から数え、近づく時間も入る。倒した回の中央の値',
    `- スキルのボタンは、続けて押す時も${PRESS}秒あけた（人の指に合わせた仮の値）`,
    `- 印は目安から何倍外れたか。目安は、中くらいの敵1体が${AIM_TIME.mid}秒、ボスが${AIM_TIME.boss}秒以上（ボスは本人、2027-01-02、taste.md。4秒は仮）。▲は2倍、✕は4倍より外れている`, '',
    '## 目安から外れている順', '', table([['タイプ', '段', '相手', 'いま', '目安', '外れ'], ...worst()])];
  for (const k of WHO) out.push('', `## ${nameOf(k)}`, '', typeTable(k));
  out.push('', '## 35から先で、今ある土地がどれだけもつか', '', '1体と向き合った時の、倒すまでの秒数と、受けた被害（最大耐久に対する割合）。', '');
  out.push(table([['乗り手', ...AHEAD.map(([t, m]) => foeName(t, m))], ...WHO.filter(isUpper).flatMap((k) => stagesOf(k).map((s) => [`${nameOf(k)} ${s.name}`, ...AHEAD.map(([t, m]) => showKill(kill(killId(k, s, t, m)), true))]))]));
  out.push('', '## 装備の段', '', '強化と当たり値は、付けている物すべてに入れた（店の物は当たり値なし）。体の装備は、始めたてが初めの組、Lv15が灰の谷まで、Lv35からが鳴り町までに手に入る物。', '');
  for (const k of WHO) out.push('', `### ${nameOf(k)}`, '', table([['段', '腕と触媒', 'チップ'], ...gearLines(k)]));
  return `${out.join('\n')}\n`;
}
/** テストが見張る数字 */
export const numbers = () => Object.fromEntries(jobs().map((id) => [id, solved.get(id)]));

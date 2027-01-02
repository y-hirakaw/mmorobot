import { applyLoadout, type Game } from '../../src/core/game';
import { deriveStats, equipped, itemDef, power, sell, sellMats, SLOTS, statsWith, upgrade, upgradeCost, type Stats } from '../../src/core/inventory';
import { leftovers } from '../../src/core/storage';
import { enemyDef } from '../../src/core/enemy';
import mikaboshi from '../../src/data/mikaboshi.json';
import drops from '../../src/data/drops.json';
import type { ArtId } from '../../src/core/arts';
import { mapDef, type MapId } from '../../src/core/world';
import { grow, hunt, type Build } from './bot';

/** 街へ帰って売り、付け替え、強化して戻るまでの秒数と、帰る間隔（秒） */
const TRIP = 40;
const EVERY = 300;
const WHO: Record<string, Build> = {
  カナデ: { name: 'カナデ', trial: 'kanade', picks: { armR: 'sword', armL: 'cannon' }, type: 'tuner', level: 36, forged: 7 },
  ミカボシ: { name: 'ミカボシ', trial: 'mikaboshi', picks: { armR: 'wand', armL: 'conduit' }, set: mikaboshi.trial.sets[0].set as ArtId[], type: 'gravity', level: 36, forged: 7 },
};
/** 付け替えるかを決める物差し。火力か魔導力と、硬さ */
const worthOf = (s: Stats, magic: boolean) => (magic ? s.magic : s.fire.any) * Math.sqrt(s.maxHp) * (s.mass > s.lift ? 0.5 : 1);

/**
 * 1つの土地で狩り続け、拾った物を売り、良い物へ付け替え、お金を強化に使う。レベルと装備の段が、どう伸びるかを見る。
 * 抱えて運ぶ大きい部品、チップ、交易所の装備、ダンジョンの箱は数えない
 */
export function career(who: string, map: MapId, minutes: number, seed = 1): string {
  const build = WHO[who];
  const magic = build.type === 'gravity';
  const main = ['armR', ...SLOTS.filter((s) => s !== 'armR')] as const;
  const rows: string[] = [];
  let next = EVERY;
  let found = 0;
  let earned = 0;
  let strong = 0;
  let best = 0;
  const note = (g: Game, t: number) => {
    const { inv } = g;
    const s = deriveStats(inv);
    const arm = equipped(inv, 'armR')!;
    const worn = SLOTS.flatMap((k) => equipped(inv, k) ?? []);
    rows.push(`| ${Math.round(t / 60)}分 | ${inv.arts.level} | ${Math.round(magic ? s.magic : s.fire.any)} | ${s.maxHp} | ${itemDef(arm.item).name}+${arm.level} ${Math.round(arm.roll * 100)}% | ${(worn.reduce((n, p) => n + p.level, 0) / worn.length).toFixed(1)} | ${Math.round((worn.reduce((n, p) => n + p.roll, 0) / worn.length) * 100)}% | ${(worn.reduce((n, p) => n + power(p), 0) / worn.length).toFixed(2)} | ${found} | ${strong} | ${Math.round(earned / 1000)}k |`);
  };
  let mark = 0;
  const h = hunt(build, map, minutes, seed, true, (g, t) => {
    if (t >= mark) {
      note(g, t);
      mark += minutes * 15;
    }
    if (t < next || g.player.down > 0) return 0;
    next = t + TRIP + EVERY;
    const { inv } = g;
    const was = inv.money;
    found += inv.cargo.parts.length;
    strong += inv.cargo.parts.filter((p) => p.roll >= 0.3).length;
    best = Math.max(best, ...inv.cargo.parts.map((p) => p.roll));
    inv.parts.push(...inv.cargo.parts);
    inv.cargo.parts = [];
    sellMats(inv, undefined, inv.cargo);
    grow(inv, inv.arts.level);
    // 武器の振り方が変わると自動の乗り手が合わなくなるので、腕は同じ種類の武器だけに替える
    const kind = SLOTS.map((s) => equipped(inv, s)).map((p) => p && itemDef(p.item).arm);
    for (const s of SLOTS) for (const p of inv.parts.filter((k) => itemDef(k.item).slot === s)) {
      if ((s === 'armR' || s === 'armL') && itemDef(p.item).arm !== kind[SLOTS.indexOf(s)]) continue;
      const then = statsWith(inv, p);
      // 拾ったばかりの物は強化が無い。同じ所まで打った時の強さで比べる
      const now = equipped(inv, s);
      const level = p.level;
      if (now) p.level = Math.max(p.level, now.level);
      const even = statsWith(inv, p);
      if (then && even && worthOf(even, magic) > worthOf(deriveStats(inv), magic) * 1.02) {
        inv.equip[s] = p.uid;
        // 打ち直しの代金を払えなければ、いまの物のまま
        let cost = 0;
        for (let n = level; n < p.level; n++) cost += Math.round((drops.level.cost * drops.level.growth ** n) / (drops.level.rates[n - drops.level.safe] ?? 1));
        if (cost > inv.money && now) {
          inv.equip[s] = now.uid;
          p.level = level;
        } else inv.money -= cost;
      } else p.level = level;
    }
    for (const p of leftovers(inv, 'store')) sell(inv, p);
    earned += inv.money - was;
    // 武器から順に、上限まで強化する
    for (const s of main) for (let p = equipped(inv, s); p && p.level < drops.level.max && inv.money >= upgradeCost(p);) upgrade(inv, p, g.rng);
    applyLoadout(g);
    return TRIP;
  });
  return `## ${who} ${mapDef(map).name}　${minutes}分、大破${h.downs}回、いちばん高い当たり値${Math.round(best * 100)}%\n| 時間 | Lv | ${magic ? '魔導力' : '火力'} | 耐久 | 右腕 | 強化の平均 | 当たり値の平均 | 性能の倍率の平均 | 拾った部品 | うち+30%以上 | 稼ぎ |\n|${' --- |'.repeat(11)}\n${rows.join('\n')}\n倒した敵：${Object.entries(h.kills).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, n]) => `${enemyDef({ type: t as never }).name}${n}`).join('、')}\n`;
}

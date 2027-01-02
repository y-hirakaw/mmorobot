import { enemyDef, foeKey, rankOf, type Enemy, type EnemyType, type KinId, type PartId, type Power, type RankId } from './enemy';
import type { ChipId, Inventory, ItemId } from './inventory';
import maps from '../data/maps';
import drops from '../data/drops.json';
import { spoilsOf, tornBonus, type Source, type Spoil } from './loot';
import { formsOf, mapDef, sameDungeon, type MapId } from './world';

/** 地図の手帳。試しの土地は載せない。どの土地に何がいて、何を落とすか。落とす物は、その敵を1回倒すと分かる */
export const LANDS = (Object.keys(maps) as MapId[]).filter((id) => formsOf(id).some((d) => d.groups.length > 0) && !mapDef(id).trial);

/** 全体の地図の印。ダンジョンは、つながった部屋を1つの印にまとめる */
export const AREAS = (Object.keys(maps) as MapId[]).flatMap((id) => {
  const { chart, dungeon } = mapDef(id);
  return chart ? [{ id, x: chart[0], y: chart[1], lands: dungeon ? LANDS.filter((k) => mapDef(k).dungeon === dungeon) : LANDS.filter((k) => k === id) }] : [];
});
export const areaOf = (map: MapId) => AREAS.find((a) => a.id === map || a.lands.includes(map));
/** 印どうしをつなぐ道。移動ポイントから作る */
export const ROADS = AREAS.flatMap((a) => mapDef(a.id).portals.flatMap((p) => {
  const b = areaOf(p.to);
  return b && AREAS.indexOf(b) > AREAS.indexOf(a) ? [[a, b] as const] : [];
}));

export interface Foe { type: EnemyType; /** その土地での姿と階級。名前と落とし物が変わる */ power: Power; count: number; spots: { x: number; z: number }[]; /** ダンジョンの主 */ once: boolean }
type Group = ReturnType<typeof mapDef>['groups'][number];
/** 群れの i 体めの階級 */
export const rankAt = (g: Pick<Group, 'leader' | 'elite'>, i: number): RankId | undefined => {
  const lead = g.leader ? 1 : 0;
  return i < lead ? 'leader' : i < lead + (g.elite ?? 0) ? 'elite' : undefined;
};
/** いま居るダンジョンの土地なら、その形。外から見ている間は、次にどの形になるか分からないので無い */
export const patternAt = (inv: Pick<Inventory, 'place'>, map: MapId) => (sameDungeon(map, inv.place.map) ? inv.place.pattern : undefined);
/**
 * その土地にいる敵。弱い順にまとめる。階級ごとに分ける。母工廠などが送り出す仲間は、数に入れず種類だけ載せる。
 * pattern を渡さなければ、すべての形を合わせる。同時には出ないので、数は足さず、いちばん多い形の数にする
 */
export function foesIn(map: MapId, pattern?: string): Foe[] {
  const out = new Map<string, Foe>();
  const { kin, power: { grade }, heat } = mapDef(map);
  const at = (type: EnemyType, rank?: RankId) => {
    const power: Power = { hp: 1, damage: 1, grade, land: map, ...(kin ? { kin } : {}), ...(rank ? { rank } : {}) };
    const key = foeKey({ type, power });
    if (!out.has(key)) out.set(key, { type, power, count: 0, spots: [], once: false });
    return out.get(key)!;
  };
  for (const { groups } of pattern ? [mapDef(map, pattern)] : formsOf(map)) {
    const here = new Map<Foe, number>();
    for (const g of groups) {
      // 熱に呼ばれて組み上がる敵は、決まった場所も数も無い（W49）
      if (heat && !g.stay && groups.some((k) => k.stay)) continue;
      for (let i = 0; i < g.count; i++) {
        const f = at(g.type as EnemyType, rankAt(g, i));
        here.set(f, (here.get(f) ?? 0) + 1);
        if (!f.spots.some((s) => s.x === g.x && s.z === g.z)) f.spots.push({ x: g.x, z: g.z });
        f.once ||= !!g.once;
      }
      if (g.brood) at(g.brood.type as EnemyType);
    }
    for (const [f, n] of here) f.count = Math.max(f.count, n);
  }
  // 型の弱い順。同じ型は、ふつう、精鋭、リーダーと続ける
  return [...out.values()].sort((a, b) => enemyDef(a).exp - enemyDef(b).exp || (a.type < b.type ? -1 : a.type > b.type ? 1 : 0) || (rankOf(a)?.might ?? 0) - (rankOf(b)?.might ?? 0));
}

type Who = { type: EnemyType; power?: Power };
/** 胴のほかに、もげる部位の数 */
const tearable = (type: EnemyType) => Object.keys(enemyDef({ type }).parts).length - 1;
/** 部位を torn か所もいでから倒したとき、決まった1つの装備が落ちる確率。loot.ts の引き方と同じで、100%を超えた分は、もう1回引く */
function chanceOf(s: Spoil, torn: number): number {
  const all = s.rate * tornBonus(torn);
  const whole = Math.floor(all + 1e-9);
  return 1 - (1 - 1 / s.items.length) ** whole * (1 - (all - whole) / s.items.length);
}

export interface Drop { item: ItemId; rate: number; /** 部位を全部もいでから倒したときの確率 */ top: number; /** もぐと落ちる部位。無ければ、倒したときに落ちる */ part?: PartId; from: Source; /** 強さの分類で、落とし始める段 */ might?: number; /** その土地の姿をした敵なら、型によらず落とす */ kin?: KinId }
/** 落とす装備と、その確率。倒したときの分は、何ももがずに倒したときの値 */
export function dropsOf(e: Who): Drop[] {
  const d = enemyDef(e).drops;
  return [
    ...(d.partRate > 0 ? (Object.entries(d.parts) as [PartId, ItemId][]).map(([part, item]) => ({ item, rate: d.partRate, top: d.partRate, part, from: 'type' as const })) : []),
    ...spoilsOf(e).flatMap((s) => s.items.map((item) => ({ item, rate: chanceOf(s, 0), top: chanceOf(s, tearable(e.type)), from: s.from, might: s.might, kin: s.kin }))),
  ];
}
export const chipsOf = (type: EnemyType): { chip: ChipId; rate: number }[] => {
  const { chips } = enemyDef({ type }).drops;
  return chips.map((chip) => ({ chip, rate: drops.chipRate / chips.length }));
};

export const isBeaten = (inv: Pick<Inventory, 'beaten'>, e: Who) => inv.beaten.includes(foeKey(e));
/** 倒した敵を手帳に載せる。土地の姿や階級が違えば、別の敵として載る。初めてなら true */
export function recordFoe(inv: Pick<Inventory, 'beaten'>, e: Who): boolean {
  if (isBeaten(inv, e)) return false;
  inv.beaten.push(foeKey(e));
  return true;
}

/** その土地で、ほしい物を落とすと分かっている敵の名札。同じ名札の敵でも、落とす土地と落とさない土地がある。どの敵も落とす物には、印を付けない */
export const holders = (inv: Pick<Inventory, 'beaten' | 'want'>, map: MapId): string[] => [...new Set(chances(inv).filter((c) => c.lands.some((l) => l.id === map)).map((c) => foeKey(c)))];
/** ほしい物の狙い先。どの敵を、どこで倒すと、どれだけ出るか。出やすい順 */
export interface Chance extends Drop { type: EnemyType; power: Power; lands: { id: MapId; count: number }[]; /** ダンジョンの主 */ once: boolean; /** 倒してから、代わりが来るまでの秒数 */ respawn: number }
export function chances(inv: Pick<Inventory, 'beaten' | 'want'>): Chance[] {
  if (!inv.want) return [];
  const out = new Map<string, Chance>();
  for (const id of LANDS) for (const f of foesIn(id)) {
    if (!isBeaten(inv, f)) continue;
    for (const d of dropsOf(f)) {
      if (d.item !== inv.want || d.from === 'common') continue;
      // 同じ敵でも、強い土地でしか落とさない物がある
      const key = `${foeKey(f)}|${d.from}|${d.part ?? ''}|${d.rate}`;
      const c = out.get(key) ?? { ...d, type: f.type, power: f.power, lands: [], once: false, respawn: enemyDef(f).respawn };
      c.lands.push({ id, count: f.count });
      c.once ||= f.once;
      out.set(key, c);
    }
  }
  return [...out.values()].sort((a, b) => b.top - a.top || b.rate - a.rate);
}
/** ほしい物を持っている敵なら、印を付ける部位。もう壊れた部位には付けない。倒したときに落ちる物は胴に付ける */
export function wantedPart(inv: Pick<Inventory, 'beaten' | 'want'>, e: Enemy): PartId | null {
  if (!inv.want || e.mode === 'dead' || e.arrive > 0 || !isBeaten(inv, e)) return null;
  const hit = dropsOf(e).filter((d) => d.item === inv.want && d.from !== 'common');
  const torn = hit.find((d) => d.part && e.parts[d.part] > 0);
  return torn ? torn.part! : hit.some((d) => !d.part) ? 'core' : null;
}
/** ほしい物に選ぶ。同じ物をもう一度選ぶと外す */
export function setWant(inv: Pick<Inventory, 'want'>, item: ItemId | null) {
  inv.want = inv.want === item ? null : item;
}

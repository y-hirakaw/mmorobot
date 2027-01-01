import { ENEMY_TYPES, enemyDef, type Enemy, type EnemyType, type PartId, type Power } from './enemy';
import type { ChipId, Inventory, ItemId } from './inventory';
import maps from '../data/maps.json';
import drops from '../data/drops.json';
import { tornBonus } from './loot';
import { mapDef, type MapId } from './world';

/** 地図の手帳。試しの土地は載せない。どの土地に何がいて、何を落とすか。落とす物は、その敵を1回倒すと分かる */
export const LANDS = (Object.keys(maps) as MapId[]).filter((id) => mapDef(id).groups.length > 0 && !mapDef(id).trial);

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

export interface Foe { type: EnemyType; /** その土地での姿。名前に出る */ power?: Power; count: number; spots: { x: number; z: number }[]; /** ダンジョンの主 */ once: boolean }
/** その土地にいる敵。出てくる順にまとめる。母工廠などが送り出す仲間は、数に入れず種類だけ載せる */
export function foesIn(map: MapId): Foe[] {
  const out = new Map<EnemyType, Foe>();
  const of = mapDef(map).kin;
  const at = (type: EnemyType) => {
    if (!out.has(type)) out.set(type, { type, power: of ? { hp: 1, damage: 1, kin: of } : undefined, count: 0, spots: [], once: false });
    return out.get(type)!;
  };
  for (const g of mapDef(map).groups) {
    const f = at(g.type as EnemyType);
    f.count += g.count;
    f.spots.push({ x: g.x, z: g.z });
    f.once ||= !!g.once;
    if (g.brood) at(g.brood.type as EnemyType);
  }
  return [...out.values()].sort((a, b) => enemyDef(a).exp - enemyDef(b).exp);
}

/** 胴のほかに、もげる部位の数 */
const tearable = (type: EnemyType) => Object.keys(enemyDef({ type }).parts).length - 1;
/** 部位を torn か所もいでから倒したとき、決まった1つの装備が落ちる確率。loot.ts の引き方と同じで、100%を超えた分は、もう1回引く */
function rareChance(type: EnemyType, torn: number): number {
  const { rare, rareRate } = enemyDef({ type }).drops;
  const all = rareRate * tornBonus(torn);
  const whole = Math.floor(all + 1e-9);
  return 1 - (1 - 1 / rare.length) ** whole * (1 - (all - whole) / rare.length);
}

export interface Drop { item: ItemId; rate: number; /** 部位を全部もいでから倒したときの確率 */ top: number; /** もぐと落ちる部位。無ければ、倒したときに落ちる */ part?: PartId }
/** 落とす装備と、その確率。倒したときの分は、何ももがずに倒したときの値 */
export function dropsOf(type: EnemyType): Drop[] {
  const d = enemyDef({ type }).drops;
  return [
    ...(d.partRate > 0 ? (Object.entries(d.parts) as [PartId, ItemId][]).map(([part, item]) => ({ item, rate: d.partRate, top: d.partRate, part })) : []),
    ...d.rare.map((item) => ({ item, rate: rareChance(type, 0), top: rareChance(type, tearable(type)) })),
  ];
}
export const chipsOf = (type: EnemyType): { chip: ChipId; rate: number }[] => {
  const { chips } = enemyDef({ type }).drops;
  return chips.map((chip) => ({ chip, rate: drops.chipRate / chips.length }));
};

export const isBeaten = (inv: Pick<Inventory, 'beaten'>, type: EnemyType) => inv.beaten.includes(type);
/** 倒した敵を手帳に載せる。初めてなら true */
export function recordFoe(inv: Pick<Inventory, 'beaten'>, type: EnemyType): boolean {
  if (isBeaten(inv, type)) return false;
  inv.beaten.push(type);
  return true;
}

/** ほしい物を落とすと分かっている敵 */
export const holders = (inv: Pick<Inventory, 'beaten' | 'want'>): EnemyType[] => (inv.want ? ENEMY_TYPES.filter((t) => isBeaten(inv, t) && dropsOf(t).some((d) => d.item === inv.want)) : []);
/** ほしい物の狙い先。どの敵を、どこで倒すと、どれだけ出るか。出やすい順 */
export interface Chance extends Drop { type: EnemyType; lands: { id: MapId; count: number }[]; /** ダンジョンの主 */ once: boolean; /** 倒してから、代わりが来るまでの秒数 */ respawn: number }
export function chances(inv: Pick<Inventory, 'beaten' | 'want'>): Chance[] {
  return holders(inv).flatMap((type) => {
    const spots = LANDS.flatMap((id) => foesIn(id).filter((f) => f.type === type).map((f) => ({ id, count: f.count, once: f.once })));
    return dropsOf(type).filter((d) => d.item === inv.want).map((d) => ({ ...d, type, lands: spots, once: spots.some((s) => s.once), respawn: enemyDef({ type }).respawn }));
  }).sort((a, b) => b.top - a.top || b.rate - a.rate);
}
/** ほしい物を持っている敵なら、印を付ける部位。もう壊れた部位には付けない。倒したときに落ちる物は胴に付ける */
export function wantedPart(inv: Pick<Inventory, 'beaten' | 'want'>, e: Enemy): PartId | null {
  if (!inv.want || e.mode === 'dead' || e.arrive > 0 || !isBeaten(inv, e.type)) return null;
  const hit = dropsOf(e.type).filter((d) => d.item === inv.want);
  const torn = hit.find((d) => d.part && e.parts[d.part] > 0);
  return torn ? torn.part! : hit.some((d) => !d.part) ? 'core' : null;
}
/** ほしい物に選ぶ。同じ物をもう一度選ぶと外す */
export function setWant(inv: Pick<Inventory, 'want'>, item: ItemId | null) {
  inv.want = inv.want === item ? null : item;
}

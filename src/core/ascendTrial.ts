import { noAbilities, type Abilities } from './abilities';
import { foesIn, LANDS } from './atlas';
import { ascend, LORDS } from './ascend';
import { nextExp, type ArtId, type PilotType } from './arts';
import { foeKey, type EnemyType } from './enemy';
import { DONE } from './guide';
import { PRESETS } from './human';
import { createInventory, dressUp, startBody, startPicks, type Inventory, type Picks } from './inventory';

/**
 * 上位タイプになる所の試しのページ（npm run build:ascend）の、途中の保存。本編と同じ街に立ち、同じ道筋で進む。
 * 保存の名前は mmorobot.ascend で、本編の保存は読まない、書かない
 */
export interface Sample { name: string; note: string; make: () => Inventory }

interface Grown { picks: Partial<Picks>; learned: Partial<Record<ArtId, number>>; set: ArtId[]; abilities: Partial<Abilities> }
const GROWN: Partial<Record<PilotType, Grown>> = {
  tuner: { picks: { armR: 'sword', armL: 'cannon' }, learned: { rush: 8, feather: 2, reachOut: 9, volley: 5, scan: 3, aimed: 4, strip: 3 }, set: ['rush', 'volley', 'scan', 'strip'], abilities: { handling: 46, sense: 30, tough: 32 } },
  gravity: { picks: { armR: 'wand', armL: 'conduit' }, learned: { pull: 2, lift: 6, press: 6, shards: 4, drop: 6, crushing: 2, starcore: 8 }, set: ['lift', 'press', 'shards', 'drop'], abilities: { magic: 50, sense: 20, tough: 38 } },
  thunder: { picks: { armR: 'wand', armL: 'conduit' }, learned: { bolt: 8, chain: 5, bind: 4, surge: 8, charge: 5 }, set: ['bolt', 'bind', 'surge', 'chain'], abilities: { magic: 50, sense: 20, tough: 38 } },
};

/** そのタイプの機体を、level まで育てた持ち物。downs は倒した主 */
function grown(type: PilotType, name: string, level: number, downs: EnemyType[], exp = 0): Inventory {
  const g = GROWN[type]!;
  const picks = { ...startPicks(), ...g.picks } as Picks;
  const inv = createInventory(startBody(), picks, type);
  dressUp(inv, inv.body, picks);
  for (const p of inv.parts) if (Object.values(inv.equip).includes(p.uid)) Object.assign(p, { level: 7, roll: 0.15 });
  // 点は35の分で割り振ってあるので、低いレベルでは同じ割合に減らす
  const share = Math.min(1, level / 35);
  const cut = <K extends string>(from: Partial<Record<K, number>>, least: number) => Object.fromEntries(Object.entries(from).map(([k, n]) => [k, Math.max(least, Math.floor((n as number) * share))]));
  Object.assign(inv.arts, { level, exp, learned: cut(g.learned, 1), set: [...g.set], abilities: { ...noAbilities(), ...cut(g.abilities, 0) } });
  const seen = LANDS.filter((m) => m !== 'still').flatMap((m) => foesIn(m)).filter((f) => !LORDS.includes(f.type) || downs.includes(f.type)).map((f) => foeKey(f));
  return Object.assign(inv, { created: true, guide: DONE, lapTold: true, story: 4, name, money: 60000, human: { ...PRESETS[type === 'tuner' ? 1 : 0] }, beaten: [...new Set(seen)], sites: ['waste', 'brine', 'yard'] as Inventory['sites'], place: { map: 'town' as const, at: [0, -26, Math.PI] } });
}
/** なったあと、level まで育った人 */
function risen(type: PilotType, name: string, level: number): Inventory {
  const inv = grown(type, name, 35, LORDS);
  ascend(inv);
  Object.assign(inv.arts, { level, exp: 0 });
  return inv;
}

/** レベル35で止まっている間に貯まった、2つ分の経験 */
const WAITED = nextExp(35) + nextExp(36) + 5000;
export const SAMPLES: Sample[] = [
  { name: 'シラベ　条件を満たした', note: 'レベル35、ボス3体。カナデになれる', make: () => grown('tuner', 'シオ', 35, LORDS, WAITED) },
  { name: 'ホシヨセ　条件を満たした', note: 'レベル35、ボス3体。ミカボシになれる', make: () => grown('gravity', 'ナギ', 35, LORDS, WAITED) },
  { name: 'シラベ　途中', note: 'レベル28、無人工廠のボスだけ倒した', make: () => grown('tuner', 'シオ', 28, ['kiln']) },
  { name: 'ホシヨセ　あとボスが1体', note: 'レベル35。経験が貯まっている', make: () => grown('gravity', 'ナギ', 35, ['kiln', 'bailer'], WAITED) },
  { name: 'イナズマ　条件を満たした', note: '上位タイプが、まだ無い', make: () => grown('thunder', 'ライ', 35, LORDS) },
  { name: 'カナデ　レベル50', note: 'なったあと。点は、まだ振っていない', make: () => risen('tuner', 'シオ', 50) },
  { name: 'ミカボシ　レベル50', note: 'なったあと。点は、まだ振っていない', make: () => risen('gravity', 'ナギ', 50) },
];

import { readdirSync, readFileSync } from 'node:fs';

/** その土地に置く群れのすべて。ダンジョンの形ごとの物も入れる */
export const groupsOf = (m) => [...m.groups, ...Object.values(m.patterns ?? {}).flatMap((p) => p.groups ?? [])];

const DIR = new URL('../src/data/maps/', import.meta.url);
/** 土地をすべて読む。order の順、同じなら名前の順 */
export const readMaps = () => Object.fromEntries(readdirSync(DIR).filter((f) => f.endsWith('.json'))
  .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))])
  .sort(([a, x], [b, y]) => x.order - y.order || (a < b ? -1 : 1)));

import { upperDef, type ArtId } from '../../src/core/arts';
import { enemyDef, type EnemyType } from '../../src/core/enemy';
import kanade from '../../src/data/kanade.json';
import mikaboshi from '../../src/data/mikaboshi.json';
import { foesIn } from '../../src/core/atlas';
import { mapDef, type MapId } from '../../src/core/world';
import { CASTERS, duel, hunt, STAR_GAZER, type Build } from './bot';

const LANDS: MapId[] = ['waste', 'valley', 'graveyard', 'brine', 'yard', 'still'];
const pick = ({ armR, armL }: { armR: string; armL: string }) => ({ armR, armL }) as Build['picks'];
const upper = (id: 'kanade' | 'mikaboshi', level: number): Build => id === 'kanade'
  ? { name: `${upperDef(id).name} Lv${level}`, trial: id, picks: pick(kanade.trial.arms[0]), type: 'tuner', level }
  : { name: `${upperDef(id).name} Lv${level}`, trial: id, picks: pick(mikaboshi.trial.arms[0]), set: mikaboshi.trial.sets[0].set as ArtId[], type: 'gravity', level };
const WHO: Build[] = [CASTERS.find((b) => b.like === 'later')!, STAR_GAZER, ...[36, 40, 55, 70].flatMap((n) => [upper('kanade', n), upper('mikaboshi', n)]), ...[40, 55, 70].flatMap((n) => [upper('kanade', n), upper('mikaboshi', n)].map((b) => ({ ...b, name: `${b.name} 装備+7`, forged: 7 })))];
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
const table = (rows: string[][]) => [rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((r) => `| ${r.join(' | ')} |`).join('\n');
const mean = (a: number[]) => a.reduce((n, v) => n + v, 0) / a.length;

/** 本編の土地で狩り続けた時の、1分ごとの経験、倒した数、やられた回数 */
export function farm(want: string, lands: string[], minutes = 6, seeds = 3): string {
  const list = LANDS.filter((m) => !lands.length || lands.includes(m));
  return table([['乗り手', ...list.map((m) => mapDef(m).name)], ...WHO.filter((b) => b.name.includes(want)).map((b) => [b.name, ...list.map((m) => {
    const runs = Array.from({ length: seeds }, (_, i) => hunt(b, m, minutes, i + 1));
    return `毎分${Math.round(mean(runs.map((h) => h.exp)) / minutes).toLocaleString('ja-JP')} ${Math.round(mean(runs.map((h) => Object.values(h.kills).reduce((n, v) => n + v, 0))))}体 大破${mean(runs.map((h) => h.downs)).toFixed(1)}`;
  })])]);
}
/** 土地の多数派と1体で向き合った時の、倒すまでの秒数、勝率、被害。土地の強さのまま */
export function face(want: string, lands: string[], runs = 9): string {
  const foes = LANDS.filter((m) => !lands.length || lands.includes(m)).flatMap((m) => {
    const all = foesIn(m).filter((f) => !f.power.rank && f.count > 0);
    const most = all.reduce((a, b) => (b.count > a.count ? b : a));
    const big = all[all.length - 1];
    return [...new Set([most.type, big.type])].map((t): [EnemyType, MapId] => [t, m]);
  });
  return table([['乗り手', ...foes.map(([t, m]) => `${mapDef(m).name} ${enemyDef({ type: t }).name}`)], ...WHO.filter((b) => b.name.includes(want)).map((b) => [b.name, ...foes.map(([t, m]) => {
    const list = Array.from({ length: runs }, (_, i) => duel(b, t, m, 1, i + 1, true, 120));
    const won = list.filter((k) => k.won);
    return `${won.length ? `${mid(won.map((k) => k.time)).toFixed(1)}秒` : '-'} 勝${Math.round((won.length / runs) * 100)}% 被害${Math.round(mid(list.map((k) => k.hurt)))}`;
  })])]);
}

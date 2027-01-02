import { enemyDef, type EnemyType } from '../../src/core/enemy';
import kanade from '../../src/data/kanade.json';
import mikaboshi from '../../src/data/mikaboshi.json';
import type { ArtId } from '../../src/core/arts';
import type { MapId } from '../../src/core/world';
import { CASTERS, duel, STAR_GAZER, type Build } from './bot';

const picks = (a: { armR: string; armL: string }) => ({ armR: a.armR, armL: a.armL }) as Build['picks'];
const grown = [...CASTERS.filter((b) => b.like), STAR_GAZER];
const play = kanade.trial.arms.map((a): Build => ({ name: `カナデ Lv40・${a.name}`, trial: 'kanade', picks: picks(a), type: 'tuner' }));
const [staff] = mikaboshi.trial.arms;
const star = mikaboshi.trial.sets.map((s): Build => ({ name: `ミカボシ Lv40・${s.name}`, trial: 'mikaboshi', picks: picks(staff), set: s.set as ArtId[], type: 'gravity' }));
const press: Build = { ...star[0], name: 'ミカボシ・圧縮だけ', set: ['compress'] };
/** 敵、土地、数、試しのページの強さにするか */
const FOES: [EnemyType, MapId, number][] = [['halfling', 'yard', 6], ['howitzer', 'yard', 1], ['graft', 'yard', 1], ['warden', 'yard', 2], ['gauger', 'proof', 1], ['colossus', 'yard', 1]];
/** 大きい敵は、もとの耐久が高いので、硬さの倍率を下げて置く */
const BIG = { hp: 3, damage: 1.2 };
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** 1組ずつの勝率、倒すまでの秒数と被害の中央の値 */
export function compare(runs: number, want: string): string {
  const rows = [['乗り手', ...FOES.map(([t, , n]) => `${enemyDef({ type: t }).name}${n > 1 ? ` ×${n}` : ''}`)]];
  rows.push(rows[0].map(() => '---'));
  const all: [Build, boolean][] = [...[...grown, ...play, ...star, press].map((b): [Build, boolean] => [b, true]), [{ ...play[0], name: 'カナデ・スキル無し' }, false], [{ ...star[0], name: 'ミカボシ・スキル無し' }, false]];
  for (const [b, arts] of all.filter(([b]) => b.name.includes(want))) {
    rows.push([b.name, ...FOES.map(([t, map, n]) => {
      const power = t === 'gauger' ? undefined : { ...kanade.trial.power, ...(t === 'colossus' ? BIG : {}), ...(t === 'halfling' ? { make: { fit: 3 } } : {}) };
      const list = Array.from({ length: runs }, (_, i) => duel(b, t, map, n, i + 1, arts, 180, power));
      const won = list.filter((k) => k.won);
      return `${won.length ? `${mid(won.map((k) => k.time)).toFixed(1)}秒` : '-'} 勝${Math.round((won.length / runs) * 100)}% 被害${Math.round(mid(list.map((k) => k.hurt)))}`;
    })]);
  }
  return rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
}

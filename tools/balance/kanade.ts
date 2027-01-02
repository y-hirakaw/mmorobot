import { enemyDef, type EnemyType } from '../../src/core/enemy';
import cfg from '../../src/data/kanade.json';
import type { MapId } from '../../src/core/world';
import { CASTERS, duel, type Build } from './bot';

const grown = CASTERS.filter((b) => b.like);
const armed = cfg.trial.arms.map((a): Build => ({ name: `カナデ Lv40・${a.name}`, kanade: true, picks: { armR: a.armR, armL: a.armL } as Build['picks'], type: 'tuner' }));
const FOES: [EnemyType, MapId, number][] = [['halfling', 'yard', 6], ['howitzer', 'yard', 1], ['graft', 'yard', 1], ['warden', 'yard', 2], ['gauger', 'proof', 1]];
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** 1組ずつの勝率、倒すまでの秒数と被害の中央の値。fight は、スキルを使わない時も見る */
export function compare(runs: number): string {
  const rows = [['乗り手', ...FOES.map(([t, , n]) => `${enemyDef({ type: t }).name}${n > 1 ? ` ×${n}` : ''}`)]];
  rows.push(rows[0].map(() => '---'));
  for (const [b, arts] of [...[...grown, ...armed].map((b) => [b, true] as const), [{ ...armed[0], name: 'カナデ・スキル無し' }, false] as const]) {
    rows.push([b.name, ...FOES.map(([t, map, n]) => {
      const list = Array.from({ length: runs }, (_, i) => duel(b, t, map, n, i + 1, arts, 180, t === 'gauger' ? undefined : { ...cfg.trial.power, ...(t === 'halfling' ? { make: { fit: 3 } } : {}) }));
      const won = list.filter((k) => k.won);
      return `${won.length ? `${mid(won.map((k) => k.time)).toFixed(1)}秒` : '-'} 勝${Math.round((won.length / runs) * 100)}% 被害${Math.round(mid(list.map((k) => k.hurt)))}`;
    })]);
  }
  return rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
}

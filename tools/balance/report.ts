import { ENEMY_TYPES, enemyDef, type EnemyType } from '../../src/core/enemy';
import { itemDef, type ItemId } from '../../src/core/inventory';
import { currency } from '../../src/core/materials';
import { mapDef, type MapId } from '../../src/core/world';
import { BUILDS, CASTERS, duel, hunt, type Build } from './bot';

export const TYPES = ENEMY_TYPES;
const HUNT: MapId[] = ['waste', 'valley', 'graveyard'];
/** 1回に相手をする数。群れだけまとめて出す */
const size = (t: EnemyType) => (enemyDef({ type: t }).scale < 0.6 ? 6 : 1);
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

export interface Cell { win: number; time: number | null; hurt: number }
export function cell(build: Build, type: EnemyType, map: MapId, arts: boolean, runs: number): Cell {
  const list = Array.from({ length: runs }, (_, i) => duel(build, type, map, size(type), i + 1, arts));
  const won = list.filter((k) => k.won);
  return { win: won.length / runs, time: won.length ? Math.round(median(won.map((k) => k.time)) * 10) / 10 : null, hurt: Math.round(median(list.map((k) => k.hurt))) };
}
/** テストで見張る数字。初期装備で、錆の荒野の敵と戦った結果 */
export const watch = (runs = 15) => Object.fromEntries(TYPES.map((t) => [t, cell(BUILDS[0], t, 'waste', false, runs)]));

const name = (t: EnemyType) => `${enemyDef({ type: t }).name}${size(t) > 1 ? ` ×${size(t)}` : ''}`;
const show = (c: Cell) => (c.time === null ? '勝てない' : `${c.time}秒${c.win < 1 ? `（勝率${Math.round(c.win * 100)}%）` : ''}<br>被害 ${c.hurt}`);
const table = (head: string[], rows: string[][]) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');

/** 強さと稼ぎの一覧（Markdown） */
export function report(runs: number, minutes: number): string {
  const out = ['# 強さと稼ぎの目安', '', '`npm run balance` が作る表です。手で書き換えないでください。', '',
    '画面なしで戦う単純な乗り手（`tools/balance/bot.ts`）の結果です。人の上手さや気持ちよさは表しません。数値を変える前と後を比べるのに使います。',
    '倒すまでの時間は55m離れた所から数え、被害は受けたダメージの合計です。どちらも中央の値です。強化やチップはなし。'];
  for (const arts of [false, true]) {
    out.push('', `## 錆の荒野の敵：${arts ? 'スキルも使う（衝天で浮かせ、重圧で落とす）' : '武器だけ'}`, '');
    out.push(table(['装備', ...TYPES.map(name)], BUILDS.map((b) => [b.name, ...TYPES.map((t) => show(cell(b, t, 'waste', arts, runs)))])));
  }
  out.push('', '## 錆の荒野の敵：杖や炎と氷で、スキルを使って戦う', '');
  out.push(table(['装備', ...TYPES.map(name)], CASTERS.map((b) => [b.name, ...TYPES.map((t) => show(cell(b, t, 'waste', true, runs)))])));
  out.push('', '## 場所ごとの違い：初期の装備、武器だけ', '');
  out.push(table(['場所', ...TYPES.map(name)], HUNT.map((m) => [mapDef(m).name, ...TYPES.map((t) => show(cell(BUILDS[0], t, m, false, runs)))])));

  out.push('', `## ${minutes}分狩ったとき`, '', '一撃でやられる相手は避けます。持ち帰る往復の時間は含みません。やられたら40秒で戻るとしています。', '');
  const rows = HUNT.flatMap((m) => [BUILDS[0], BUILDS[4]].map((b) => {
    const list = Array.from({ length: 4 }, (_, i) => hunt(b, m, minutes, i + 1));
    const avg = (f: (h: (typeof list)[0]) => number) => list.reduce((v, h) => v + f(h), 0) / list.length;
    const sum = (r: Record<string, number>) => Object.values(r).reduce((a, n) => a + n, 0);
    return [mapDef(m).name, b.name, avg((h) => sum(h.kills)).toFixed(0), avg((h) => h.downs).toFixed(1), avg((h) => sum(h.parts)).toFixed(1), avg((h) => h.chips).toFixed(1), `${Math.round(avg((h) => h.mats) / 100) * 100} ${currency}`, `${Math.round(avg((h) => h.sell) / 100) * 100} ${currency}`];
  }));
  out.push(table(['場所', '装備', '倒した数', 'やられた回数', '部品', 'ICチップ', '素材の売値', '部品の売値'], rows));

  out.push('', '## 装備が出るまで', '', '倒す数の平均です。部位から出る物は、その部位を必ずもいだときの数です。', '');
  const ways = new Map<ItemId, string[]>();
  const add = (i: string, text: string) => ways.set(i as ItemId, [...(ways.get(i as ItemId) ?? []), text]);
  for (const t of TYPES) {
    const d = enemyDef({ type: t }).drops;
    for (const [part, i] of Object.entries(d.parts)) add(i, `${enemyDef({ type: t }).name}の${enemyDef({ type: t }).parts[part as 'armR']!.label} ${Math.round(1 / d.partRate)}体`);
    for (const i of d.rare) add(i, `${enemyDef({ type: t }).name} ${Math.round(d.rare.length / d.rareRate)}体`);
  }
  out.push(table(['装備', '落とす敵と、倒す数の平均'], [...ways].map(([i, w]) => [itemDef(i).name, w.join('、')])));
  return `${out.join('\n')}\n`;
}

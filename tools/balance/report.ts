import { ENEMY_TYPES, enemyDef, type EnemyType } from '../../src/core/enemy';
import { itemDef, type ItemId } from '../../src/core/inventory';
import { currency } from '../../src/core/materials';
import { mapDef, type MapId } from '../../src/core/world';
import { BUILDS, CASTERS, duel, hunt, type Build } from './bot';

/** 話の中だけに出る敵は、決まった時間で終わるので比べない */
export const TYPES = ENEMY_TYPES.filter((t) => !enemyDef({ type: t }).story) as Exclude<EnemyType, 'rival' | 'hinano'>[];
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

/**
 * 表に要る計算を1件ずつに分けた物。run.mjs が手分けして計算し、答えを solved に入れてから report を呼ぶ。
 * 名前は「duel|装備|敵|土地|スキルを使うか」か「hunt|装備|土地|乱数の種」
 */
const ALL = [...BUILDS, ...CASTERS];
const key = (b: Build, t: EnemyType, map: MapId, arts: boolean) => `duel|${b.name}|${t}|${map}|${arts ? 1 : 0}`;
const huntKey = (b: Build, map: MapId, seed: number) => `hunt|${b.name}|${map}|${seed}`;
const HUNTERS = [BUILDS[0], BUILDS[4]];
const SEEDS = [1, 2, 3, 4];
const solved = new Map<string, unknown>();
export const solve = (id: string, runs: number, minutes: number): unknown => {
  const [kind, name, a, b, c] = id.split('|');
  const build = ALL.find((k) => k.name === name)!;
  return kind === 'hunt' ? hunt(build, a as MapId, minutes, Number(b)) : cell(build, a as EnemyType, b as MapId, c === '1', runs);
};
export const put = (id: string, value: unknown) => void solved.set(id, value);
/** 表に要る計算の一覧。only を渡すと、その敵の分だけ。重い物から並べる */
export const jobs = (only: string[] = []): string[] => {
  const types = TYPES.filter((t) => !only.length || only.includes(t));
  return [...new Set([
    ...(only.length ? [] : HUNT.flatMap((m) => HUNTERS.flatMap((b) => SEEDS.map((n) => huntKey(b, m, n))))),
    ...types.flatMap((t) => [...[false, true].flatMap((arts) => BUILDS.map((b) => key(b, t, 'waste', arts))), ...CASTERS.map((b) => key(b, t, 'waste', true)), ...HUNT.map((m) => key(BUILDS[0], t, m, false))]),
  ])];
};
/** 指定した敵だけの速報。ファイルには書かない */
export const brief = (only: string[]) => TYPES.filter((t) => only.includes(t)).map((t) => {
  const line = (b: Build, map: MapId, arts: boolean) => `  ${b.name.padEnd(14, '　')}${show(solved.get(key(b, t, map, arts)) as Cell).replace('<br>', '、')}`;
  return [`■ ${name(t)}`, ' 武器だけ', ...BUILDS.map((b) => line(b, 'waste', false)), ' スキルも使う', ...ALL.map((b) => line(b, 'waste', true)), ...HUNT.map((m) => ` ${mapDef(m).name}で初期装備：${show(solved.get(key(BUILDS[0], t, m, false)) as Cell).replace('<br>', '、')}`)].join('\n');
}).join('\n\n');
/** テストで見張る数字を、計算済みの答えから取り出す */
export const watched = () => Object.fromEntries(TYPES.map((t) => [t, solved.get(key(BUILDS[0], t, 'waste', false))]));

/** 強さと稼ぎの一覧（Markdown）。先に jobs の答えを put しておく */
export function report(minutes: number): string {
  const cellOf = (b: Build, t: EnemyType, m: MapId, arts: boolean) => solved.get(key(b, t, m, arts)) as Cell;
  const out = ['# 強さと稼ぎの目安', '', '`npm run balance` が作る表です。手で書き換えないでください。', '',
    '画面なしで戦う単純な乗り手（`tools/balance/bot.ts`）の結果です。人の上手さや気持ちよさは表しません。数値を変える前と後を比べるのに使います。',
    '倒すまでの時間は55m離れた所から数え、被害は受けたダメージの合計です。どちらも中央の値です。強化やチップはなし。','ダンジョンの主だけは、いつもその部屋で、連れも一緒に戦わせた値です。土地を変えても同じ数字になります。'];
  for (const arts of [false, true]) {
    out.push('', `## 錆の荒野の敵：${arts ? 'スキルも使う（衝天で浮かせ、重圧で落とす）' : '武器だけ'}`, '');
    out.push(table(['装備', ...TYPES.map(name)], BUILDS.map((b) => [b.name, ...TYPES.map((t) => show(cellOf(b, t, 'waste', arts)))])));
  }
  out.push('', '## 錆の荒野の敵：杖やユラギで、スキルを使って戦う', '');
  out.push(table(['装備', ...TYPES.map(name)], CASTERS.map((b) => [b.name, ...TYPES.map((t) => show(cellOf(b, t, 'waste', true)))])));
  out.push('', '## 場所ごとの違い：初期の装備、武器だけ', '');
  out.push(table(['場所', ...TYPES.map(name)], HUNT.map((m) => [mapDef(m).name, ...TYPES.map((t) => show(cellOf(BUILDS[0], t, m, false)))])));

  out.push('', `## ${minutes}分狩ったとき`, '', '一撃でやられる相手は避けます。持ち帰る往復の時間は含みません。やられたら40秒で戻るとしています。', '');
  const rows = HUNT.flatMap((m) => HUNTERS.map((b) => {
    const list = SEEDS.map((n) => solved.get(huntKey(b, m, n)) as ReturnType<typeof hunt>);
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

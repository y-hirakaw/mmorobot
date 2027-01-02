import type { Kind } from '../../src/core/arts';
import { ENEMIES, ENEMY_TYPES, enemyDef, type EnemyType } from '../../src/core/enemy';
import { applyLoadout } from '../../src/core/game';
import { mapDef, type MapId } from '../../src/core/world';
import { hunt } from './bot';
import { AIMS, CHANGES, killId, put as save, rateId, solve as base, type Kill, type Rate } from './rates';
import { grownUp, nameOf, stagesOf, type Change } from './grown';

/**
 * 数値を変えたらどうなるかの試算。本編の数値は変えず、ここで差し替えて測る。結果は画面に出すだけで、案は docs/memo/dps.md に写す。
 * 決まって数値を入れたら、ここの古い案は消す
 */
const TRIES: Record<string, Change> = {
  武器: { kit: 'full' },
  '武器と当たり値60%': { kit: 'full', roll: 0.6 },
  'チップ11枚': { chips: 11 },
  '強化+15': { forged: 15 },
  '当たり値100%': { roll: 1 },
  '腕の段+25%': { arm: 1.25 },
  '腕の段+50%': { arm: 1.5 },
  '同じチップは2枚めから半分': { again: 0.5 },
  '研ぎだけ11枚': { chip: 'edge' },
  '重力だけ11枚': { chip: 'gravity' },
  '腕+50%とチップ半分': { arm: 1.5, again: 0.5 },
};
Object.assign(CHANGES, TRIES);
const UP: Kind[] = ['kanade', 'mikaboshi'];
const at = (k: Kind, id: string) => stagesOf(k).find((s) => s.id === id)!;
/** 伸びの内訳。なったばかりから、1つずつ足す */
const PARTS = ['', '武器', '武器と当たり値60%', 'チップ11枚'];
const ROOF = ['', '強化+15', '当たり値100%', '腕の段+25%', '腕の段+50%', '同じチップは2枚めから半分', '腕+50%とチップ半分'];
const only = (k: Kind) => (k === 'mikaboshi' ? '重力だけ11枚' : '研ぎだけ11枚');
/** 土地の硬さ、攻撃の倍率 */
const HARD = ['1,1', '4,2', '8,3', '16,4'];
const FOES: [EnemyType, MapId][] = [['halfling', 'yard'], ['graft', 'yard'], ['colossus', 'yard'], ['gauger', 'proof'], ['leveler', 'still']];
const LEVELS = ['c', 'd', 'e', 'f'];
const SEEDS = [1, 2];
const MINUTES = 6;
const huntId = (k: Kind, s: string, map: MapId, hard: string, seed: number) => `hunt|${k}/${s}|${map}|${hard}|${seed}`;

/** 推しの案「深い段」。土地は硬さ4倍、攻撃2倍。体の大きさごとに、さらに硬さを掛ける */
const DEEP = { base: [4, 2], size: { tiny: 1, small: 2, medium: 6, large: 1 } } as const;
const deepOf = (t: EnemyType) => `${DEEP.base[0] * DEEP.size[ENEMIES[t].size]},${DEEP.base[1]}`;
const DEEP_FOES: [EnemyType, MapId][] = [['halfling', 'yard'], ['graft', 'yard'], ['warden', 'yard'], ['colossus', 'yard'], ['gauger', 'proof']];
const EDGE = ['', '腕の段+25%'];

interface Farm { kills: number; exp: number; chips: number; parts: number; downs: number }
function farm(k: Kind, sid: string, map: MapId, hard: string, seed: number): Farm {
  const power = mapDef(map).power;
  const was = { ...power };
  const deep = hard === 'deep';
  const [hp, damage] = deep ? DEEP.base : hard.split(',').map(Number);
  const parts = ENEMY_TYPES.flatMap((t) => Object.values(ENEMIES[t].parts).map((q) => ({ q, hp: q.hp, k: DEEP.size[ENEMIES[t].size] })));
  if (deep) for (const { q, k } of parts) q.hp *= k;
  Object.assign(power, { hp: was.hp * hp, damage: was.damage * damage, exp: was.exp ?? was.hp });
  let dressed = false;
  try {
    const h = hunt({ name: k, trial: k as 'kanade' | 'mikaboshi', picks: k === 'kanade' ? { armR: 'sword', armL: 'cannon' } : { armR: 'wand', armL: 'conduit' } }, map, MINUTES, seed, true, (g) => {
      if (!dressed) {
        const { parts, equip, arts } = grownUp(k, at(k, sid));
        Object.assign(g.inv, { parts, equip, arts });
        applyLoadout(g);
        g.player.hp = g.player.maxHp;
        dressed = true;
      }
      g.inv.cargo = { mats: {}, parts: [], chips: [], supplies: {}, hand: null };
      return 0;
    });
    const sum = (r: Record<string, number>) => Object.values(r).reduce((a, n) => a + n, 0);
    return { kills: sum(h.kills), exp: h.exp, chips: h.chips, parts: sum(h.parts), downs: h.downs };
  } finally {
    Object.assign(power, was);
    for (const { q, hp: h } of parts) q.hp = h;
  }
}
export const solve = (id: string) => {
  const [kind, who, a, b, c] = id.split('|');
  if (kind !== 'hunt') return base(id);
  const [k, s] = who.split('/');
  return farm(k as Kind, s, a as MapId, b, Number(c));
};
const [one, , boss] = AIMS;
const rateOn = (k: Kind, s: string, change: string, aim: (typeof AIMS)[number] = one) => rateId(k, at(k, s), aim, true, change);
export const jobs = () => [...new Set(UP.flatMap((k) => [
  ...PARTS.map((c) => rateOn(k, 'c', c)), rateOn(k, 'd', ''),
  ...[...ROOF, only(k)].flatMap((c) => [rateOn(k, 'e', c), rateOn(k, 'e', c, boss)]),
  ...LEVELS.flatMap((s) => HARD.flatMap((h) => FOES.map(([t, m]) => killId(k, at(k, s), t, m, h)))),
  ...['c', 'd', 'e'].flatMap((s) => HARD.flatMap((h) => SEEDS.map((n) => huntId(k, s, 'yard', h, n)))),
  ...LEVELS.flatMap((s) => [...EDGE.flatMap((c) => DEEP_FOES.map(([t, m]) => killId(k, at(k, s), t, m, deepOf(t), c))), ...SEEDS.map((n) => huntId(k, s, 'yard', 'deep', n))]),
  ...['e', 'f'].flatMap((s) => EDGE.map((c) => killId(k, at(k, s), 'leveler', 'still', '4,2', c))),
]))];
const solved = new Map<string, unknown>();
export const put = (id: string, value: unknown) => {
  solved.set(id, value);
  save(id, value);
};
const num = (n: number) => Math.round(n).toLocaleString('ja-JP');
const table = (rows: string[][]) => [rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((r) => `| ${r.join(' | ')} |`).join('\n');
const show = (c: Kill) => `${c.time === null ? '勝てない' : `${c.time}秒`}${c.win < 1 && c.time !== null ? ` 勝${Math.round(c.win * 100)}%` : ''} 被${c.hurt}%`;
export function brief(): string {
  const mid = (id: string) => (solved.get(id) as Rate).mid;
  const out: string[] = [];
  for (const k of UP) {
    const from = mid(rateOn(k, 'c', ''));
    out.push(`## ${nameOf(k)}：伸びの内訳（${at(k, 'c').name}から）`, table([['足す物', '1体', '倍'], ...PARTS.map((c) => [c || 'なし', num(mid(rateOn(k, 'c', c))), (mid(rateOn(k, 'c', c)) / from).toFixed(2)]), ['すべて', num(mid(rateOn(k, 'd', ''))), (mid(rateOn(k, 'd', '')) / from).toFixed(2)]]));
    const top = [mid(rateOn(k, 'e', '')), mid(rateOn(k, 'e', '', boss))];
    out.push(`## ${nameOf(k)}：天井（${at(k, 'e').name}）`, table([['変える物', '1体', '倍', 'ボス', '倍'], ...[...ROOF, only(k)].map((c) => { const v = [mid(rateOn(k, 'e', c)), mid(rateOn(k, 'e', c, boss))]; return [c || 'いま', num(v[0]), (v[0] / top[0]).toFixed(2), num(v[1]), (v[1] / top[1]).toFixed(2)]; })]));
    out.push(`## ${nameOf(k)}：土地を強くした時（硬さ,攻撃の倍率）`, table([['段', '倍率', ...FOES.map(([t, m]) => `${mapDef(m).name} ${enemyDef({ type: t }).name}`), '鳴り町の1分'], ...LEVELS.flatMap((s) => HARD.map((h) => {
      const runs = s === 'f' ? [] : SEEDS.map((n) => solved.get(huntId(k, s, 'yard', h, n)) as Farm);
      const per = (f: (r: Farm) => number) => (runs.reduce((a, r) => a + f(r), 0) / runs.length / MINUTES);
      return [at(k, s).name, h, ...FOES.map(([t, m]) => show(solved.get(killId(k, at(k, s), t, m, h)) as Kill)), runs.length ? `${per((r) => r.kills).toFixed(1)}体 経験${num(per((r) => r.exp))} チップ${per((r) => r.chips).toFixed(2)} 大破${(per((r) => r.downs) * MINUTES).toFixed(1)}回/6分` : '-'];
    }))]));
    out.push(`## ${nameOf(k)}：深い段（土地の硬さ4倍、攻撃2倍。小さい敵はさらに2倍、中くらいの敵は6倍の硬さ）`, table([['段', '腕', ...DEEP_FOES.map(([t, m]) => `${mapDef(m).name} ${enemyDef({ type: t }).name}`), '凪の原 均し（4倍、2倍）', '1分'], ...LEVELS.flatMap((s) => EDGE.map((c) => {
      const runs = SEEDS.map((n) => solved.get(huntId(k, s, 'yard', 'deep', n)) as Farm);
      const per = (f: (r: Farm) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length / MINUTES;
      const still = solved.get(killId(k, at(k, s), 'leveler', 'still', '4,2', c)) as Kill | undefined;
      return [at(k, s).name, c || 'いま', ...DEEP_FOES.map(([t, m]) => show(solved.get(killId(k, at(k, s), t, m, deepOf(t), c)) as Kill)), still ? show(still) : '-', c ? '-' : `${per((r) => r.kills).toFixed(1)}体 経験${num(per((r) => r.exp))} 大破${(per((r) => r.downs) * MINUTES).toFixed(1)}回/6分`];
    }))]));
  }
  return out.join('\n\n');
}
export const NAMES: string[] = [];

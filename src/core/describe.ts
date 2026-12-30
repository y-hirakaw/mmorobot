import artCfg from '../data/arts.json';
import dmg from '../data/damage.json';
import { artPower, artRadius, type ArtId } from './arts';
import { attrName, ATTRS, stateDef, STATES, type Attr, type Bonus, type BonusKey, type State } from './damage';
import { enemyDef, type Enemy } from './enemy';
import { chipDef, type ChipId } from './inventory';

/** 効き目の説明。数値はデータから書き出すので、調整しても説明とずれない */
const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
const n = (v: number) => String(Math.round(v * 10) / 10);
const isState = (k: string): k is State => (STATES as string[]).includes(k);

export const bonusLine = (k: BonusKey, v: number) =>
  k === 'broken' ? `${stateDef(k).name}した部位へのダメージ ${pct(v)}`
  : isState(k) ? `${stateDef(k).name}中の敵へのダメージ ${pct(v)}`
  : k === 'crit' ? `クリティカルの確率 ${pct(v)}（ダメージ${dmg.crit.rate}倍）`
  : k === 'part' ? `胴体以外の部位へのダメージ ${pct(v)}`
  : `${attrName(k)}属性のダメージ ${pct(v)}`;
export const bonusLines = (b: Bonus) => (Object.entries(b) as [BonusKey, number][]).map(([k, v]) => bonusLine(k, v));

export function chipLines(id: ChipId): string[] {
  const c = chipDef(id);
  const out = bonusLines(c.bonus ?? {});
  if (c.interval) out.push(`両腕の撃つ間隔 ${pct(c.interval - 1)}`);
  if (c.blast) out.push(`爆発する弾の範囲 +${c.blast}m`);
  if (c.chain) out.push(`倒した敵が爆発し、${c.chain.radius}m以内へ爆ダメージ ${c.chain.damage}`);
  if (c.antiJam) out.push('ジャミング中もドローンの映像が消えない');
  return out;
}

/** 術の効き目。段階で変わる値は、その段階の数字で書く */
export function artLines(id: ArtId, level: number): string[] {
  const k = artPower(level);
  const r = `範囲 ${n(artRadius(id, level))}m`;
  const d = (v: number, a: Attr = 'gravity') => `${attrName(a)}ダメージ ${Math.round(v * k)}`;
  const l = artCfg.list;
  const float = pct(stateDef('float').base);
  switch (id) {
    case 'pull': return [r, d(l.pull.damage)];
    case 'lift': return [r, `浮遊 ${n(l.lift.time * (1 + (k - 1) * 0.5))}秒（撃ち込むと最大 +${l.lift.extend}秒）`, `浮遊中の敵へのダメージ ${float}`, `落下で${d(l.lift.damage)}`, `浮遊中に与えたダメージの ${l.lift.burst * 100}% が、落ちたときや倒したときに弾ける。周り${l.lift.splashRadius}mにもその ${l.lift.splash * 100}%`];
    case 'press': return [r, d(l.press.damage), `重圧 ${n(l.press.time * k)}秒`, `重圧中の敵へのダメージ ${pct(stateDef('pinned').base)}`, `浮遊中の敵には${d(l.press.damage + l.press.crash)}。溜めた分は ${l.press.burst * 100}% になる`];
    case 'drop': return [r, d(l.drop.damage), '機体の重さと落ちる高さで増える'];
    case 'rush': return [`届く距離 ${l.rush.reach}m`, d(l.rush.damage, 'slash')];
    case 'shards': return [`${attrName('bullet')}ダメージ ${Math.round(l.shards.damage * k)} × ${l.shards.count}発`];
    case 'ward': return [r, `続く時間 ${n(l.ward.time * k)}秒`];
    case 'bolt': return [d(l.bolt.damage, 'thunder'), `不具合 ${n(l.bolt.time * (1 + (k - 1) * 0.5))}秒（頭は狙いが乱れ、腕は撃てず、脚は止まる）`, `暴発で${d(artCfg.glitch.misfire, 'thunder')}`];
    case 'chain': return [`最大${l.chain.count}体。${n(artRadius(id, level))}m以内へ飛び移る`, `${d(l.chain.damage, 'thunder')}（1体ごとに${Math.round((1 - l.chain.fade) * 100)}%減る）`, `不具合 ${n(l.chain.time * k)}秒`];
    case 'bind': return [r, `脚の不具合 ${n(l.bind.time * (1 + (k - 1) * 0.5))}秒`, d(l.bind.damage, 'thunder')];
    case 'surge': return [r, `不具合の部位1つごとに${d(l.surge.damage, 'thunder')}`, '流したあと、不具合は消える'];
    case 'feather': return [`続く時間 ${n(l.feather.time * k)}秒`, `速さ ${pct(l.feather.speed - 1)}`, `浮揚力 ${pct(l.feather.lift - 1)}`, `エネルギー消費 ${pct(l.feather.thrift - 1)}`];
  }
}

/** 敵の弱点 */
export const weakLines = (e: Pick<Enemy, 'type'>) => ATTRS.filter((a) => enemyDef(e).weak?.[a]).map((a) => `弱点 ${attrName(a)} ${pct(enemyDef(e).weak![a]!)}`);

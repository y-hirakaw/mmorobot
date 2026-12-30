import cfg from '../data/arts.json';
import { artDef, artPower, artRadius, type ArtId } from './arts';
import type { Stats, Tune } from './inventory';

/** スキルの威力や長さに効く、乗り手と装備の数値 */
export type Skilled = Pick<Stats, 'magic' | 'tune' | 'haste'>;
/** 何も付けていない、レベル1の乗り手 */
export const PLAIN: Skilled = { magic: 100, tune: {}, haste: 1 };

export const tuneOf = (s: Skilled, id: ArtId, key: keyof Tune) => (s.tune.all?.[key] ?? 0) + (s.tune[id]?.[key] ?? 0);

/** 1つのスキルの、いまの強さ。データの数値はここを通して使う */
export function figures(s: Skilled, id: ArtId, level: number) {
  const power = artPower(level);
  const more = 1 + tuneOf(s, id, 'damage');
  const long = 1 + tuneOf(s, id, 'time');
  return {
    /** 魔導力に対する割合（%）。データの damage は、魔導力100のときのダメージで書く */
    rate: (v: number) => v * power * more,
    hit: (v: number) => (v * power * more * s.magic) / 100,
    /** 長さ。soft は、レベルでの伸びを半分にする */
    time: (v: number, soft = false) => v * long * (soft ? 1 + (power - 1) * 0.5 : power),
    radius: artRadius(id, level) * (1 + tuneOf(s, id, 'radius')),
    count: (v: number) => v + tuneOf(s, id, 'count'),
    cooldown: artDef(id).cooldown * (1 + tuneOf(s, id, 'cooldown')) * s.haste,
  };
}
export const MAX_LEVEL = cfg.maxLevel;

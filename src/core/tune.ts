import { artDef, artPower, artRadius, worth, type ArtId } from './arts';
import type { Stats, Tune } from './inventory';

/** スキルの威力や長さに効く、乗り手と装備の数値 */
export type Skilled = Pick<Stats, 'magic' | 'tune' | 'haste' | 'fire'>;
/** 何も付けていない、レベル1の乗り手 */
export const PLAIN: Skilled = { magic: 100, tune: {}, haste: 1, fire: { any: 0, melee: 0 } };

export const tuneOf = (s: Skilled, id: ArtId | 'shock', key: keyof Tune) => (id === 'shock' ? 0 : s.tune.all?.[key] ?? 0) + (s.tune[id]?.[key] ?? 0);

/** 1つのスキルの、いまの強さ。データの数値はここを通して使う */
export function figures(s: Skilled, id: ArtId, level: number) {
  const power = artPower(level);
  const more = 1 + tuneOf(s, id, 'damage');
  const long = 1 + tuneOf(s, id, 'time');
  return {
    /** 割合（%）をレベルと触媒で伸ばす */
    rate: (v: number) => v * power * more,
    /** 魔導力の magic% と、火力の might% の足し算。melee なら剣か斧の火力だけを使う */
    hit: (magic: number, might = 0, melee = false) => ((magic * s.magic + might * (melee ? s.fire.melee : s.fire.any)) / 100) * power * more,
    /** 長さ。soft は、レベルでの伸びを半分にする */
    time: (v: number, soft = false) => v * long * (soft ? 1 + (power - 1) * 0.5 : power),
    radius: artRadius(id, level) * (1 + tuneOf(s, id, 'radius')),
    count: (v: number) => v + tuneOf(s, id, 'count'),
    /** 消費。save を書いたスキルは、レベルが上がるほど減る */
    energy: artDef(id).energy * (1 - ((artDef(id) as { save?: number }).save ?? 0) * (worth(level) - 1)),
    cooldown: artDef(id).cooldown * (1 + tuneOf(s, id, 'cooldown')) * s.haste,
  };
}

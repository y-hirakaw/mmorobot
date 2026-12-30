import type { Fight, Steer } from '../attacks';
import { carrier, crawl } from './carrier';
import { stride, strider } from './strider';

/** 敵のデータの special に書いた数値 */
export type Params = Record<string, number>;
/** その敵だけの攻撃。毎コマ呼ばれる。覚えておく数は f.e.mem に入れる（出直すと空になる） */
export type Special = (f: Fight, p: Params) => void;

/** 敵ごとの特別な攻撃。special.id で選ぶ。中身は <敵>.ts に書き、ここに足す */
export const SPECIALS: Record<string, Special> = { strider, carrier };
/** 敵ごとの動き方。move.armed と move.unarmed で選ぶ */
export const FOE_STEERS: Record<string, Steer> = { stride, crawl };

import type { Fight, Steer } from '../attacks';

/** 敵のデータの special に書いた数値 */
export type Params = Record<string, number>;
/** その敵だけの攻撃。毎コマ呼ばれる。覚えておく数は f.e.mem に入れる（出直すと空になる） */
export type Special = (f: Fight, p: Params) => void;

/** <敵>.ts の specials（special.id で選ぶ攻撃）と steers（move.armed と move.unarmed で選ぶ動き方）を集める */
// ここから下は npm run foes が書く。手で直さない
import * as hornet from './hornet';
import * as stacker from './stacker';
import * as halfling from './halfling';
import * as hound from './hound';
import * as reeler from './reeler';
import * as sniper from './sniper';
import * as mortar from './mortar';
import * as warden from './warden';
import * as layer from './layer';
import * as graft from './graft';
import * as cutter from './cutter';
import * as leveler from './leveler';
import * as wringer from './wringer';
import * as carrier from './carrier';
import * as strider from './strider';
import * as kiln from './kiln';
import * as hinano from './hinano';
import * as rival from './rival';
import * as bailer from './bailer';
import * as gauger from './gauger';

export const SPECIALS: Record<string, Special> = { ...hornet.specials, ...stacker.specials, ...halfling.specials, ...hound.specials, ...reeler.specials, ...sniper.specials, ...mortar.specials, ...warden.specials, ...layer.specials, ...graft.specials, ...cutter.specials, ...leveler.specials, ...wringer.specials, ...carrier.specials, ...strider.specials, ...kiln.specials, ...hinano.specials, ...rival.specials, ...bailer.specials, ...gauger.specials };
export const FOE_STEERS: Record<string, Steer> = { ...hornet.steers, ...stacker.steers, ...halfling.steers, ...hound.steers, ...reeler.steers, ...sniper.steers, ...mortar.steers, ...warden.steers, ...layer.steers, ...graft.steers, ...cutter.steers, ...leveler.steers, ...wringer.steers, ...carrier.steers, ...strider.steers, ...kiln.steers, ...hinano.steers, ...rival.steers, ...bailer.steers, ...gauger.steers };

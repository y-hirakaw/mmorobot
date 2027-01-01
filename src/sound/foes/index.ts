/** 敵ごとに足した音。<敵>.ts の sounds を集める。音の名前は敵の種類で始める */
// ここから下は npm run foes が書く。手で直さない
import * as hornet from './hornet';
import * as stacker from './stacker';
import * as hound from './hound';
import * as sniper from './sniper';
import * as mortar from './mortar';
import * as warden from './warden';
import * as leveler from './leveler';
import * as wringer from './wringer';
import * as strider from './strider';
import * as kiln from './kiln';
import * as bailer from './bailer';

export const FOE_SOUNDS = { ...hornet.sounds, ...stacker.sounds, ...hound.sounds, ...sniper.sounds, ...mortar.sounds, ...warden.sounds, ...leveler.sounds, ...wringer.sounds, ...strider.sounds, ...kiln.sounds, ...bailer.sounds };

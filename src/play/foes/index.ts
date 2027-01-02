import type { GameEvent } from '../../core/events';
import type { Scene } from '../scene';

export type Cue = Extract<GameEvent, { type: 'foe' }>;
/** 敵ごとの演出。core/foes の f.cue で起こした出来事を受けて、光、煙、音、揺れを付ける。<敵>.ts の cue を集める */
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

export const FOE_CUES: Record<string, (s: Scene, e: Cue) => void> = { hornet: hornet.cue, stacker: stacker.cue, halfling: halfling.cue, hound: hound.cue, reeler: reeler.cue, sniper: sniper.cue, mortar: mortar.cue, warden: warden.cue, layer: layer.cue, graft: graft.cue, cutter: cutter.cue, leveler: leveler.cue, wringer: wringer.cue, carrier: carrier.cue, strider: strider.cue, kiln: kiln.cue, hinano: hinano.cue, rival: rival.cue, bailer: bailer.cue, gauger: gauger.cue };

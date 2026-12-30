import type { GameEvent } from '../../core/events';
import type { Scene } from '../scene';
import { hornetCue } from './hornet';
import { houndCue } from './hound';
import { mortar } from './mortar';
import { sniper } from './sniper';
import { warden } from './warden';
import { carrier } from './carrier';
import { strider } from './strider';

export type Cue = Extract<GameEvent, { type: 'foe' }>;
/** 敵ごとの演出。core/foes の f.cue で起こした出来事を受けて、光、煙、音、揺れを付ける。キーは敵の種類 */
export const FOE_CUES: Record<string, (s: Scene, e: Cue) => void> = { hornet: hornetCue, hound: houndCue, mortar, warden, sniper, strider, carrier };

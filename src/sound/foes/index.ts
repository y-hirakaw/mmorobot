import { hornetDive } from './hornet';
import { houndGrowl } from './hound';
import { mortar } from './mortar';
import { sniper } from './sniper';
import { warden } from './warden';
import { striderBeam } from './strider';

/** 敵ごとに足した音。<敵>.ts に作り方を書き、ここに足す。名前は敵の種類で始める */
export const FOE_SOUNDS = { hornetDive, houndGrowl, ...mortar, ...warden, ...sniper, striderBeam };


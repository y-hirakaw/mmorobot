import { mortar } from './mortar';
import { sniper } from './sniper';
import { warden } from './warden';

/** 敵ごとに足した音。<敵>.ts に作り方を書き、ここに足す。名前は敵の種類で始める */
export const FOE_SOUNDS = { ...mortar, ...warden, ...sniper };

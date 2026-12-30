import type * as THREE from 'three';
import type { Slot } from '../../core/inventory';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import type { Mech } from '../mechModel';
import { buildHornet, HORNET_GEAR, hornetMat } from './hornet';
import { buildHound, HOUND_GEAR, houndMat } from './hound';
import { mortarBody, mortarGear, mortarMat } from './mortar';
import { sniperBody, sniperGear, sniperMat } from './sniper';
import { wardenBody, wardenGear, wardenMat } from './warden';
import { carrierBody, carrierGear, carrierMat } from './carrier';
import { striderBody, striderGear, striderMat } from './strider';

/** 2本脚で済まない敵の体。look.shape で選ぶ。歩き方が違うときは Mech の walk を付けて返す */
export const FOE_BODIES: Record<string, (spec: MechSpec) => Mech> = { hornet: buildHornet, hound: buildHound, mortar: mortarBody, warden: wardenBody, sniper: sniperBody, strider: striderBody, carrier: carrierBody };
/** 敵ごとに足した装備の形。view/gear.ts の GEAR に混ざる */
export const FOE_GEAR: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>>[] = [HORNET_GEAR, HOUND_GEAR, mortarGear, wardenGear, sniperGear, striderGear, carrierGear];
/** 素材の絵。キーは敵の種類。c は土地の等級ごとの3色 */
export const FOE_MATS: Record<string, (c: string[]) => THREE.BufferGeometry[]> = { hornet: hornetMat, hound: houndMat, mortar: mortarMat, warden: wardenMat, sniper: sniperMat, strider: striderMat, carrier: carrierMat };


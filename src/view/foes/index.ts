import type * as THREE from 'three';
import type { Slot } from '../../core/inventory';
import type { MechSpec } from '../../core/look';
import type { Rig, Shape } from '../frame';
import type { Mech } from '../mechModel';

/**
 * <敵>.ts の body（2本脚で済まない体。歩き方が違うときは Mech の walk を付けて返す）、
 * gear（足した装備の形。view/gear.ts の GEAR に混ざる）、mat（素材の絵。引数は土地の等級ごとの3色）を集める
 */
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

export const FOE_BODIES: Record<string, (spec: MechSpec) => Mech> = { hornet: hornet.body, stacker: stacker.body, halfling: halfling.body, hound: hound.body, reeler: reeler.body, sniper: sniper.body, mortar: mortar.body, warden: warden.body, layer: layer.body, leveler: leveler.body, wringer: wringer.body, carrier: carrier.body, strider: strider.body, kiln: kiln.body, bailer: bailer.body, gauger: gauger.body };
export const FOE_GEAR: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>>[] = [hornet.gear, stacker.gear, halfling.gear, hound.gear, reeler.gear, sniper.gear, mortar.gear, warden.gear, layer.gear, graft.gear, cutter.gear, wringer.gear, carrier.gear, strider.gear, kiln.gear, hinano.gear, rival.gear, bailer.gear, gauger.gear];
export const FOE_MATS: Record<string, (c: string[]) => THREE.BufferGeometry[]> = { hornet: hornet.mat, stacker: stacker.mat, halfling: halfling.mat, hound: hound.mat, reeler: reeler.mat, sniper: sniper.mat, mortar: mortar.mat, warden: warden.mat, layer: layer.mat, graft: graft.mat, cutter: cutter.mat, leveler: leveler.mat, wringer: wringer.mat, carrier: carrier.mat, strider: strider.mat, kiln: kiln.mat, hinano: hinano.mat, rival: rival.mat, bailer: bailer.mat, gauger: gauger.mat };

/** 敵ごとに足した装備とチップ。loot/<敵>.json に { items, chips } を書く */
// ここから下は npm run foes が書く。手で直さない
import hornet from './hornet.json';
import stacker from './stacker.json';
import halfling from './halfling.json';
import hound from './hound.json';
import reeler from './reeler.json';
import sniper from './sniper.json';
import mortar from './mortar.json';
import warden from './warden.json';
import layer from './layer.json';
import graft from './graft.json';
import cutter from './cutter.json';
import leveler from './leveler.json';
import wringer from './wringer.json';
import carrier from './carrier.json';
import strider from './strider.json';
import kiln from './kiln.json';
import rival from './rival.json';
import bailer from './bailer.json';
import gauger from './gauger.json';

export const items = { ...hornet.items, ...stacker.items, ...halfling.items, ...hound.items, ...reeler.items, ...sniper.items, ...mortar.items, ...warden.items, ...layer.items, ...graft.items, ...cutter.items, ...leveler.items, ...wringer.items, ...carrier.items, ...strider.items, ...kiln.items, ...rival.items, ...bailer.items, ...gauger.items };
export const chips = { ...hornet.chips, ...stacker.chips, ...halfling.chips, ...hound.chips, ...reeler.chips, ...sniper.chips, ...mortar.chips, ...warden.chips, ...layer.chips, ...graft.chips, ...cutter.chips, ...leveler.chips, ...wringer.chips, ...carrier.chips, ...strider.chips, ...kiln.chips, ...rival.chips, ...bailer.chips, ...gauger.chips };

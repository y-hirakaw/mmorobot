import hornet from './hornet.json';
import hound from './hound.json';
import mortar from './mortar.json';
import sniper from './sniper.json';
import warden from './warden.json';
import carrier from './carrier.json';
import strider from './strider.json';

/** 敵ごとに足した装備とチップ。loot/<敵>.json に { items, chips } を書き、ここに足す */
export const items = { ...hornet.items, ...hound.items, ...mortar.items, ...warden.items, ...sniper.items, ...strider.items, ...carrier.items };
export const chips = { ...hornet.chips, ...hound.chips, ...mortar.chips, ...warden.chips, ...sniper.chips, ...strider.chips, ...carrier.chips };


import mortar from './mortar.json';
import sniper from './sniper.json';
import warden from './warden.json';

/** 敵ごとに足した装備とチップ。loot/<敵>.json に { items, chips } を書き、ここに足す */
export const items = { ...mortar.items, ...warden.items, ...sniper.items };
export const chips = { ...mortar.chips, ...warden.chips, ...sniper.chips };

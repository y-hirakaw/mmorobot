import hornet from './hornet.json';
import hound from './hound.json';

/** 敵ごとに足した装備とチップ。loot/<敵>.json に { items, chips } を書き、ここに足す */
export const items = { ...hornet.items, ...hound.items };
export const chips = { ...hornet.chips, ...hound.chips };

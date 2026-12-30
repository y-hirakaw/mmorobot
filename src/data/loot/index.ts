import carrier from './carrier.json';
import strider from './strider.json';

/** 敵ごとに足した装備とチップ。loot/<敵>.json に { items, chips } を書き、ここに足す */
export const items = { ...strider.items, ...carrier.items };
export const chips = { ...strider.chips, ...carrier.chips };

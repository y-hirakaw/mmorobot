import base from './items.json';
import { items } from './loot';

/** 装備の一覧。はじめからある物と、敵ごとに足した物 */
export default { ...base, ...items };

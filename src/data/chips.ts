import base from './chips.json';
import { chips } from './loot';

/** チップの一覧。はじめからある物と、敵ごとに足した物 */
export default { ...base, ...chips };

/** ルール側で起きたこと。描画、音、HUDはこれを受けて演出する */
export type GameEvent =
  | { type: 'dash'; dirX: number; dirZ: number }
  | { type: 'land'; impact: number }
  | { type: 'overheat' };

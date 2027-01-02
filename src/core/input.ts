import type { PartId } from './enemy';

/** 1フレーム分の操作。キーボードもタッチもこの形にそろえる */
export interface Input {
  /** 右が +1 */
  moveX: number;
  /** 前が +1 */
  moveY: number;
  /** 視点の回転量（ラジアン）。右と上が + */
  lookX: number;
  lookY: number;
  boost: boolean;
  /** 押した瞬間だけ true */
  dash: boolean;
  rise: boolean;
  fire: boolean;
  /** 狙う部位を画面上のどちらへ移すか。押した瞬間だけ 0 以外 */
  partX: number;
  partY: number;
  /** 狙う部位を順に替える。次が +1。押した瞬間だけ 0 以外 */
  partStep: number;
  /** 狙う敵を、横の敵へ替える。右が +1。押した瞬間だけ 0 以外 */
  side: number;
  /** 画面に触れて選んだ敵と部位 */
  pick: { enemy: number; part: PartId | null } | null;
  /** ロックの入切。押した瞬間だけ true */
  lock: boolean;
  /** 後ろへ振り向く。押した瞬間だけ true */
  about: boolean;
  /** 使う術の枠。押した瞬間だけ 0〜3、ほかは -1 */
  art: number;
  /** 使う消耗品。押した瞬間だけ 0〜、ほかは -1 */
  supply: number;
}

export const emptyInput = (): Input => ({
  moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false,
  fire: false, partX: 0, partY: 0, partStep: 0, side: 0, pick: null, lock: false, about: false, art: -1, supply: -1,
});

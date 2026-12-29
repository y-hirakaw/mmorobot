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
}

export const emptyInput = (): Input => ({
  moveX: 0, moveY: 0, lookX: 0, lookY: 0, boost: false, dash: false, rise: false,
});

import type { Body, Slot } from './inventory';

/** 機体の体つきと色と、付けている物。形にするのは view/mechModel.ts */
export interface MechSpec {
  /** 自機と同じ作りの機体（素体と、付けている装備の形）。人の乗る敵に使う */
  wear?: { body: Body; gear: Partial<Record<Slot, string>>; accent: string; metal: string };
  /** 2本脚で済まない体。view/foes の名前。省くと2本脚 */
  shape?: string;
  /** 1体ずつの色むら、大きさの差、初めから欠けた外装を付けない。作り替えの終わった土地の、同じ物が並ぶ機械に使う */
  same?: boolean;
  colors: { main: string; sub: string; frame: string; dark: string; glow: string };
  /** 元の色が階級の色と紛れる型だけ、その階級の色を決め直す */
  ranks?: Partial<Record<string, Partial<MechSpec['colors']>>>;
  legLength: number;
  legWidth: number;
  footLength: number;
  hipWidth: number;
  torso: number[];
  shoulderWidth: number;
  shoulderSize: number;
  armLength: number;
  armWidth: number;
  headSize: number;
  /** 頭の代わりに妨害用のアンテナを立てる */
  antenna?: boolean;
  armR: string;
  armL: string;
  back: string;
}

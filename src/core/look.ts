/** 機体の体つきと色と、付けている物。形にするのは view/mechModel.ts */
export interface MechSpec {
  /** 2本脚で済まない体。view/foes の名前。省くと2本脚 */
  shape?: string;
  colors: { main: string; sub: string; frame: string; dark: string; glow: string };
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

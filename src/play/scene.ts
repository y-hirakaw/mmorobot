import type * as THREE from 'three';
import type { GameEvent } from '../core/events';
import type { Game } from '../core/game';
import type { SumText } from '../ui/sumText';
import type { Hud } from '../ui/hud';
import type { ArtView } from '../view/artView';
import type { Sound } from '../view/audio';
import type { Fencer } from '../view/blade';
import type { CameraRig } from '../view/cameraRig';
import type { Debris } from '../view/debris';
import type { Effects } from '../view/effects';
import type { Ensemble } from '../view/ensemble';
import type { StarView } from '../view/stars';
import type { EnemyView } from '../view/enemyView';
import type { Crushed } from '../view/crushed';
import type { Halves } from '../view/halves';
import type { ShieldView } from '../view/shieldView';
import type { Stage } from '../view/stage';
import type { LootView } from '../view/lootView';
import type { buildPlayer } from '../view/machine';
import type { Walker } from '../view/walker';
import type { Wounds } from '../view/wounds';
import type { Tag, TaleId } from '../core/story';
import type { Clock } from './clock';
import type { MapId, ShopId } from '../core/world';

/** 出来事の演出が触る物。入れ替わる物（mech など）は、分けて取り出さずに s.mech と書いて読む */
export interface Scene {
  game: Game;
  player: Game['player'];
  fx: Effects;
  rig: CameraRig;
  sound: Sound;
  hud: Hud;
  nums: SumText;
  debris: Debris;
  halves: Halves;
  crushed: Crushed;
  fencer: Fencer;
  artView: ArtView;
  lootView: LootView;
  stage: Stage;
  shieldView: ShieldView;
  clock: Clock;
  muzzle: { armR: THREE.Vector3; armL: THREE.Vector3 };
  mech: ReturnType<typeof buildPlayer>;
  wounds: Wounds;
  enemies: EnemyView[];
  /** カナデの残像。カナデが乗っている間だけある */
  ensemble: Ensemble | null;
  /** ミカボシの星。ミカボシが乗っている間だけある */
  stars: StarView | null;
  /** このコマに星になった物。「敵の番号:部位」。砕け散らさず、縮めて星にする */
  pressed: Set<string>;
  /** このコマに斬って倒した敵。外装は剥がさず、割れた形のまま見せる */
  severed: Set<number>;
  /** 自機からの近さ。遠くの音と揺れを弱める */
  near: (p: { x: number; z: number }) => number;
  mote: (rise?: number) => void;
  save: () => void;
  refit: () => void;
  showCarry: () => void;
  showGuide: () => void;
  /** 土地を移ったあと、並べ直して暗転から戻す */
  enter: () => void;
  /** 街の施設の画面を開く */
  openShop: (id: ShopId) => void;
  /** 話を始める。tags は戦いの終わり方 */
  tell: (id: TaleId, tags?: Tag[]) => void;
  /** 見た目をまだ選んでいない人に、選んでもらう */
  meetSelf: () => void;
  walker: Walker;
  /** 前のコマの、視点の向き */
  facing: () => number;
  /** 主の部屋へ入るかを聞く */
  /** 初めてダンジョンの主を倒した時の案内 */
  tellLap: (step: number) => void;
  askLap: (next: number, left: number) => void;
  askGate: (to: { map: MapId; at: number[] }, deadly: boolean) => void;
  /** 乗り手が替わったので、街に立たせ直す */
  board: () => void;
}
export type Handlers = { [T in GameEvent['type']]: (e: Extract<GameEvent, { type: T }>) => void };
export const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

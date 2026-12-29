import type { Cargo } from './inventory';
import type { Loot } from './loot';
import type { Vec3 } from './math';
import type { PartId } from './enemy';

/** ルール側で起きたこと。描画、音、HUDはこれを受けて演出する */
export type GameEvent =
  | { type: 'dash'; dirX: number; dirZ: number }
  | { type: 'land'; impact: number }
  | { type: 'overheat' }
  | { type: 'fire'; arm: 'armR' | 'armL'; kind: ShotKind }
  | { type: 'hit'; enemy: number; part: PartId; heavy: boolean; pos: Vec3; dir: Vec3 }
  | { type: 'blast'; pos: Vec3; radius: number }
  | { type: 'loot'; loot: Loot }
  | { type: 'pickup'; loot: Loot }
  | { type: 'bank'; cargo: Cargo }
  | { type: 'cargoLost'; cargo: Cargo }
  | { type: 'spark'; pos: Vec3; kind: ShotKind }
  /** 部位の傷みが進んだ。stage は 1 か 2 */
  | { type: 'damageStage'; enemy: number; part: PartId; stage: number; dir: Vec3 }
  | { type: 'partBreak'; enemy: number; part: PartId; pos: Vec3; dir: Vec3 }
  | { type: 'enemyDown'; enemy: number; pos: Vec3 }
  | { type: 'enemySpawn'; enemy: number }
  | { type: 'enemyAlert'; enemy: number }
  | { type: 'enemyGiveUp'; enemy: number }
  | { type: 'enemyCharge'; enemy: number }
  | { type: 'enemyFire'; enemy: number; kind: 'shell' | 'missile'; pos: Vec3 }
  | { type: 'enemyRam'; enemy: number }
  | { type: 'playerHit'; damage: number; dir: Vec3 }
  | { type: 'playerDown' }
  | { type: 'playerSpawn' };

export type ShotKind = 'rifle' | 'cannon' | 'shell' | 'missile';

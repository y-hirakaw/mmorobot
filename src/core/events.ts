import type { ArtId } from './arts';
import type { Attr } from './damage';
import type { Cargo, ItemId, Slot } from './inventory';
import type { Step } from './guide';
import type { Loot } from './loot';
import type { Vec3 } from './math';
import type { PartId } from './enemy';
import type { MapId } from './world';

/** ルール側で起きたこと。描画、音、HUDはこれを受けて演出する */
export type GameEvent =
  | { type: 'dash'; dirX: number; dirZ: number }
  | { type: 'land'; impact: number; slam: boolean }
  /** エネルギーが切れて浮揚が止まった */
  | { type: 'overheat' }
  /** 浮揚が戻った */
  | { type: 'liftBack' }
  | { type: 'fire'; arm: 'armR' | 'armL'; kind: ShotKind }
  | { type: 'hit'; enemy: number; part: PartId; heavy: boolean; damage: number; pos: Vec3; dir: Vec3 }
  /** 敵に与えたダメージ。rate は掛かった倍率、why はその理由 */
  | { type: 'damage'; enemy: number; part: PartId; amount: number; attr: Attr; rate: number; why: string[]; crit: boolean; pos: Vec3 }
  | { type: 'blast'; pos: Vec3; radius: number }
  | { type: 'loot'; loot: Loot }
  | { type: 'pickup'; loot: Loot }
  | { type: 'cargoFull' }
  /** 部品を手に抱えた。null は手から離した */
  | { type: 'carry'; item: ItemId | null }
  | { type: 'built'; map: MapId }
  /** 別の場所へ移った。必ずそのコマの最後に起きる */
  | { type: 'travel'; map: MapId }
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
  /** 装備が壊れて外れた。街で直ると repaired */
  | { type: 'gearLost'; slot: Slot; dir: Vec3 }
  | { type: 'repaired' }
  | { type: 'playerDown' }
  | { type: 'playerSpawn' }
  | { type: 'cast'; art: ArtId; pos: Vec3; radius: number }
  /** 落星の着地 */
  | { type: 'quake'; pos: Vec3; radius: number; power: number }
  | { type: 'slash'; enemy: number; pos: Vec3; dir: Vec3 }
  | { type: 'reflect'; pos: Vec3 }
  /** 浮いていた敵が落ちた。hard は重圧で叩きつけたとき、burst は溜めた分 */
  /** 浮いている間に溜めた分が弾けた。落ちたときと、浮いたまま倒れたときに起きる */
  | { type: 'burst'; enemy: number; pos: Vec3; amount: number }
  | { type: 'enemyLand'; enemy: number; hard: boolean; pos: Vec3; fall: number; burst: number }
  /** 案内が次へ進んだ。null は終わり */
  | { type: 'guide'; step: Step | null }
  | { type: 'castFail' }
  | { type: 'levelUp'; level: number };

export type ShotKind = 'rifle' | 'cannon' | 'shell' | 'missile' | 'shard';

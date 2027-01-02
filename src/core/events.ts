import type { ArtId } from './arts';
import type { Attr } from './damage';
import type { Cargo, ItemId, Slot } from './inventory';
import type { SupplyId } from './supplies';
import type { Step } from './guide';
import type { Loot } from './loot';
import type { Outcome, Tag, TaleId } from './story';
import type { Vec3 } from './math';
import type { PartId } from './enemy';
import type { Block, MapId, ShopId } from './world';
import type { Plate } from './plates';
import type { Shot } from './shots';

/** 斬って倒した。tilt は切り口の傾き（ラジアン。右上がりが +、縦に割ると π/2 に近い）、clean は無傷の相手を一撃で倒したとき */
export interface Cut { dir: Vec3; tilt: number; clean: boolean }

/** 叩き潰して倒した。flat は上から打ったとき、clean は無傷の相手を一撃で倒したとき */
export interface Crush { dir: Vec3; flat: boolean; clean: boolean }

/** ルール側で起きたこと。描画、音、HUDはこれを受けて演出する */
export type GameEvent =
  | { type: 'about' }
  | { type: 'blink'; from: Vec3; to: Vec3 }
  | { type: 'dash'; dirX: number; dirZ: number }
  | { type: 'land'; impact: number; slam: boolean }
  /** エネルギーが切れて浮揚が止まった */
  | { type: 'overheat' }
  /** 浮揚が戻った */
  | { type: 'liftBack' }
  /** 無線ドローンの飛べる時間が切れた。next は、次の1機に替わったか */
  | { type: 'droneDone'; next: boolean; left: number }
  | { type: 'fire'; arm: 'armR' | 'armL'; kind: ShotKind }
  /** 引き爪（core/arms/hook.ts）。飛ばした、刺さった、壁に当たった、届かなかった、巻き戻り始めた、手に戻った */
  | { type: 'hook'; how: 'throw' | 'bite' | 'clang' | 'short' | 'back' | 'home'; pos: Vec3; enemy?: number; part?: PartId }
  /** 束ね筒から小さい弾が1発出た。n は何発めか（0から） */
  | { type: 'hatch'; pos: Vec3; n: number }
  /** 繋ぎ糸（core/arms/thread.ts）。結んだ、時間を戻した、ダメージが伝わった、切れた */
  | { type: 'thread'; how: 'tie' | 'again' | 'pass' | 'cut'; from: Vec3; to: Vec3; amount?: number }
  /** arm は、自機のどちらの腕の弾か。武器ごとの光の色に使う */
  | { type: 'hit'; enemy: number; part: PartId; heavy: boolean; damage: number; pos: Vec3; dir: Vec3; arm?: Shot['arm'] }
  /** 敵に与えたダメージ。rate は掛かった倍率、why はその理由 */
  | { type: 'damage'; enemy: number; part: PartId; amount: number; attr: Attr; rate: number; why: string[]; crit: boolean; pos: Vec3; /** カナデの残像がなぞった分。数字は小さく出す */ echo?: boolean; /** 何発も当たる技の、1回ごとの番号（core/use.ts） */ use?: number }
  /** 敵の弱点を初めて突いた */
  /** 初めて倒した敵が、地図の手帳に載った */
  | { type: 'foeKnown'; enemy: number }
  | { type: 'weakFound'; enemy: number; attr: Attr }
  /** 主の部屋へ続く移動ポイントに入った。入るかどうかを聞く */
  /** もう1周するかを聞く。next は、次の周で落ちる率の上がり方 */
  | { type: 'lapAsk'; next: number; /** 床に残っている部品の数 */ left: number }
  | { type: 'gateAsk'; to: { map: MapId; at: number[] }; /** とても強い土地へ入る前 */ deadly: boolean }
  /** ダンジョンの主を倒した */
  | { type: 'cleared'; map: MapId }
  /** 話が始まる */
  | { type: 'story'; id: TaleId }
  /** 話の相手が戦いながら話す、一緒に戦う人が撃つ（last は部位を撃ち落とす1発）、戦いが終わった。id は続きの話 */
  | { type: 'duelWord'; text: string; who: string }
  | { type: 'duelAid'; by: number; to: Vec3; last: boolean }
  | { type: 'duelEnd'; id: TaleId; how: Outcome; torn: boolean; worn: boolean; /** ほかに渡す札 */ tags?: Tag[] }
  /** 街の施設に入った */
  | { type: 'enterShop'; shop: ShopId }
  | { type: 'blast'; pos: Vec3; radius: number; arm?: Shot['arm'] }
  | { type: 'loot'; loot: Loot }
  | { type: 'pickup'; loot: Loot }
  | { type: 'cargoFull' }
  /** 部品を手に抱えた。null は手から離した */
  | { type: 'carry'; item: ItemId | null }
  | { type: 'built'; map: MapId }
  /** 別の場所へ移った。必ずそのコマの最後に起きる */
  | { type: 'travel'; map: MapId }
  /** 消耗品を使った */
  | { type: 'supply'; id: SupplyId }
  | { type: 'cargoLost'; cargo: Cargo }
  | { type: 'spark'; pos: Vec3; kind: ShotKind; arm?: Shot['arm'] }
  /** 部位の傷みが進んだ。stage は 1 か 2 */
  | { type: 'damageStage'; enemy: number; part: PartId; stage: number; dir: Vec3 }
  | { type: 'partBreak'; enemy: number; part: PartId; pos: Vec3; dir: Vec3 }
  | { type: 'enemyDown'; enemy: number; pos: Vec3; cut?: Cut; crush?: Crush }
  /** 倒した敵の代わりが上空から降り始めた。熱で組み上がる敵は、床からせり上がり始めた。着くと enemyArrive */
  | { type: 'enemySpawn'; enemy: number }
  /** 熱に気づかれかけている、床に機械が集まり始めた、冷えたので床へ戻っていく */
  | { type: 'heatNotice' }
  | { type: 'ride'; on: boolean; first: boolean }
  | { type: 'heatGather'; pos: Vec3; time: number }
  /** 床へ戻る。何体同時でも、知らせるのは1体だけ */
  | { type: 'enemySink'; enemy: number; time: number; tell: boolean }
  | { type: 'enemyArrive'; enemy: number }
  | { type: 'enemyAlert'; enemy: number; quiet: boolean }
  | { type: 'enemyGiveUp'; enemy: number }
  | { type: 'enemyCharge'; enemy: number }
  | { type: 'enemyFire'; enemy: number; kind: 'shell' | 'missile'; pos: Vec3 }
  | { type: 'enemyRam'; enemy: number }
  | { type: 'playerHit'; damage: number; dir: Vec3 }
  /** 盾で受けた */
  | { type: 'guard'; damage: number; beam: boolean; dir: Vec3 }
  /** 装備が壊れて外れた。街で直ると repaired */
  | { type: 'gearLost'; slot: Slot; dir: Vec3 }
  | { type: 'repaired' }
  | { type: 'playerDown' }
  | { type: 'playerSpawn' }
  | { type: 'cast'; art: ArtId; pos: Vec3; radius: number }
  /** 落星の着地 */
  | { type: 'quake'; pos: Vec3; radius: number; power: number }
  | { type: 'slash'; by: 'rush' | 'chainRush' | 'rondo' | 'blaze' | 'cross' | 'armR' | 'armL'; enemy: number; pos: Vec3; dir: Vec3 }
  /** 近接武器を振り始めた。time 秒後に刃が届き、swingHit になる */
  | { type: 'swing'; arm: 'armR' | 'armL'; step: number; move: string; time: number; /** 重さに負けた大剣の振り */ tired?: boolean }
  | { type: 'swingHit'; arm: 'armR' | 'armL'; step: number; move: string; last: boolean; hits: number; tired?: boolean }
  /** 大剣の重さで、自分の腕が傷んだ */
  | { type: 'strain'; damage: number }
  | { type: 'reflect'; pos: Vec3 }
  /** 浮いていた敵が落ちた。hard は重圧で叩きつけたとき、burst は溜めた分 */
  /** 浮いている間に溜めた分が弾けた。落ちたときと、浮いたまま倒れたときに起きる */
  | { type: 'burst'; enemy: number; pos: Vec3; amount: number }
  | { type: 'enemyLand'; enemy: number; hard: boolean; pos: Vec3; fall: number; burst: number }
  /** 案内が次へ進んだ。null は終わり */
  | { type: 'guide'; step: Step | null }
  /** 稲妻が走った。sky は空から、hop は敵から敵へ、surge は部位から噴き出す。storm は轟雷が敵に落ちた分 */
  | { type: 'arc'; how: 'sky' | 'hop' | 'surge' | 'storm'; from: Vec3; to: Vec3 }
  /** 雷で部位が狂った。misfire は、撃とうとした腕が暴発したとき */
  | { type: 'glitch'; enemy: number; part: PartId; pos: Vec3; misfire: boolean }
  /** 炎や氷が広がった。how で見せ方を変える */
  | { type: 'temper'; attr: 'fire' | 'ice'; how: 'burst' | 'tick' | 'sweep'; pos: Vec3; radius: number }
  /** 温度差で装甲が割れた */
  | { type: 'shock'; enemy: number; part: PartId; pos: Vec3 }
  /** 溜めた力を返した。power は溜まり具合（0〜1） */
  | { type: 'release'; pos: Vec3; radius: number; power: number }
  | { type: 'fissure'; from: Vec3; to: Vec3 }
  /** 轟雷が1回落ちた。last は最後の重い1回 */
  | { type: 'storm'; pos: Vec3; radius: number; last: boolean }
  /** 結界が弾を止めた */
  | { type: 'domeHit'; pos: Vec3 }
  /** 敵を看破した、剥がした、鈍らせた */
  | { type: 'hex'; how: 'scan' | 'strip' | 'snare'; enemy: number; pos: Vec3 }
  /** 氷の壁が弾を止めた */
  | { type: 'wallHit'; pos: Vec3 }
  /** 街で乗り手が交代した */
  | { type: 'swap'; slot: number }
  /** 街で機体を降りた、乗った */
  | { type: 'foot'; on: boolean }
  /** 停めた機体の綱につかまった */
  | { type: 'climb' }
  /** 建物が傷ついた、崩れた */
  | { type: 'blockHit'; block: Block; pos: Vec3; amount: number }
  /** blow は、自機が体当たりで突き破った所と向き */
  | { type: 'blockDown'; block: Block; blow?: { at: Vec3; dir: Vec3 } }
  /** 自機が噴かした勢いで建物にぶつかった。broke は突き破ったとき */
  | { type: 'through'; block: Block; pos: Vec3; dir: Vec3; broke: boolean; /** 残った建物が、もう1回のブーストで崩れるか */ weak: boolean }
  /** 床の板に印が出た、起きた、撃たれた、びょうで留まった、床へ戻った、崩れた */
  | { type: 'plate'; how: 'mark' | 'rise' | 'hit' | 'pin' | 'fall' | 'break'; plate: Plate; pos?: Vec3 }
  /** 検め手の装備（core/gauge.ts）。つかんだ、枠を送り出した */
  | { type: 'gauge'; how: 'grasp' | 'send'; pos: Vec3; enemy?: number; part?: PartId }
  /** 敵ごとの特別な出来事。演出は play/foes に書く */
  | { type: 'foe'; enemy: number; cue: string; pos: Vec3; to?: Vec3; size?: number }
  /** カナデ（core/kanade.ts）。調子の段が変わった（n は段）、残像が当てた（n は何体めか）、続けて踏み込める、輪が広がる、斬りが飛ぶ、総奏で囲む、斬り込む（n は何人めか） */
  | { type: 'kanade'; cue: 'step' | 'echo' | 'again' | 'ring' | 'volley' | 'gather' | 'cut'; n: number; pos: Vec3; radius?: number; part?: PartId; enemy?: number }
  /** ミカボシ（core/mikaboshi.ts）。圧し縮め始めた、軋んだ（n は何回めか）、詰まって止まった、星になった（part が core なら1体まるごと）、2つが合わさった（from が消えた方）、投げた、当たった、空へ上げた、落ちた、回し始めた、回る星が敵を削った、弾を受けた */
  | { type: 'mikaboshi'; /** 倒しも剥がしもせず、装甲の欠片からできた星 */ scrap?: boolean; cue: 'press' | 'crack' | 'clench' | 'star' | 'merge' | 'throw' | 'strike' | 'rise' | 'crash' | 'spin' | 'grind' | 'block'; pos: Vec3; n?: number; star?: number; from?: number; weight?: number; radius?: number; dir?: Vec3; enemy?: number; part?: PartId }
  | { type: 'castFail' }
  | { type: 'levelUp'; level: number };

/** blade は近接武器で、弾にはならない */
export type ShotKind = 'rifle' | 'cannon' | 'shell' | 'missile' | 'shard' | 'blade' | 'orb' | 'water';

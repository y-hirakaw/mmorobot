import type { PilotType, UpperId } from './arts';
import { attune } from './ascend';
import { createEnemy, type EnemyType } from './enemy';
import type { Game } from './game';
import { DONE } from './guide';
import { createInventory, deriveStats, dressUp, startBody, startPicks, type Inventory, type ItemId, type Picks } from './inventory';

/**
 * 上位タイプの試しのページの、機体と場所。カナデとミカボシが使い、数値はそれぞれの data/*.json の build と trial に書く。
 * 本編からは呼ばない。レベルも持ち物も、ここで決めた物だけを使う
 */
export type Foes = 'field' | 'boss';
export interface Arms { armR: string; armL: string }
export interface TrialCfg {
  name: string;
  build: { level: number; body: Record<string, string>; learned: Record<string, number>; abilities: Record<string, number>; picks: Arms; forged: number; set?: string[] };
  trial: {
    map: string; at: number[]; clear: { x: number; z: number; r: number }; back: number;
    power: { hp: number; damage: number; grade: number };
    groups: { type: string; x: number; z: number; count: number; make?: { fit: number } }[];
    boss: { map: string; at: number[] };
    arms: (Arms & { name: string })[];
  };
}
export interface UpperTrial {
  inventory: (arms?: Arms, set?: string[]) => Inventory;
  /** この上位タイプとして始める */
  start: (g: Game) => void;
  /** 相手を替える */
  move: (g: Game, foes: Foes) => void;
  /** 毎コマ呼ぶ。倒した群れを、少したってから戻す */
  keep: (g: Game) => void;
}

/**
 * base は、いまの5つのうち元になるタイプ。grown は、強化を進めて届かせる強さに着いたか。
 * 武器の当たり値は本来の幅を超えて上げることがある。武器が違っても、同じ育ち方の強さにそろえるため
 */
export function upperTrial(cfg: TrialCfg, base: PilotType, grown: (inv: Inventory) => boolean, upper: UpperId): UpperTrial {
  const { build, trial } = cfg;
  const placeOf = (foes: Foes) => (foes === 'boss' ? trial.boss : { map: trial.map, at: trial.at }) as Inventory['place'];
  /** 試しの相手を並べる。土地の敵と出口は取り除く */
  const stage = (g: Game) => {
    g.world.portals = [];
    if (g.map !== trial.map) return;
    const { clear, power, groups } = trial;
    delete g.world.site;
    g.world.blocks = g.world.blocks.filter((b) => Math.hypot(b.x - clear.x, b.z - clear.z) > clear.r + Math.hypot(b.hx, b.hz));
    g.enemies = [];
    groups.forEach((k, group) => {
      for (let i = 0; i < k.count; i++) {
        const a = (i / k.count) * Math.PI * 2;
        const r = k.count > 1 ? 5 + k.count : 0;
        g.enemies.push(createEnemy(g.enemies.length, k.type as EnemyType, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, group, { ...power, land: g.map, ...(k.make ? { make: k.make } : {}) }));
      }
    });
  };
  return {
    inventory(arms = build.picks, set = build.set ?? []) {
      const picks = { ...startPicks(), armR: arms.armR as ItemId, armL: arms.armL as ItemId } as Picks;
      const inv = createInventory({ ...startBody(), ...build.body } as Inventory['body'], picks, base);
      dressUp(inv, inv.body, picks);
      Object.assign(inv, { created: true, guide: DONE, lapTold: true, name: cfg.name, place: { ...placeOf('field') } });
      Object.assign(inv.arts, { level: build.level, learned: { ...build.learned }, set: [...set], abilities: { ...build.abilities }, upper });
      const main = inv.parts.find((p) => p.uid === inv.equip.armR)!;
      const other = inv.parts.find((p) => p.uid === inv.equip.armL)!;
      main.level = other.level = build.forged;
      for (main.roll = 0; main.roll < 4 && !grown(inv); main.roll += 0.02) other.roll = main.roll * 0.5;
      return inv;
    },
    start(g) {
      attune(g);
      g.stage = { set: stage, home: placeOf('field') };
      stage(g);
    },
    move(g, foes) {
      g.stage!.home = placeOf('field');
      // 同じダンジョンの中では、主を倒したことが残る。もう一度戦えるよう、ここで消す
      g.leaving = { ...placeOf(foes), felled: false };
    },
    // 倒した敵は、群れがすべて倒れてから少したつと戻る。戦っている横から1体ずつ増えないようにする
    keep(g) {
      for (const e of g.enemies) {
        if (e.mode !== 'dead' || e.once) continue;
        e.slain = false;
        const busy = g.enemies.some((k) => k.group === e.group && k.mode !== 'dead' && k.arrive <= 0);
        e.respawn = busy ? trial.back : Math.min(e.respawn, trial.back);
      }
    },
  };
}
/** 乗り手の、いまの強さ */
export const strong = { fire: (inv: Inventory) => deriveStats(inv).fire.any, magic: (inv: Inventory) => deriveStats(inv).magic };

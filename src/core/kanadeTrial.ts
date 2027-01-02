import cfg from '../data/kanade.json';
import { createEnemy, type EnemyType } from './enemy';
import type { Game } from './game';
import { DONE } from './guide';
import { createInventory, deriveStats, dressUp, startBody, startPicks, type Inventory, type ItemId, type Picks } from './inventory';
import { createKanade } from './kanade';

/** カナデの試しのページの、機体と場所。本編からは呼ばない */
const build = cfg.build;
export const TRIAL = cfg.trial;
export type Foes = 'field' | 'boss';

const placeOf = (foes: Foes): Inventory['place'] => (foes === 'boss' ? { map: 'proof', at: TRIAL.boss.at } : { map: 'waste', at: TRIAL.at });

/** 順当に育ったカナデの持ち物。武器が違っても、火力は同じにそろえる */
export function kanadeInventory(arms: { armR: string; armL: string } = build.picks): Inventory {
  const picks = { ...startPicks(), armR: arms.armR as ItemId, armL: arms.armL as ItemId } as Picks;
  const inv = createInventory({ ...startBody(), ...build.body } as Inventory['body'], picks, 'tuner');
  dressUp(inv, inv.body, picks);
  Object.assign(inv, { created: true, guide: DONE, lapTold: true, name: cfg.name, place: placeOf('field') });
  Object.assign(inv.arts, { level: build.level, learned: { ...build.learned }, set: [...build.set], abilities: { ...build.abilities } });
  const main = inv.parts.find((p) => p.uid === inv.equip.armR)!;
  const other = inv.parts.find((p) => p.uid === inv.equip.armL)!;
  main.level = other.level = build.forged;
  for (main.roll = 0; main.roll < 4 && deriveStats(inv).fire.any < build.fire; main.roll += 0.02) other.roll = main.roll * 0.5;
  return inv;
}

/** 試しの相手を並べる。土地の敵と出口は取り除く */
export function setStage(g: Game) {
  g.world.portals = [];
  if (g.map !== TRIAL.map) return;
  const { clear, power, groups } = TRIAL;
  delete g.world.site;
  g.world.blocks = g.world.blocks.filter((b) => Math.hypot(b.x - clear.x, b.z - clear.z) > clear.r + Math.hypot(b.hx, b.hz));
  g.enemies = [];
  groups.forEach((k, group) => {
    for (let i = 0; i < k.count; i++) {
      const a = (i / k.count) * Math.PI * 2;
      const r = k.count > 1 ? 5 + k.count : 0;
      g.enemies.push(createEnemy(g.enemies.length, k.type as EnemyType, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, group, { ...power, land: g.map, ...('make' in k ? { make: k.make } : {}) }));
    }
  });
}

/** カナデとして始める */
export function startTrial(g: Game) {
  g.kanade = createKanade();
  g.stage = { set: setStage, home: placeOf('field') };
  setStage(g);
}
/** 相手を替える */
export function moveTrial(g: Game, foes: Foes) {
  g.stage!.home = placeOf('field');
  // 同じダンジョンの中では、主を倒したことが残る。もう一度戦えるよう、ここで消す
  g.leaving = { ...placeOf(foes), felled: false };
}

/** 倒した敵は、群れがすべて倒れてから少したつと戻る。戦っている横から1体ずつ増えないようにする */
export function keepTrial(g: Game) {
  for (const e of g.enemies) {
    if (e.mode !== 'dead' || e.once) continue;
    e.slain = false;
    const busy = g.enemies.some((k) => k.group === e.group && k.mode !== 'dead' && k.arrive <= 0);
    e.respawn = busy ? TRIAL.back : Math.min(e.respawn, TRIAL.back);
  }
}

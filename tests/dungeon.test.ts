import { describe, expect, it } from 'vitest';
import maps from '../src/data/maps';
import { damagePart, lifeRatio, partPos, type Enemy } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { act, actions, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { vec } from '../src/core/math';
import { createWorld, floorAt, mapDef, type MapId } from '../src/core/world';

const rooms = (Object.keys(maps) as MapId[]).filter((m) => mapDef(m).dungeon);
function run(g: Game, seconds: number) {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...stepGame(g, emptyInput(), 1 / 60));
  return events;
}
const go = (g: Game, map: MapId, at = [0, -34, 0]) => {
  g.leaving = { map, at };
  run(g, 0.05);
};
const boss = (g: Game) => g.enemies.find((e) => e.once)!;
/** 自機を動かさずに時間を進める。やられないようにしておく */
const tough = (g: Game) => Object.assign(g.player, { hp: 1e9, maxHp: 1e9 });
const kill = (e: Enemy) => {
  const events: GameEvent[] = [];
  damagePart(e, 'core', 1e9, vec(0, 0, 1), events);
  // 倒した出来事は、次のコマで受け取られる
  return events;
};
/** 決まりどおりに倒す。狙って弾を当てる代わりに、胴の残りを1にしてから爆発させる */
const fell = (g: Game) => {
  tough(g);
  const e = boss(g);
  e.parts.core = 1;
  g.lock.enemy = e.id;
  g.lock.part = 'core';
  const events: GameEvent[] = [];
  for (let i = 0; i < 60 * 20 && e.mode !== 'dead'; i++) {
    const p = partPos(e, 'core');
    g.shots.push({ id: 90000 + i, kind: 'rifle', pos: vec(p.x, p.y, p.z - 6), vel: vec(0, 0, 200), life: 1, damage: 50, aim: null, homing: 0, size: 1, arm: 'armR', blast: 0 } as Game['shots'][0]);
    events.push(...stepGame(g, emptyInput(), 1 / 60));
  }
  return events;
};

describe('屋内のダンジョン', () => {
  it('敵も入口も、壁や機械に埋もれていない', () => {
    for (const m of rooms) {
      const w = createWorld(m);
      for (const p of [...mapDef(m).groups, ...mapDef(m).portals]) expect(floorAt(w, vec(p.x, 50, p.z)), `${m} ${p.x},${p.z}`).toBe(0);
    }
  });
  it('天井より上へは飛べず、代わりの敵も天井の下から降りる', () => {
    const g = createGame(1);
    go(g, 'works');
    tough(g);
    g.player.pos.y = 90;
    run(g, 0.1);
    expect(g.player.pos.y).toBeLessThan(mapDef('works').ceiling!);
    const e = g.enemies[0];
    kill(e);
    Object.assign(e, { respawn: 0.01, slain: false });
    run(g, 0.1);
    expect(e.mode).not.toBe('dead');
    expect(e.pos.y).toBeLessThan(mapDef('works').ceiling!);
  });
});

describe('ダンジョンの主', () => {
  const start = () => {
    const g = createGame(1);
    go(g, 'foundry');
    return g;
  };
  it('倒すと、ダンジョンにいる間は出直さない。外へ出ると戻ってくる', () => {
    const g = start();
    const events = fell(g);
    expect(events.filter((e) => e.type === 'cleared')).toHaveLength(1);
    expect(g.enemies.every((e) => e.mode === 'dead')).toBe(true);
    run(g, 60);
    expect(g.enemies.every((e) => e.mode === 'dead')).toBe(true);
    go(g, 'works', [0, 43, 0]);
    expect(g.enemies.some((e) => e.mode !== 'dead')).toBe(true);
    go(g, 'foundry');
    run(g, 5);
    expect(g.enemies.every((e) => e.mode === 'dead')).toBe(true);
    go(g, 'waste', [224, -10, 0]);
    expect(g.inv.place.felled).toBeUndefined();
    go(g, 'foundry');
    expect(boss(g).mode).not.toBe('dead');
  });
  it('読み込み直しても、倒したままになる', () => {
    const g = start();
    fell(g);
    const again = createGame(2, JSON.parse(JSON.stringify(g.inv)));
    expect(boss(again).mode).toBe('dead');
  });
  it('倒した部屋から、そのまま街へ帰れる', () => {
    const g = start();
    expect(actions(g).some((a) => a.do === 'home')).toBe(false);
    fell(g);
    act(g, { do: 'home' });
    run(g, 0.05);
    expect(g.map).toBe('town');
  });
  it('戦っている間は、出口に立ち止まらないと外へ出ない', () => {
    const g = start();
    tough(g);
    boss(g).mode = 'fight';
    run(g, 0.1);
    const [door] = mapDef('foundry').portals;
    Object.assign(g.player.pos, { x: door.x, z: door.z });
    run(g, 0.5);
    expect(g.map).toBe('foundry');
    for (let i = 0; i < 90 && g.map === 'foundry'; i++) {
      Object.assign(g.player.pos, { x: door.x, z: door.z });
      run(g, 0.02);
    }
    expect(g.map).toBe('works');
  });
  it('主の部屋へは、聞いてから入る。断ると、輪を出て入り直すまで聞かない', () => {
    const g = createGame(1);
    go(g, 'works', [0, -42, 0]);
    tough(g);
    run(g, 0.05);
    const door = mapDef('works').portals.find((p) => p.to === 'foundry')!;
    const step = (z: number) => {
      Object.assign(g.player.pos, { x: door.x, z });
      return run(g, 0.05).filter((e) => e.type === 'gateAsk').length;
    };
    expect(step(door.z)).toBe(1);
    expect(step(door.z)).toBe(0);
    expect(g.map).toBe('works');
    step(door.z - 14);
    expect(step(door.z)).toBe(1);
    g.inv.place.felled = true;
    step(door.z - 14);
    expect(step(door.z)).toBe(0);
    expect(g.map).toBe('foundry');
  });
  it('全体の体力は、部位を撃っている間も減り、倒れるまでは空にならない', () => {
    const e = boss(start());
    expect(lifeRatio(e)).toBe(1);
    damagePart(e, 'armR', e.parts.armR! - 1, vec(0, 0, 1), []);
    const before = lifeRatio(e);
    expect(before).toBeLessThan(0.9);
    damagePart(e, 'armR', 10, vec(0, 0, 1), []);
    expect(lifeRatio(e)).toBeCloseTo(before, 1);
    e.parts.core = 100;
    expect(lifeRatio(e)).toBeGreaterThan(0);
    kill(e);
    expect(lifeRatio(e)).toBe(0);
  });
  it('吊り索が切れると胴が落ちて、しばらく動けない', () => {
    const g = start();
    tough(g);
    const e = boss(g);
    const high = partPos(e, 'core').y;
    e.mode = 'fight';
    damagePart(e, 'legs', 1e6, vec(0, 0, 1), []);
    run(g, 0.1);
    expect(partPos(e, 'core').y).toBeLessThan(high - 3);
    expect(e.stun).toBeGreaterThan(5);
  });
  it('巻き上げ機と湯口を壊すと、槌と溶けた鉄が止まる', () => {
    const count = (broken: boolean) => {
      const g = start();
      tough(g);
      const e = boss(g);
      e.mode = 'fight';
      if (broken) for (const p of ['armR', 'armL'] as const) e.parts[p] = 0;
      const cues = run(g, 12).filter((k) => k.type === 'foe').map((k) => (k as { cue: string }).cue);
      return [cues.filter((c) => c === 'hammer').length, cues.filter((c) => c === 'pour').length];
    };
    expect(count(false).every((n) => n > 2)).toBe(true);
    expect(count(true)).toEqual([0, 0]);
  });
});

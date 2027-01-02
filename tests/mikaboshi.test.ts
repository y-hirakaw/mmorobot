import { describe, expect, it } from 'vitest';
import { ART_IDS, artsOf, PILOT_TYPES } from '../src/core/arts';
import { whyNot } from '../src/core/cast';
import { createEnemy, enemyDef, type EnemyType, type PartId } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { addStar, createMikaboshi, heavier, heft, isStarArt, movable, weightOf } from '../src/core/mikaboshi';
import { mikaboshiTrial, SKY } from '../src/core/mikaboshiTrial';
import { distXZ } from '../src/core/math';
import cfg from '../src/data/mikaboshi.json';

const DT = 1 / 60;
function field(list: [EnemyType, number, number][], hp = 1000, set?: string[]): Game {
  const g = createGame(5, mikaboshiTrial.inventory(undefined, set));
  g.mikaboshi = createMikaboshi();
  g.stats.bonus.crit = -1;
  g.world = { radius: 999, blocks: [] };
  g.enemies = list.map(([t, x, z], i) => Object.assign(createEnemy(i, t, x, z, i, { hp, damage: 0 }), { stun: 999 }));
  Object.assign(g.player.pos, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  g.lock.part = 'core';
  return g;
}
const run = (g: Game, sec: number) => Array.from({ length: Math.round(sec * 60) }, () => stepGame(g, emptyInput(), DT)).flat();
const use = (g: Game, n: number, sec = 0) => [...stepGame(g, { ...emptyInput(), art: n }, DT), ...run(g, sec)];
const cues = (list: GameEvent[], cue: string) => list.filter((e) => e.type === 'mikaboshi' && e.cue === cue);
const sum = (list: GameEvent[]) => list.reduce((v, e) => v + (e.type === 'damage' && e.attr === 'gravity' ? e.amount : 0), 0);
const hang = (g: Game, ...weights: number[]) => weights.forEach((w) => addStar(g.mikaboshi!, w, '#888888', { x: 0, y: 0, z: 0 }, []));
/** ほかの攻撃で、この部位の耐久を使い切らせる */
const finish = (g: Game, part: PartId) => {
  const e = g.enemies[0];
  e.parts[part] = 1;
  g.shots.push({ id: g.nextShot++, kind: 'rifle', arm: 'armR', pos: { x: e.pos.x, y: 5, z: e.pos.z - 9 }, vel: { x: 0, y: 0, z: 200 }, life: 1, damage: 50, homing: 99, blast: 0, size: 1, aim: { enemy: 0, part } });
  return run(g, 0.3);
};

describe('星ができる条件', () => {
  it('圧縮で倒した敵は1体で1つ、剥がした部位はその部位が1つの星になる', () => {
    const g = field([['howitzer', 0, 24]]);
    g.enemies[0].parts.core = 1;
    expect(cues(use(g, 0, 1.6), 'star')).toEqual([expect.objectContaining({ part: 'core', enemy: 0 })]);
    const h = field([['howitzer', 0, 24]]);
    h.lock.part = 'armR';
    h.enemies[0].parts.armR = 1;
    expect(cues(use(h, 0, 1.6), 'star')).toEqual([expect.objectContaining({ part: 'armR' })]);
    expect(h.mikaboshi!.stars).toHaveLength(1);
  });
  it('倒しも剥がしもしなくても、当たれば軽い星が1つだけできる。空振りではできない', () => {
    const g = field([['howitzer', 0, 24], ['howitzer', 9, 24]]);
    const list = use(g, 0, 1.6);
    expect(sum(list)).toBeGreaterThan(0);
    expect(cues(list, 'star')).toEqual([expect.objectContaining({ scrap: true, enemy: 0 })]);
    expect(g.mikaboshi!.stars[0].weight).toBeLessThanOrEqual(weightOf(g.enemies[0], 'armL'));
    const miss = field([['howitzer', 0, 400]]);
    expect(cues(use(miss, 0, 1.6), 'star')).toHaveLength(0);
  });
  it('主に使っても、1回の圧縮で必ず星が1つできる', () => {
    const g = field([['gauger', 0, 24]]);
    g.enemies[0].once = true;
    for (let n = 1; n <= 3; n++) {
      g.casting.wait = {};
      g.player.energy = g.player.maxEnergy;
      use(g, 0, 1.6);
      expect(g.mikaboshi!.stars).toHaveLength(n);
    }
  });
  it('圧縮のあと3秒のうちなら、ほかの攻撃で剥がしても星になる。過ぎるとならない', () => {
    for (const [wait, n] of [[cfg.compress.after - 0.8, 1], [cfg.compress.after + 0.3, 0]]) {
      const g = field([['howitzer', 0, 24]]);
      use(g, 0, 1.4 + wait);
      const list = finish(g, 'armR');
      expect(list.some((e) => e.type === 'partBreak')).toBe(true);
      expect(g.mikaboshi!.stars).toHaveLength(n + 1);
    }
  });
  it('圧縮していない敵を倒しても、星にはならない', () => {
    const g = field([['howitzer', 0, 24]]);
    finish(g, 'core');
    expect(g.enemies[0].mode).toBe('dead');
    expect(g.mikaboshi!.stars).toHaveLength(0);
  });
  it('重さは元の大きさだけで決まり、敵の耐久や土地の強さでは変わらない', () => {
    const at = (t: EnemyType, hp: number, part: PartId = 'core') => weightOf(createEnemy(0, t, 0, 0, 0, { hp, damage: hp }), part);
    expect(at('howitzer', 1)).toBe(at('howitzer', 90));
    expect(at('colossus', 1)).toBeGreaterThan(at('graft', 90));
    expect(at('graft', 1)).toBeGreaterThan(at('hornet', 90));
    expect(at('graft', 1)).toBeGreaterThan(at('graft', 1, 'armR'));
  });
});

describe('浮いている星', () => {
  it('6つを超えると、いちばん小さい2つが合わさる。重さの合計は変わらない', () => {
    const g = field([]);
    hang(g, 3, 1, 2, 0.5, 4, 0.7);
    expect(g.mikaboshi!.stars.map((s) => s.weight)).toEqual([4, 3, 2, 1, 0.7, 0.5]);
    const events: GameEvent[] = [];
    addStar(g.mikaboshi!, 5, '#888888', { x: 0, y: 0, z: 0 }, events);
    expect(g.mikaboshi!.stars).toHaveLength(cfg.stars);
    expect(g.mikaboshi!.stars.map((s) => s.weight)).toEqual([5, 4, 3, 2, 1.2, 1]);
    expect(cues(events, 'merge')).toHaveLength(1);
  });
  it('時間では消えず、土地を移るか大破すると消える', () => {
    const g = field([]);
    hang(g, 1, 2);
    run(g, 60);
    expect(g.mikaboshi!.stars).toHaveLength(2);
    g.player.down = 1;
    run(g, 0.1);
    expect(g.mikaboshi!.stars).toHaveLength(0);
  });
  it('星が無いと3つの技は使えず、エネルギーも待ち時間も減らない', () => {
    const g = field([['howitzer', 0, 24]]);
    for (const [i, id] of [[1, 'starShot'], [2, 'starFall'], [3, 'starRing']] as const) {
      expect(whyNot(g, id)).toBe('star');
      const { energy } = g.player;
      expect(use(g, i)).toContainEqual({ type: 'castFail' });
      expect([g.player.energy, g.casting.wait[id] ?? 0]).toEqual([energy, 0]);
    }
    expect(whyNot(g, 'compress')).toBe(null);
  });
  it('重い星を浮かべているほど、撃たれても押されにくく、落星が強い。足の速さは変わらない', () => {
    const shoved = (n: number) => {
      const g = field([]);
      hang(g, ...Array(n).fill(2));
      g.shots.push({ id: 1, kind: 'shell', arm: null, pos: { x: 0, y: 5, z: 12 }, vel: { x: 0, y: 0, z: -200 }, life: 1, damage: 200, homing: 0, blast: 0, size: 1, aim: null });
      const { mass } = (run(g, 0.1), g.player);
      return [Math.abs(g.player.pos.z), mass];
    };
    const [[far, a], [near, b]] = [shoved(0), shoved(6)];
    expect(near).toBeLessThan(far * 0.8);
    expect(b).toBe(a);
    const g = field([]);
    expect(heavier(g)).toBe(1);
    hang(g, 2, 2);
    expect(heavier(g)).toBeGreaterThan(1.2);
  });
});

describe('星の技', () => {
  /** 星弾1発の量。弱点の無い、同じ部位で比べる */
  const shot = (weight: number, hp: number, magic = 1) => {
    const g = field([['graft', 0, 30]], hp);
    g.stats.magic *= magic;
    hang(g, weight);
    const list = use(g, 1, 1.5);
    expect(g.mikaboshi!.stars).toHaveLength(0);
    return sum(list);
  };
  it('星弾の威力は、自分の魔導力と重さだけで決まる', () => {
    expect(shot(1, 50)).toBeCloseTo(shot(1, 5000), 5);
    expect(shot(4, 50) / shot(1, 50)).toBeCloseTo(heft(4) / heft(1), 5);
    expect(shot(1, 50, 2) / shot(1, 50)).toBeCloseTo(2, 5);
  });
  it('続けて押すと、重い物から順に投げる', () => {
    const g = field([['graft', 0, 30]]);
    hang(g, 1, 3, 2);
    const thrown = [0, 1, 2].flatMap(() => cues(use(g, 1, 0.5), 'throw')).map((e) => e.type === 'mikaboshi' && e.weight);
    expect(thrown).toEqual([3, 2, 1]);
  });
  it('星天降しは、すべての星が順に落ち、いちばん重い物が狙った敵へ最後に落ちる', () => {
    const g = field([['graft', 0, 30], ['howitzer', 9, 30]]);
    hang(g, 1, 3, 2);
    const falls = cues(use(g, 2, 3), 'crash').map((e) => e.type === 'mikaboshi' && [e.weight, Math.round(e.pos.x)]);
    expect(falls).toEqual([[1, 9], [2, 9], [3, 0]]);
    expect(g.mikaboshi!.stars).toHaveLength(0);
  });
  it('星環は星を減らさず、近い敵を削り、飛んでくる弾を受ける', () => {
    const g = field([['graft', 0, 9]]);
    hang(g, 1, 1, 1, 1, 1, 1);
    use(g, 3, 0.2);
    const { hp } = g.player;
    g.shots.push({ id: 999, kind: 'shell', arm: null, pos: { x: 20, y: 5, z: 0 }, vel: { x: -90, y: 0, z: 0 }, life: 1, damage: 200, homing: 0, blast: 0, size: 1, aim: null });
    const list = run(g, 1);
    expect(cues(list, 'block')).toHaveLength(1);
    expect(g.player.hp).toBe(hp);
    expect(sum(list)).toBeGreaterThan(0);
    expect(g.mikaboshi!.stars).toHaveLength(6);
    run(g, 9);
    expect(g.mikaboshi!.ring).toBe(null);
  });
});

describe('圧縮の引き寄せ', () => {
  it('周りの敵を集めるが、主と動かない敵は動かさない', () => {
    const g = field([['howitzer', 0, 30], ['howitzer', 14, 30], ['kiln', -14, 30], ['graft', 0, 44]]);
    g.enemies[3].once = true;
    use(g, 0, 1.4);
    expect(distXZ(g.enemies[1].pos, g.enemies[0].pos)).toBeLessThan(8);
    expect(g.enemies.map((e) => [Math.round(e.pos.x), Math.round(e.pos.z)]).slice(2)).toEqual([[-14, 30], [0, 44]]);
    expect(g.enemies.map(movable)).toEqual([true, true, false, false]);
  });
  it('間に壁があっても、めり込まず、地面にも沈まない', () => {
    const g = field([['howitzer', 0, 30], ['howitzer', 14, 30]]);
    const wall = { x: 7, z: 30, hx: 1, hz: 12, h: 20 } as Game['world']['blocks'][number];
    g.world.blocks = [wall];
    const e = g.enemies[1];
    for (let i = 0; i < 90; i++) {
      stepGame(g, { ...emptyInput(), art: i ? -1 : 0 }, DT);
      expect(e.pos.x - (wall.x + wall.hx)).toBeGreaterThan(enemyDef(e).radius * enemyDef(e).scale - 0.05);
      expect(e.pos.y).toBe(0);
    }
  });
});

describe('ミカボシの試しのページ', () => {
  it('本編のタイプにもツリーにも出ず、ふつうの機体では何も起きない', () => {
    for (const t of PILOT_TYPES) expect(artsOf(t).some(isStarArt)).toBe(false);
    expect(ART_IDS.filter(isStarArt)).toEqual(['compress', 'starShot', 'starFall', 'starRing']);
    const g = createGame(1, createInventory());
    expect([g.mikaboshi, heavier(g)]).toEqual([null, 1]);
  });
  it('持ち込みを替えても、覚えている技だけを4つ持つ', () => {
    for (const s of SKY.sets) {
      const { arts } = mikaboshiTrial.inventory(undefined, s.set);
      expect(arts.set).toHaveLength(4);
      for (const id of arts.set) expect(arts.learned[id!]).toBeGreaterThan(0);
    }
  });
});

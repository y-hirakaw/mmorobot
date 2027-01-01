import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { createEnemy, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, deriveStats, deserialize, equip, giveTrial, serialize, type ItemId, rollPart } from '../src/core/inventory';
import cfg from '../src/data/melee.json';
import { split } from '../src/view/split';

let g: Game;
function field(list: [EnemyType, number, number][], item?: ItemId) {
  const inv = createInventory();
  giveTrial(inv);
  if (item) {
    if (!inv.parts.some((p) => p.item === item)) inv.parts.push(rollPart(inv, item, () => 0));
    equip(inv, inv.parts.find((p) => p.item === item)!);
  }
  g = createGame(3, inv);
  applyLoadout(g);
  g.world = { radius: 999, blocks: [] };
  g.enemies = list.map(([t, x, z], i) => ({ ...createEnemy(i, t, x, z), stun: 99 }));
  g.player.pos = { x: 0, y: 0, z: 0 };
  g.player.yaw = 0;
}
const run = (seconds: number, input: Partial<Input> = {}): GameEvent[] => Array.from({ length: Math.round(seconds * 60) }, () => stepGame(g, { ...emptyInput(), ...input }, 1 / 60)).flat();
const of = <T extends GameEvent['type']>(list: GameEvent[], type: T) => list.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

describe('近接武器', () => {
  beforeEach(() => field([['howitzer', 0, 24]], 'sword'));
  it('踏み込んで斬り、3回で一巡する', () => {
    const events = run(2.1, { fire: true });
    expect(of(events, 'swing').slice(0, 4).map((e) => e.step)).toEqual([0, 1, 2, 0]);
    expect(of(events, 'swingHit')[0].hits).toBe(1);
    expect(g.player.pos.z).toBeGreaterThan(10);
    expect(of(events, 'fire').every((e) => e.arm === 'armL')).toBe(true);
  });
  it('少し浮いているだけの敵へは、跳ばずに当てる', () => {
    for (const foe of ['leveler', 'wringer'] as EnemyType[]) for (const item of ['sword', 'greatBlade'] as ItemId[]) {
      field([[foe, 0, 30]], item);
      Object.assign(g.enemies[0], { stun: 0, power: { ...g.enemies[0].power, hp: 1e4, damage: 0 } });
      let top = 0;
      const swings = Array.from({ length: 1500 }, () => {
        g.shots = [];
        const out = stepGame(g, { ...emptyInput(), fire: true, moveY: 1 }, 1 / 60);
        top = Math.max(top, g.player.pos.y);
        return of(out, 'swingHit');
      }).flat();
      expect(swings.length, `${foe} ${item}`).toBeGreaterThan(0);
      expect(swings.filter((e) => !e.hits), `${foe} ${item}`).toEqual([]);
      expect(top).toBeLessThan(2);
    }
  });
  it('遠すぎる敵には振らず、近づいたら振る', () => {
    g.enemies[0].pos.z = 60;
    expect(of(run(1, { fire: true }), 'swing')).toHaveLength(0);
    g.enemies[0].pos.z = 20;
    expect(of(run(0.5, { fire: true }), 'swing').length).toBeGreaterThan(0);
  });
  it('前の敵はまとめて斬るが、後ろの敵には当たらない', () => {
    field([['howitzer', 0, 9], ['howitzer', 7, 8], ['howitzer', 0, -11]], 'sword');
    const hit = new Set(of(run(0.3, { fire: true }), 'slash').map((e) => e.enemy));
    expect([...hit].sort()).toEqual([0, 1]);
  });
  it.each(['axe', 'sword'] as ItemId[])('衝天で浮かせた敵へは、跳び上がって切り上げ、外さない（%s）', (item) => {
    field([['howitzer', 0, 13]], item);
    run(0.1);
    g.wait.armR = item === 'axe' ? 99 : 0;
    g.wait.armL = item === 'axe' ? 0 : 99;
    g.enemies[0].parts.core = 99999;
    g.inv.arts.set[0] = 'lift';
    stepGame(g, { ...emptyInput(), art: 0 }, 1 / 60);
    run(0.6);
    expect(g.enemies[0].air).toBeGreaterThan(4);
    let top = 0;
    const events = Array.from({ length: 11 }, () => {
      const out = run(0.1, { fire: true });
      top = Math.max(top, g.player.pos.y);
      return out;
    }).flat();
    expect(of(events, 'swing')[0].move).toBe('leap');
    expect(of(events, 'swingHit').length).toBeGreaterThan(0);
    for (const e of of(events, 'swingHit')) expect(e.hits).toBe(1);
    expect(top).toBeGreaterThan(4);
  });
  it('斬って倒すと切り口の向きが付き、撃って倒したときは付かない', () => {
    field([['howitzer', 0, 11]], 'axe');
    g.enemies[0].parts.core = 10;
    g.lock.enemy = 0;
    g.lock.part = 'core';
    g.wait.armR = 99;
    const [down] = of(run(1.2, { fire: true }), 'enemyDown');
    expect(Math.abs(down.cut!.tilt)).toBeGreaterThan(1);
    expect(down.cut!.clean).toBe(false);
    field([['crawler', 0, 20]]);
    expect(of(run(4, { fire: true }), 'enemyDown')[0].cut).toBeUndefined();
  });
  it('槌と盾は刃がないので、斬らずに潰す。属性は重になる', () => {
    for (const [arm, flat] of [['kilnMaul', true], ['towerShield', false]] as const) {
      field([['howitzer', 0, 9]], arm);
      g.enemies[0].parts.core = 10;
      g.lock.enemy = 0;
      g.lock.part = 'core';
      g.wait.armR = 99;
      const events = run(1.6, { fire: true });
      const [down] = of(events, 'enemyDown');
      expect(down.cut).toBeUndefined();
      expect(down.crush).toMatchObject({ flat });
      expect(of(events, 'damage')[0].attr).toBe('gravity');
    }
  });
  const both = () => {
    field([['howitzer', 0, 12]], 'sword');
    equip(g.inv, g.inv.parts.find((p) => p.item === 'axe')!);
    applyLoadout(g);
    g.enemies[0].parts.core = 1e6;
  };
  it('両手に持つと、剣で続けて斬ってから斧でとどめを刺し、同時には振らない', () => {
    both();
    const events: [string, number][] = [];
    for (let i = 0; i < 60 * 8; i++) {
      for (const e of of(stepGame(g, { ...emptyInput(), fire: true }, 1 / 60), 'swing')) events.push([e.arm, i]);
      expect(g.swing.armR.left > 0 && g.swing.armL.left > 0).toBe(false);
    }
    const order = events.map(([a]) => (a === 'armR' ? '剣' : '斧')).join('');
    expect(order).toMatch(/^剣剣+斧剣剣+斧/);
    expect(order).not.toContain('斧斧');
  });
  it('組み合わせで振り方が変わり、斧だけなら叩き割りと薙ぎ払いを交互に出す', () => {
    const moves = (seconds: number, arm: string) => of(run(seconds, { fire: true }), 'swing').filter((e) => e.arm === arm).map((e) => e.move);
    field([['howitzer', 0, 12]], 'axe');
    g.enemies[0].parts.core = 1e6;
    expect(moves(5, 'armL').slice(0, 2)).toEqual(['chop', 'sweep']);
    field([['howitzer', 0, 12]], 'sword');
    g.enemies[0].parts.core = 1e6;
    const alone = moves(1.4, 'armR');
    both();
    expect(moves(1.4, 'armR')).not.toEqual(alone);
  });
  it('銃と斧なら、離れた敵には前へ進んだときだけ突っ込み、届く敵にはその場で振る', () => {
    const swings = (z: number, input: Partial<Input>, set = () => {}) => {
      field([['howitzer', 0, z]], 'axe');
      g.enemies[0].parts.core = 1e6;
      set();
      const events = run(0.7, { fire: true, ...input });
      return { n: of(events, 'swing').length, hits: of(events, 'swingHit').map((e) => e.hits) };
    };
    expect(swings(22, {}).n).toBe(0);
    expect(swings(22, { moveY: 1 })).toEqual({ n: 1, hits: [1] });
    expect(swings(9, {})).toEqual({ n: 1, hits: [1] });
    // 突っ込めない状態では、離れたまま空振りしない
    expect(swings(22, { moveY: 1 }, () => { g.player.overheated = true; g.player.energy = 0; }).n).toBe(0);
    // 倒して次の敵を狙うまでの間も、空を斬らない
    expect(swings(22, {}, () => { g.enemies[0].mode = 'dead'; g.enemies[0].respawn = 99; }).n).toBe(0);
  });
  it('剣を振っている間は、左腕の砲を撃たない', () => {
    g.enemies[0].parts.core = 1e6;
    for (let i = 0; i < 300; i++) {
      const busy = g.swing.armR.left > 1 / 60;
      const events = stepGame(g, { ...emptyInput(), fire: true }, 1 / 60);
      if (busy) expect(of(events, 'fire')).toHaveLength(0);
    }
  });
  it('試作用の剣と斧は、続きから遊ぶ人にも一度だけ渡す', () => {
    const inv = createInventory();
    giveTrial(inv);
    const back = deserialize(serialize(inv))!;
    giveTrial(back);
    for (const i of ['sword', 'axe']) expect(back.parts.filter((p) => p.item === i)).toHaveLength(1);
  });
});

describe('敵の再出現', () => {
  it('上空から降り、着くまでは狙われず、傷つかない。気づいても静か', () => {
    field([['howitzer', 0, 30]]);
    Object.assign(g.enemies[0], { mode: 'dead', respawn: 0.01, stun: 0 });
    run(0.1);
    const e = g.enemies[0];
    expect(e.pos.y).toBeGreaterThan(40);
    expect(g.lock.enemy).toBeNull();
    const events = run(cfg.arrive.time + 1.5, { fire: true });
    expect(of(events, 'enemyArrive')).toHaveLength(1);
    expect(e.pos.y).toBe(0);
    expect(of(events, 'enemyAlert').every((k) => k.quiet)).toBe(true);
  });
});

describe('真っ二つ', () => {
  it('面の両側に正しく分かれ、表面積は変わらない', () => {
    const root = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), new THREE.MeshToonMaterial());
    box.position.set(3, 2, 1);
    root.add(box);
    const n = new THREE.Vector3(0.4, 0.9, 0).normalize();
    const parts = split(root, new THREE.Vector3(3, 2.2, 1), n);
    let area = 0;
    parts.forEach((g, side) => {
      const p = g.getAttribute('position');
      const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < p.count; i += 3) {
        v.forEach((k, j) => k.fromBufferAttribute(p, i + j));
        for (const k of v) expect(k.dot(n) * (side ? -1 : 1)).toBeGreaterThan(-1e-5);
        area += new THREE.Triangle(v[0], v[1], v[2]).getArea();
      }
    });
    expect(area).toBeCloseTo(2 * 2 * 2 + 4 * 2 * 4, 3);
  });
});

describe('噴進大剣', () => {
  const swingFor = (sec: number) => {
    const out: GameEvent[] = [];
    for (let i = 0; i < sec * 60; i++) out.push(...stepGame(g, { ...emptyInput(), fire: true }, 1 / 60));
    return out;
  };
  const armed = (z: number) => {
    field([['howitzer', 0, z]], 'greatBlade');
    g.enemies[0].parts.core = 1e6;
    g.enemies[0].parts.armR = 1e6;
    g.enemies[0].stun = 99;
  };

  it('両手で持つので左腕は使えず、左腕の重さも掛からない', () => {
    armed(12);
    expect(g.stats.armL.melee).toBeUndefined();
    const light = deriveStats(g.inv).mass;
    equip(g.inv, g.inv.parts.find((p) => p.item === 'axe')!);
    expect(deriveStats(g.inv).mass).toBe(light);
    const out = swingFor(4);
    expect(out.some((e) => e.type === 'fire' || (e.type === 'swing' && e.arm === 'armL'))).toBe(false);
    expect(out.filter((e) => e.type === 'swing').slice(0, 3).map((e) => (e as { move: string }).move)).toEqual(['mow', 'reap', 'quake']);
  });

  it('振るたびにエネルギーを使い、遠くからでも飛び込む', () => {
    armed(36);
    const { energy } = g.player;
    const out = swingFor(0.1);
    expect(out.some((e) => e.type === 'swing')).toBe(true);
    expect(g.player.energy).toBeLessThan(energy - 30);
    expect(swingFor(0.6).some((e) => e.type === 'swingHit' && e.hits > 0)).toBe(true);
    expect(g.player.hp).toBe(g.player.maxHp);
  });

  it('エネルギーが切れると、遅く弱い振りになって腕が傷むが、それで大破はしない', () => {
    armed(9);
    Object.assign(g.player, { energy: 0, overheated: true, hp: 5 });
    const [first] = swingFor(0.1).filter((e) => e.type === 'swing');
    expect(first).toMatchObject({ move: 'drag', tired: true });
    const out = swingFor(1.1);
    expect(out.find((e) => e.type === 'strain')).toBeDefined();
    expect(g.player.hp).toBeGreaterThanOrEqual(1);
    expect(g.player.down).toBe(0);
  });

  it('左手で荷を抱えていても、重さに負ける', () => {
    armed(9);
    g.inv.cargo.hand = { ...g.inv.parts[0], uid: 999 };
    expect(swingFor(0.1).find((e) => e.type === 'swing')).toMatchObject({ tired: true });
  });
});


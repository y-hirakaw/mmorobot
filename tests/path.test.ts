import { describe, expect, it } from 'vitest';
import { createEnemy, type EnemyType } from '../src/core/enemy';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { clearWalk, wayTo } from '../src/core/path';
import { blocked, createWorld, floorAt, wallBetween, type Block, type World } from '../src/core/world';

const wall = (over: Partial<Block> = {}): Block => ({ id: 0, x: 0, z: 20, hx: 16, hz: 3, h: 14, ...over });
const field = (type: EnemyType, z: number, blocks: Block[]): Game => {
  const g = createGame(5, createInventory());
  g.world = { radius: 200, blocks };
  g.enemies = [createEnemy(0, type, 0, z)];
  g.enemies[0].mode = 'fight';
  g.player.pos = { x: 0, y: 0, z: 0 };
  g.player.maxHp = g.player.hp = 1e9;
  return g;
};
const run = (g: Game, sec: number, stop: () => boolean = () => false) => {
  for (let i = 0; i < sec * 60; i++) {
    g.player.vel = { x: 0, y: 0, z: 0 };
    stepGame(g, emptyInput(), 1 / 60);
    if (stop()) return i / 60;
  }
  return Infinity;
};

describe('建物の迂回', () => {
  it('まっすぐ行けるときは口を出さず、壁があれば横へ向かう', () => {
    const w: World = { radius: 200, blocks: [wall()] };
    expect(wayTo(w, { x: 60, y: 0, z: 40 }, { x: 60, y: 0, z: 0 }, 2.6)).toBeNull();
    const d = wayTo(w, { x: 0, y: 0, z: 40 }, { x: 0, y: 0, z: 0 }, 2.6)!;
    expect(Math.abs(d.x)).toBeGreaterThan(0.5);
  });
  it('コの字の奥にいても、壁に引っかからず出てくる', () => {
    const cup = [wall({ hp: undefined }), wall({ id: 1, x: -16, z: 33, hx: 3, hz: 14 }), wall({ id: 2, x: 16, z: 33, hx: 3, hz: 14 })];
    const g = field('crawler', 34, cup);
    expect(run(g, 14, () => Math.hypot(g.enemies[0].pos.x, g.enemies[0].pos.z) < 8)).toBeLessThan(14);
  });
  it('本物の地形で、どこからでもたどり着く道がある', () => {
    for (const id of ['waste', 'valley', 'graveyard'] as const) {
      const w = createWorld(id);
      let ok = 0;
      for (let k = 0; k < 24; k++) {
        const p = { x: Math.sin(k * 2.4) * (50 + k * 7), y: 0, z: Math.cos(k * 2.4) * (50 + k * 7) };
        if (w.blocks.some((b) => Math.abs(p.x - b.x) < b.hx + 3 && Math.abs(p.z - b.z) < b.hz + 3)) { ok++; continue; }
        const to = w.site!;
        for (let i = 0; i < 900 && Math.hypot(p.x - to.x, p.z - to.z) > 5; i++) {
          const d = wayTo(w, p, { x: to.x, y: 0, z: to.z }, 2.6) ?? (() => { const l = Math.hypot(to.x - p.x, to.z - p.z); return { x: (to.x - p.x) / l, z: (to.z - p.z) / l }; })();
          p.x += d.x; p.z += d.z;
        }
        if (Math.hypot(p.x - to.x, p.z - to.z) <= 5) ok++;
      }
      expect(ok, id).toBeGreaterThanOrEqual(23);
    }
  });
  it('道を探すのは速い', () => {
    const w = createWorld('valley');
    const t = performance.now();
    for (let i = 0; i < 60; i++) wayTo(w, { x: -150 + i, y: 0, z: 150 }, { x: 120, y: 0, z: -120 + i * 4 }, 2.6);
    expect((performance.now() - t) / 60).toBeLessThan(12);
  });
});

describe('壊れる建物', () => {
  it('隠れた相手には、見える所へ回り込むか、建物を壊して迫る', () => {
    const g = field('howitzer', 45, [wall({ hp: 900 })]);
    const seen = () => !blocked(g.world, { ...g.enemies[0].pos, y: 6 }, { x: 0, y: 4.8, z: 0 });
    expect(seen()).toBe(false);
    expect(run(g, 15, seen)).toBeLessThan(15);
  });
  it('屋根に逃げても、下の建物が崩されて落ちる', () => {
    const roof = wall({ x: 0, z: 0, hx: 6, hz: 6, h: 12, hp: 700 });
    const g = field('crawler', 25, [roof]);
    g.player.pos.y = 12;
    expect(run(g, 25, () => g.world.blocks.length === 0)).toBeLessThan(25);
    for (let i = 0; i < 180; i++) stepGame(g, emptyInput(), 1 / 60);
    expect(floorAt(g.world, g.player.pos)).toBe(0);
    expect(g.player.pos.y).toBeLessThan(1);
  });
  it('巨砲は建物を踏み潰して進む', () => {
    const g = field('colossus', 60, [wall({ z: 30, hp: 900 })]);
    g.enemies[0].parts.armR = g.enemies[0].parts.armL = 0;
    expect(run(g, 25, () => g.world.blocks.length === 0)).toBeLessThan(25);
  });
  it('街の建物と、耐久の無い建物は壊れない', () => {
    expect(createWorld('town').blocks.every((b) => b.hp === undefined)).toBe(true);
    expect(createWorld('waste').blocks.every((b) => b.kind || b.hp! > 200)).toBe(true);
  });
  it('撃たれている間は、持ち場を離れても追ってくる', () => {
    const g = field('watcher', 60, []);
    g.enemies[0].home = { x: 0, y: 0, z: 400 };
    g.enemies[0].provoked = 5;
    run(g, 1);
    expect(g.enemies[0].mode).toBe('fight');
    run(g, 6);
    expect(g.enemies[0].mode).not.toBe('fight');
  });
  it('いちばん手前の壁に当たる', () => {
    const w: World = { radius: 99, blocks: [wall({ id: 1, z: 40 }), wall({ id: 2, z: 20 })] };
    expect(wallBetween(w, { x: 0, y: 3, z: 0 }, { x: 0, y: 3, z: 60 })!.block.id).toBe(2);
    expect(clearWalk(w, { x: 0, z: 0 }, { x: 0, z: 60 }, 2)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/core/events';
import { alive, createEnemy, damagePart, enemyDef, type PartId } from '../src/core/enemy';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { distXZ, vec } from '../src/core/math';
import { createWorld, mapDef } from '../src/core/world';

const DT = 1 / 60;
const p = enemyDef({ type: 'reeler' }).special as unknown as Record<string, number>;
const HANDS: PartId[] = ['armR', 'armL', 'head'];
type Foe = Extract<GameEvent, { type: 'foe' }>;

/** 帯繰りが z=30、組みかけはその横。自機は原点で、撃たれても倒れない */
function field(halves = 0, torn: PartId[] = []): Game {
  const g = createGame(1, { ...createInventory(), place: { map: 'waste', at: [0, 4, 0] } });
  g.world = { radius: 1000, blocks: [] };
  g.player.pos = vec();
  Object.assign(g.player, { hp: 1e7, maxHp: 1e7 });
  g.enemies = [createEnemy(0, 'reeler', 0, 34, 0), ...Array.from({ length: halves }, (_, i) => Object.assign(createEnemy(i * 3 + 3, 'halfling', i * 8 - 6, 32, 1), { id: i + 1 }))];
  for (const e of g.enemies) e.mode = 'fight';
  for (const k of torn) g.enemies[0].parts[k] = 0;
  return g;
}
function run(g: Game, seconds: number, each: (c: Foe) => void = () => {}, input: () => Input = emptyInput) {
  const cues: Foe[] = [];
  for (let i = 0; i < seconds * 60; i++) for (const ev of stepGame(g, input(), DT)) if (ev.type === 'foe') {
    cues.push(ev);
    each(ev);
  }
  return cues;
}
const count = (list: Foe[], cue: string) => list.filter((c) => c.cue === cue).length;
const hands = (g: Game) => g.enemies.slice(1).reduce((n, e) => n + HANDS.filter((k) => alive(e, k)).length, 0);

describe('帯繰り', () => {
  it('1体だけなら、帯を巻いて引き寄せ、口で挟んで吐き出す', () => {
    const g = field();
    let at = Infinity;
    let spat = false;
    const cues = run(g, 7, (c) => {
      if (c.cue === 'bite') at = Math.min(at, distXZ(g.player.pos, g.enemies[0].pos));
      if (c.cue === 'spit') spat = true;
    });
    expect(cues.find((c) => c.cue === 'lay')!.to!.x).toBe(-1);
    expect(at).toBeLessThan(p.bite + 0.5);
    expect(spat).toBe(true);
    // 吐き出されたあとは、はっきり離れている
    expect(distXZ(g.player.pos, g.enemies[0].pos)).toBeGreaterThan(p.bite + 6);
  });
  it('口が閉じ始めてからでも、跳べば外せる', () => {
    const g = field();
    let up = false;
    const cues = run(g, 7, (c) => {
      if (c.cue !== 'snap' || up) return;
      up = true;
      g.player.pos.y = 5;
    });
    expect(up).toBe(true);
    expect(cues.findIndex((c) => c.cue === 'snap')).toBeLessThan(cues.findIndex((c) => c.cue === 'stop'));
    expect(count(cues, 'bite')).toBe(0);
  });
  it('帯は、横へ出れば外せる', () => {
    const g = field();
    const cues = run(g, 6, () => {}, () => ({ ...emptyInput(), moveX: 1 }));
    expect(count(cues, 'flow')).toBeGreaterThan(3);
    expect(count(cues, 'bite')).toBe(0);
  });
  it('巻き胴をもがれると、流れている帯もその場で止まり、二度と敷けない', () => {
    const g = field();
    run(g, p.first + p.lay + 0.6);
    expect(g.enemies[0].mem.phase).toBe(2);
    damagePart(g.enemies[0], 'armR', 1e6, vec(0, 0, 1), []);
    const was = g.player.pos.z;
    const cues = run(g, 8);
    expect(Math.abs(g.player.pos.z - was)).toBeLessThan(1);
    expect(count(cues, 'lay') + count(cues, 'flow')).toBe(0);
  });
  it('部品の箱が残っている間だけ、部品を放る', () => {
    expect(count(run(field(), 8), 'toss')).toBeGreaterThan(1);
    expect(count(run(field(0, ['armL']), 8), 'toss')).toBe(0);
  });
  it('止められたり倒されたりすると、帯は運ばなくなる', () => {
    const g = field();
    run(g, p.first + p.lay + 0.6);
    damagePart(g.enemies[0], 'core', 1e6, vec(0, 0, 1), []);
    const was = g.player.pos.z;
    run(g, 1);
    expect(Math.abs(g.player.pos.z - was)).toBeLessThan(0.1);
  });
});

describe('帯繰りと組みかけ', () => {
  /** 2体の組みかけが仕上がるまでの速さ */
  const grown = (torn: PartId[], seconds = 6) => {
    const g = field(2, torn);
    const before = hands(g);
    run(g, seconds);
    return hands(g) - before;
  };
  it('組みかけが近くに居ると、帯の向きが変わり、送り出す', () => {
    const cues = run(field(2), 4);
    expect(cues.find((c) => c.cue === 'lay')!.to!.x).toBe(1);
  });
  it('帯が生きている間は組みかけが早く仕上がる。巻き胴か箱をもぐと、それが止まる', () => {
    const all = grown([]);
    expect(all).toBeGreaterThanOrEqual(grown(['armR']) + 2);
    expect(all).toBeGreaterThanOrEqual(grown(['armL']) + 2);
  });
  it('帯に乗った組みかけは、部品を付けている間も止まらずに詰めてくる', () => {
    /** 付けている間に進んだ距離 */
    const slid = (torn: PartId[]) => {
      const g = field(2, torn);
      let sum = 0;
      for (let i = 0; i < 6 * 60; i++) {
        const was = g.enemies.slice(1).map((e) => ({ z: e.pos.z, fit: e.mem.phase === 1 }));
        stepGame(g, emptyInput(), DT);
        g.enemies.slice(1).forEach((e, k) => { if (was[k].fit && e.mem.phase === 1) sum += was[k].z - e.pos.z; });
      }
      return sum;
    };
    expect(slid([])).toBeGreaterThan(slid(['armR']) + 10);
  });
  it('配れる部品には限りがあり、待ち続けても増えない', () => {
    const g = field(2);
    const e = g.enemies[0];
    for (let i = 0; i < 12; i++) {
      run(g, 6);
      for (const h of g.enemies.slice(1)) {
        for (const k of HANDS) if (alive(h, k)) h.parts[k] = 0;
        h.parts.core = 1e6;
      }
    }
    expect(e.mem.stock).toBeGreaterThanOrEqual(0);
    run(g, 20);
    expect(hands(g)).toBeLessThanOrEqual(p.stock);
  });
  it('鳴り町では、どの帯繰りの近くにも組みかけの群れが居て、棟に埋もれない', () => {
    const { groups } = mapDef('yard');
    const world = createWorld('yard');
    for (const r of groups.filter((g) => g.type === 'reeler')) {
      expect(groups.some((h) => h.type === 'halfling' && Math.hypot(h.x - r.x, h.z - r.z) < p.call)).toBe(true);
      expect(world.blocks.some((b) => Math.abs(r.x - b.x) < b.hx + 4 && Math.abs(r.z - b.z) < b.hz + 4)).toBe(false);
      // 街の帯が届かない床に立つ（W53）
      expect(world.belts!.some((b) => Math.abs(r.x - b.x) < b.hx + 3)).toBe(false);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { wrapAngle } from '../src/core/math';
import { nextPart } from '../src/core/targeting';

/** 自機のまわりに敵を置く。向きは度で、右が + */
function ring(...spots: [deg: number, far: number, mode?: 'fight' | 'idle'][]): Game {
  const g = createGame(5, { ...createInventory(), place: { map: 'waste', at: [0, 0, 0] } });
  g.world.blocks = [];
  const pool = g.enemies.filter((e) => e.type === 'watcher' || e.type === 'hound');
  g.enemies = spots.map(([deg, far, mode = 'fight'], id) => {
    const a = (-deg * Math.PI) / 180;
    const e = Object.assign(pool[id], { id, mode, provoked: 99, stun: 99 });
    Object.assign(e.pos, { x: Math.sin(a) * far, z: Math.cos(a) * far });
    return e;
  });
  Object.assign(g.player, { yaw: 0, hp: 1e6, maxHp: 1e6 });
  g.lock.enemy = 0;
  return g;
}
const press = (g: Game, input: Partial<Input>) => void stepGame(g, { ...emptyInput(), ...input }, 1 / 60);

describe('狙う相手の選び方', () => {
  it('右へ替えると、右回りに真横、真後ろ、左の敵へ順に移る', () => {
    const g = ring([0, 30], [90, 30], [180, 30], [-90, 30]);
    const seen: (number | null)[] = [];
    for (let i = 0; i < 4; i++) { press(g, { side: 1 }); seen.push(g.lock.enemy); }
    expect(seen).toEqual([1, 2, 3, 0]);
    press(g, { side: -1 });
    expect(g.lock.enemy).toBe(3);
  });
  it('襲ってきている敵がほかに居れば、気づいていない敵は飛ばす', () => {
    const g = ring([0, 30], [40, 30, 'idle'], [120, 40]);
    press(g, { side: 1 });
    expect(g.lock.enemy).toBe(2);
  });
  it('真後ろの敵を選ぶと、0.5秒以内に向き直る', () => {
    const g = ring([0, 30], [175, 30]);
    press(g, { pick: { enemy: 1, part: null } });
    for (let i = 0; i < 30; i++) press(g, {});
    expect(g.lock.enemy).toBe(1);
    expect(Math.abs(wrapAngle(g.player.yaw - Math.atan2(g.enemies[1].pos.x, g.enemies[1].pos.z)))).toBeLessThan(0.15);
  });
  it('自分で選んだ敵からは、近くで襲われても勝手に移らない', () => {
    const g = ring([0, 20], [20, 40, 'idle']);
    press(g, { pick: { enemy: 1, part: 'core' } });
    for (let i = 0; i < 20; i++) press(g, {});
    expect([g.lock.enemy, g.lock.part]).toEqual([1, 'core']);
  });
  it('ロックを切っていても、選べば狙い始める', () => {
    const g = ring([0, 20]);
    Object.assign(g.lock, { enabled: false, enemy: null });
    press(g, { pick: { enemy: 0, part: null } });
    expect(g.lock.enabled && g.lock.enemy === 0).toBe(true);
  });
  it('部位は順に回り、もいだ部位は飛ばす。端まで来ても、ほかの敵へは移らない', () => {
    const g = ring([0, 30], [30, 30]);
    const [e] = g.enemies;
    const first = g.lock.part;
    const seen = new Set<string>();
    let at = first;
    do { seen.add(at); at = nextPart(e, at, 1); } while (at !== first && seen.size < 9);
    expect(at).toBe(first);
    expect(seen.size).toBeGreaterThan(1);
    for (let i = 0; i < 5; i++) press(g, { partX: 1 });
    expect(g.lock.enemy).toBe(0);
  });
});

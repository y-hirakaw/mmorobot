import { describe, expect, it } from 'vitest';
import player from '../src/data/player.json';
import { vec } from '../src/core/math';
import { blocked, collide, createWorld, mapDef, type MapId, type World } from '../src/core/world';

/** 鳴り町のダンジョン「通し場」の、形ごとの約束（docs/memo/yard-dungeon.md） */
const START = [0, -118];
const GATE = [0, 138];
const world = (id: MapId, form: string) => createWorld(id, form);
/** 機体の太さのまま歩ける、いちばん短い道のり。2mのマス目で、斜めも使う */
function walk(w: World, from: number[], to: number[]): number {
  const S = 2;
  const key = (x: number, z: number) => `${x},${z}`;
  const free = (x: number, z: number) => {
    const at = vec(x, 0, z);
    collide(w, at, vec(), player.radius);
    return Math.hypot(at.x - x, at.z - z) < 1e-6;
  };
  const best = new Map([[key(from[0], from[1]), 0]]);
  let edge: [number, number, number][] = [[0, from[0], from[1]]];
  while (edge.length) {
    edge.sort((a, b) => b[0] - a[0]);
    const [d, x, z] = edge.pop()!;
    if (x === to[0] && z === to[1]) return d;
    if (d > best.get(key(x, z))!) continue;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
      const [nx, nz, nd] = [x + a * S, z + b * S, d + Math.hypot(a, b) * S];
      if ((!a && !b) || nd >= (best.get(key(nx, nz)) ?? Infinity) || !free(nx, nz)) continue;
      best.set(key(nx, nz), nd);
      edge.push([nd, nx, nz]);
    }
  }
  return Infinity;
}

describe('通し場の2つの形', () => {
  it('Aは主まで早く、Bは遠い', () => {
    const [a, b] = ['a', 'b'].map((f) => walk(world('weave', f), START, GATE));
    expect(a).toBeLessThan(b - 10);
  });
  it('Aの1枚目は端まで見通せ、2枚目は先が見えない', () => {
    const see = (w: World, a: number[], b: number[]) => !blocked(w, vec(a[0], 8, a[1]), vec(b[0], 8, b[1]));
    expect(see(world('lane', 'a'), START, [0, 118])).toBe(true);
    const w = world('weave', 'a');
    // 入口からも、その先の1本目の折れ目からも、主の口は見えない
    for (const at of [START, [0, -62], [-40, -62], [-40, 0], [-40, 20]]) expect(see(w, at, GATE), String(at)).toBe(false);
  });
  it('箱と敵の当たりはBだけ。Aの組みかけは、奥へ行くほど減らずにそろう', () => {
    const of = (f: string) => (['lane', 'weave'] as const).map((id) => mapDef(id, f));
    expect(of('a').flatMap((d) => d.buildings!).filter((b) => b.kind === 'crate')).toHaveLength(0);
    expect(of('b').flatMap((d) => d.buildings!).filter((b) => b.kind === 'crate').length).toBeGreaterThanOrEqual(4);
    const fits = of('a').flatMap((d) => d.groups.filter((g) => g.type === 'halfling').sort((p, q) => p.z - q.z).map((g) => g.make!.fit!));
    expect(fits).toEqual([...fits].sort());
    expect(fits.at(-1)).toBe(3);
  });
});

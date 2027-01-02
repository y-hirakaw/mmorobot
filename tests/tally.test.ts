import { describe, expect, it } from 'vitest';
import arts from '../src/data/arts.json';
import items from '../src/data/items';
import { ART_IDS, type ArtId } from '../src/core/arts';
import { createEnemy } from '../src/core/enemy';
import { createGame, stepGame } from '../src/core/game';
import { emptyInput } from '../src/core/input';
import { createInventory, itemDef, type ItemId } from '../src/core/inventory';
import { createKanade } from '../src/core/kanade';
import { kanadeInventory } from '../src/core/kanadeTrial';
import { Beat, BEAT, clash, count, dodge, leading, rise, type Total } from '../src/ui/tally';

/** その技を sec 秒の間に1回だけ使い（again なら半ばでもう1回）、当たった分を返す */
function uses(id: ArtId, sec: number, again = false, tempo = 0) {
  // クロスブレイズは近接武器が要る
  const inv = tempo || id === 'cross' ? kanadeInventory() : createInventory();
  for (const a of ART_IDS) inv.arts.learned[a] = 1;
  inv.arts.set[0] = id;
  const g = createGame(3, inv);
  if (tempo) g.kanade = Object.assign(createKanade(), { tempo, hold: 9 });
  g.world = { radius: 999, blocks: [] };
  g.enemies = [Object.assign(createEnemy(0, 'howitzer', 0, id === 'shards' ? 30 : 9, 0, { hp: 1000, damage: 0 }), { stun: 999 })];
  Object.assign(g.player.pos, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  const out = [];
  // 狙いが付くまで待つ
  for (let i = 0; i < 20; i++) stepGame(g, emptyInput(), 1 / 60);
  for (let i = 0; i < sec * 60; i++) {
    if (again && i === sec * 30) g.casting.wait = {};
    Object.assign(g.player, { energy: g.player.maxEnergy, overheated: false });
    out.push(...stepGame(g, { ...emptyInput(), art: i === 0 || (again && i === sec * 30) ? 0 : -1 }, 1 / 60));
  }
  return out.flatMap((e) => (e.type === 'damage' ? [{ use: e.use, echo: !!e.echo }] : []));
}

describe('ダメージの数字', () => {
  it('技の1回ごと、敵ごとに足し、2発から出す。次に使った分や、ほかの敵とは混ざらない', () => {
    const list: Total[] = [];
    count(list, 5, 1, 100);
    expect(leading(list, 1)).toBe(null);
    count(list, 5, 1, 30);
    count(list, 5, 2, 9);
    expect([leading(list, 1)?.sum, leading(list, 2)]).toEqual([130, null]);
    count(list, 8, 1, 7);
    expect(leading(list, 1)?.sum).toBe(130);
    count(list, 8, 1, 7);
    expect(leading(list, 1)?.sum).toBe(14);
  });
  it('まとまって出る武器には、すべて合計の印が付いている。1発ずつの武器には付けない', () => {
    for (const id of Object.keys(items) as ItemId[]) {
      const w = itemDef(id).weapon;
      if (w) expect([id, !!w.tally]).toEqual([id, (w.pellets ?? 1) > 1]);
    }
    expect(Object.entries(arts.list).filter(([, a]) => 'tally' in a).map(([id]) => id).sort()).toEqual(['chain', 'chainRush', 'compress', 'cross', 'finale', 'pillar', 'rondo', 'salvo', 'shards', 'starFall', 'starRing', 'storm', 'surge']);
  });
  it('技の番号は、1回の間ずっと同じで、次に使うと変わる。残像の分も同じ番号になる', () => {
    for (const id of ['storm', 'shards', 'pillar', 'cross'] as const) {
      const list = uses(id, 1.8);
      expect([id, list.length > 1, new Set(list.map((k) => k.use)).size, list[0]?.use !== undefined]).toEqual([id, true, 1, true]);
    }
    expect(new Set(uses('storm', 4, true).map((k) => k.use)).size).toBe(2);
    expect(uses('press', 1).every((k) => k.use === undefined)).toBe(true);
    for (const id of ['rondo', 'chainRush', 'salvo'] as const) {
      const list = uses(id, 1.6, false, 100);
      expect([id, list.some((k) => k.echo), new Set(list.map((k) => k.use)).size]).toEqual([id, true, 1]);
    }
    expect(uses('finale', 1.6, false, 100)).toHaveLength(4);
  });
  it('速い連射は0.12秒ごとに1つにまとめ、どの分も落とさない。同時に当たった散弾は1つになる', () => {
    const b = new Beat<number>();
    const out: number[] = [];
    for (let i = 0; i < 80; i++) {
      if (i < 60 && i % 3 === 0) b.push(i, 10);
      const k = b.step(1 / 60);
      if (k) out.push(k.amount);
    }
    expect(out.reduce((a, n) => a + n)).toBe(200);
    expect(out.length).toBeLessThanOrEqual(Math.ceil(1 / BEAT) + 1);
    const s = new Beat<string>();
    for (const [name, n] of [['a', 20], ['b', 45], ['c', 20]] as const) s.push(name, n);
    expect(s.step(0)).toEqual({ hit: 'b', amount: 85, best: 45 });
    expect(s.step(1)).toBe(null);
  });
  it('重なる物の上か下へずらす。つかえたら null', () => {
    const box = (y: number) => ({ x: 50, y, w: 40, h: 20 });
    expect(rise(box(200), [], 400)).toBe(200);
    const y = rise(box(200), [box(195), box(174)], 400)!;
    expect([box(195), box(174)].some((k) => clash(k, box(y)))).toBe(false);
    expect(y).toBeLessThan(174);
    expect(rise(box(20), [box(20)], 400)).toBe(null);
    expect(rise(box(200), [box(195)], 400, true)).toBeGreaterThan(200);
    expect(rise(box(380), [box(380)], 400, true)).toBe(null);
    // 合計は近い側へよけ、遠くへ飛ぶくらいなら null
    const band = { x: 50, y: 200, w: 300, h: 24 };
    expect(dodge(box(192), [band], 400, 48, 0)).toBeLessThan(192);
    expect(dodge(box(208), [band], 400, 48, 0)).toBeGreaterThan(208);
    expect(dodge(box(199), [band], 400, 48, 20)).toBeGreaterThan(200);
    expect(dodge(box(200), [{ ...band, h: 200 }], 400, 48, 0)).toBe(null);
  });
});

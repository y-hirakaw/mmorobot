import { describe, expect, it } from 'vitest';
import { createEnemy, damagePart, enemyDef, partPos, stepEnemy, type Enemy, type PartId } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { ACT, FLOW, HOLES, holeOf, PULL, REST, SIZE } from '../src/core/foes/gauger';
import type { Params } from '../src/core/foes';
import { kitOf } from '../src/core/gauge';
import { applyLoadout, createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory, startBody, startPicks, type ItemId } from '../src/core/inventory';
import { makeRng, vec, type Vec3 } from '../src/core/math';
import player from '../src/data/player.json';
import { createWorld, mapDef, type MapId } from '../src/core/world';

const P = enemyDef({ type: 'gauger' }).special as unknown as Params;
const DT = 1 / 60;
const foe = (...torn: PartId[]) => {
  const e = createEnemy(0, 'gauger', 0, 20);
  e.mode = 'fight';
  torn.forEach((p) => damagePart(e, p, 99999, vec(0, 0, 1), []));
  return e;
};
function run(e: Enemy, seconds: number, at: (t: number, e: Enemy) => Vec3, seed = 5, world = createWorld('proof')) {
  const hits: number[] = [];
  const events: GameEvent[] = [];
  const rng = makeRng(seed);
  for (let i = 0; i < seconds * 60; i++) stepEnemy(e, { pos: at(i * DT, e), vel: vec(), height: 4.8, active: true }, DT, world, rng, () => {}, events, { hurt: (n) => hits.push(n), shove: () => {} });
  const cues = (c: string) => events.filter((k): k is Extract<GameEvent, { type: 'foe' }> => k.type === 'foe' && k.cue === c);
  return { hits, cues, world };
}
/** その確かめだけを、いま始めた所 */
const begun = (kind: number, more: object = {}) => {
  const e = foe();
  Object.assign(e.mem, { phase: ACT, left: 9, last: kind, a0: 0, a1: 0, a2: 0, to: 20, got: 0, dry: 0 }, kind === SIZE ? { s: 1, st: 0, sd: -1, sh: 0, sz: 25, hole: 0 } : kind === PULL ? { g: 1, gt: 0, gz: -8, gy: 0 } : { f: 1, ft: 0, fd: -1, fh: 0 }, more);
  return e;
};

describe('検め手の寸法', () => {
  const at: Record<number, Vec3> = { 0: vec(P.side, 0, -8), 1: vec(-P.side, 0, -8), 2: vec(0, P.sill + 1, -8), 3: vec(0, 0, -8) };
  it('空いた所に居れば当たらず、ほかの所では1回だけ当たる', () => {
    for (let hole = 0; hole < HOLES; hole++) for (const where of [0, 1, 2, 3]) {
      const { hits } = run(begun(SIZE, { hole }), 4, () => at[where]);
      expect(hits.length, `${hole} の枠に ${where}`).toBe(hole === where || (hole === 3 && where < 2) ? 0 : 1);
    }
  });
  it('枠の外へ回り込める隙間は無く、レールの端まで届く', () => {
    const wall = Math.min(...createWorld('proof').blocks.filter((b) => b.kind === 'hull' && b.hz > 100).map((b) => Math.abs(b.x) - b.hx));
    for (const k of [2, 3]) expect(Math.abs(holeOf(P, k)[0])).toBeGreaterThan(wall - player.radius);
    expect(run(begun(SIZE), 5, () => vec(-16, 0, -56)).hits).toHaveLength(1);
  });
  it('真下に潜っても、枠は体を通り抜けていく', () => {
    const e = begun(SIZE, { s: 0, phase: 0, left: 0, last: PULL, a0: 99 });
    expect(run(e, 4, () => vec(0, 0, 18)).hits.length + Number(e.mem.hole === 3)).toBeGreaterThan(0);
  });
  it('空く所も確かめの順も、毎回変わる', () => {
    const r = run(foe(), 120, () => vec(30, 0, -8));
    const holes = r.cues('frame').map((k) => k.size!);
    expect(new Set(holes).size).toBe(HOLES);
    expect(holes.some((h, i) => i && h === holes[i - 1])).toBe(false);
    expect(r.cues('reach').length).toBeGreaterThan(2);
    expect(r.cues('stir').length).toBeGreaterThan(2);
  });
});

describe('検め手の引きと流し', () => {
  const close = P.follow + P.set;
  it('止まってから前か後ろへ抜ければ当たらず、残っていると当たる', () => {
    expect(run(begun(PULL), 2, () => vec(0, 0, -8)).hits).toHaveLength(1);
    for (const s of [-1, 1]) expect(run(begun(PULL), 2, (t) => vec(0, 0, -8 + s * Math.max(0, t - P.follow - 0.25) * player.walkSpeed)).hits, String(s)).toEqual([]);
    expect(close).toBeGreaterThan(1);
  });
  it('帯は急に速くなり、終わると元へ戻る。倒れたあとも、止められている間も元の速さ', () => {
    const e = begun(FLOW);
    const { world } = run(e, P.stir + 1, () => vec(15, 0, -8));
    expect(world.belts![0].vz).toBe(-P.haul);
    e.stun = 1;
    expect(world.belts![0].vz).toBe(5);
    e.stun = 0;
    run(e, P.flow, () => vec(15, 0, -8), 5, world);
    expect(world.belts![0].vz).toBe(5);
    // 土地のデータそのものは書き換えない
    expect(mapDef('proof').belts![0].vz).toBe(5);
  });
  it('端まで流されると当たり、帯の外と、跳んでいる間は当たらない', () => {
    const end = (x: number, y: number) => run(begun(FLOW), 4, () => vec(x, y, P.stop0 + 2)).hits.length;
    expect([end(0, 0), end(P.belt + 1, 0), end(0, 3)]).toEqual([1, 0, 0]);
  });
});

describe('検め手の部位と止まる所', () => {
  it('もいだ部位の確かめだけが来なくなり、空振りして長く止まる', () => {
    const far = () => vec(15, 0, -20);
    for (const [part, cue] of [['armR', 'frame'], ['armL', 'reach'], ['legs', 'stir']] as const) {
      const r = run(foe(part), 60, far);
      expect(r.cues(cue), part).toEqual([]);
      expect(r.cues('dry').length, part).toBeGreaterThan(1);
      expect(Math.max(...r.cues('ease').map((k) => k.size!).filter((v) => v < P.breath)), part).toBe(P.dry);
      for (const other of ['frame', 'reach', 'stir'].filter((k) => k !== cue)) expect(r.cues(other).length, `${part} をもいだ後の ${other}`).toBeGreaterThan(0);
    }
    expect(Math.max(...run(foe(), 40, far).cues('ease').map((k) => k.size!).filter((v) => v < P.breath))).toBe(P.rest);
  });
  it('続けて確かめたあとは、必ず長く休む。休みの間は何もしてこない', () => {
    const list = run(foe(), 60, () => vec(15, 0, -20)).cues('ease').map((k) => k.size! === P.breath);
    expect(list.length).toBeGreaterThan(P.burst * 2);
    list.forEach((long, i) => expect(long, `${i + 1}回目`).toBe((i + 1) % P.burst === 0));
    expect(P.breath).toBeGreaterThan(P.rest * 3);
  });
  it('巻き胴をもぐと、床の帯そのものが止まる', () => {
    const e = foe();
    const { world } = run(e, 0.2, () => vec(15, 0, -8));
    damagePart(e, 'legs', 1e9, vec(0, 0, 1), []);
    expect(world.belts![0].vz).toBe(0);
  });
  it('やり過ごすと、当たったときより長く止まる。止まっている間は動かない', () => {
    const safe = begun(SIZE);
    run(safe, 3.1, () => vec(P.side, 0, -8));
    const hurt = begun(SIZE);
    run(hurt, 3.1, () => vec(0, 0, -8));
    expect([safe.mem.phase, hurt.mem.phase]).toEqual([REST, REST]);
    expect(safe.mem.left).toBeGreaterThan(hurt.mem.left + 0.3);
    const z = safe.pos.z;
    run(safe, 0.5, () => vec(0, 0, -30));
    expect(safe.pos.z).toBeCloseTo(z, 3);
  });
  it('胴が減ると、2つ重ねる。仲間は呼ばない', () => {
    const two = (ratio: number) => {
      const e = foe();
      e.parts.core *= ratio;
      let most = 0;
      run(e, 60, (_, k) => ((most = Math.max(most, // 通り過ぎた枠は数えない
        (k.mem.s && (k.mem.sz! + 8) * k.mem.sd! <= 0 ? 1 : 0) + (k.mem.g ?? 0) + (k.mem.f ?? 0))), vec(15, 0, -8)));
      return most;
    };
    expect(two(1)).toBe(1);
    expect(two(P.wild * 0.9)).toBe(2);
    expect(mapDef('proof').groups).toHaveLength(1);
  });
});

/** 印を見てから0.4秒遅れて動く乗り手。どの確かめも、走るか跳ぶだけで間に合うかを見る */
function dodge(g: Game, e: Enemy, seconds: number, boost: boolean) {
  const seen: Record<string, number> = {};
  let hits = 0;
  let tests = 0;
  /** つかまれそうなときに抜ける向き。途中で変えない */
  let back = -1;
  for (let i = 0; i < seconds * 60; i++) {
    const m = e.mem;
    const p = g.player;
    for (const k of ['s', 'g', 'f']) seen[k] = m[k] ? (seen[k] ?? 0) + DT : 0;
    if (!m.g) back = p.pos.z < -36 ? 1 : -1;
    let [x, z, y] = [NaN, NaN, 0];
    if (seen.f > 0.4 && Math.abs(p.pos.x) < P.belt + 2) x = (Math.sign(p.pos.x) || 1) * (P.belt + 4);
    if (seen.s > 0.4 && m.st > 0 && !m.sh) {
      if (m.hole < 2) x = (m.hole ? -1 : 1) * P.side;
      y = m.hole === 2 ? P.sill + 2 : 0;
      if (m.hole === 2 && m.st < P.warn) y = 0;
    }
    if (seen.g > 0.4 && m.gt < P.follow + P.set && Math.abs(p.pos.z - m.gz) < P.jaw + 2) z = p.pos.z + back * 9;
    const input: Input = { ...emptyInput(), boost, lock: false };
    const [wx, wz] = [Number.isNaN(x) || Math.abs(x - p.pos.x) < 1 ? 0 : Math.sign(x - p.pos.x), Number.isNaN(z) ? 0 : Math.sign(z - p.pos.z)];
    const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    Object.assign(input, { moveX: -wx * c + wz * s, moveY: wx * s + wz * c, rise: p.pos.y < y });
    Object.assign(p, { hp: p.maxHp });
    for (const k of stepGame(g, input, DT)) {
      if (k.type === 'playerHit') hits++;
      if (k.type === 'foe' && ['send', 'grab', 'rush'].includes(k.cue)) tests++;
    }
  }
  return { hits, tests };
}
const enter = (picks: object = {}) => {
  const g = createGame(7, createInventory(startBody(), { ...startPicks(), ...picks } as never));
  applyLoadout(g);
  g.leaving = { map: 'proof', at: [0, -20, 0] };
  stepGame(g, emptyInput(), DT);
  const e = g.enemies.find((k) => k.type === 'gauger')!;
  Object.assign(e, { mode: 'fight', provoked: 99 });
  return { g, e };
};
describe('検め手を、自機で避ける', () => {
  it('見てから走るだけで、ほとんど避けられる。2つ重なっても避けられる', () => {
    for (const ratio of [1, P.wild * 0.9]) {
      const { g, e } = enter();
      e.parts.core *= ratio;
      const r = dodge(g, e, 90, false);
      expect(r.tests).toBeGreaterThan(14);
      expect(r.hits / r.tests, `胴 ${ratio}`).toBeLessThan(0.1);
    }
  });
  it('どこに立っていても、逃げ切れる安全な場所は無い', () => {
    for (const [x, z] of [[0, -64], [18, -64], [-18, 50], [0, 20], [12, 0]]) {
      const { g } = enter();
      let hits = 0;
      for (let i = 0; i < 70 * 60; i++) {
        Object.assign(g.player.pos, { x, z });
        g.player.hp = g.player.maxHp;
        g.world.portals = [];
        hits += stepGame(g, emptyInput(), DT).filter((k) => k.type === 'playerHit').length;
      }
      expect(hits, `${x},${z}`).toBeGreaterThan(2);
    }
  });
});

describe('検め手の装備', () => {
  const wear = (slot: 'armR' | 'armL', item: string) => enter({ [slot]: item as ItemId });
  it('通し枠は、当たった部位すべてを1回ずつ傷つける', () => {
    const { g, e } = wear('armR', 'passFrame');
    Object.assign(g.player.pos, { x: 0, z: 0 });
    const was = { ...e.parts };
    const lost = () => (Object.keys(was) as PartId[]).filter((k) => e.parts[k] < was[k]);
    e.stun = 99;
    stepGame(g, { ...emptyInput(), fire: true }, DT);
    for (let i = 0; i < 60; i++) stepGame(g, emptyInput(), DT);
    expect(lost()).toContain('core');
    expect(kitOf(g).frames).toHaveLength(0);
  });
  it('引き寄せ腕は、大きな敵へは自分が飛び、小さな敵は手前へ引いて止める', () => {
    const big = wear('armL', 'graspArm');
    Object.assign(big.g.player.pos, { x: 0, z: -25 });
    big.e.stun = 99;
    for (let i = 0; i < 60; i++) stepGame(big.g, { ...emptyInput(), fire: i < 5 }, DT);
    expect(big.g.player.pos.z).toBeGreaterThan(-5);
    const { g } = wear('armL', 'graspArm');
    const e = createEnemy(0, 'halfling', 0, 25);
    g.enemies = [e];
    Object.assign(g.player.pos, { x: 0, z: -20 });
    g.world.belts = [];
    for (let i = 0; i < 60; i++) stepGame(g, { ...emptyInput(), fire: i < 5 }, DT);
    expect(e.pos.z).toBeLessThan(2);
    expect(e.stun).toBeGreaterThan(0.4);
  });
});

/** 鳴り町から主まで、機体の太さのまま歩いて行けるか。2mのマス目でたどり、移動ポイントで次の土地へ移る */
describe('鳴り町から検め台まで', () => {
  it('A、Bのどちらの形でも、歩いて主の前に立て、帰りも同じ形のまま戻れる', () => {
    const inputs = emptyInput();
    const got = new Set<string>();
    for (let seed = 1; seed < 30 && got.size < 2; seed++) {
      const g = createGame(seed, { ...createInventory(), created: true });
      const tough = () => Object.assign(g.player, { hp: 1e9, maxHp: 1e9 });
      g.leaving = { map: 'yard', at: [...mapDef('town').portals.find((p) => p.to === 'yard')!.at] };
      stepGame(g, inputs, DT);
      for (const to of ['lane', 'weave', 'proof', 'weave', 'lane', 'yard'] as MapId[]) {
        for (const k of g.enemies) Object.assign(k, { stun: 999 });
        const road = way(g, to);
        expect(road.length, `${g.inv.place.pattern} の ${g.map} から ${to}`).toBeGreaterThan(5);
        // 道の上を、実際に歩いていく
        for (const [x, z] of road) {
          for (let i = 0; i < 200 && g.map !== to && Math.hypot(x - g.player.pos.x, z - g.player.pos.z) > 1.4; i++) {
            tough();
            Object.assign(g.player, { yaw: Math.atan2(x - g.player.pos.x, z - g.player.pos.z) });
            g.lock.enabled = false;
            for (const e of stepGame(g, { ...inputs, moveY: 1 }, DT)) if (e.type === 'gateAsk') g.leaving = e.to;
          }
        }
        for (let i = 0; i < 20 && g.map !== to; i++) stepGame(g, inputs, DT);
        expect(g.map).toBe(to);
        if (to === 'proof') {
          got.add(g.inv.place.pattern!);
          const e = g.enemies.find((k) => k.once)!;
          expect(Math.abs(partPos(e, 'core').z - g.player.pos.z)).toBeLessThan(75);
        }
      }
      expect(g.inv.place.pattern).toBeUndefined();
    }
    expect([...got].sort()).toEqual(['a', 'b']);
  }, 60000);
});
function way(g: Game, to: MapId): [number, number][] {
  const door = g.world.portals!.find((p) => p.to === to)!;
  const S = 2;
  // 壁から少し離れて通る
  const r = player.radius + 0.4;
  const free = (x: number, z: number) => g.world.blocks.every((b) => b.h < 1 || Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz)) >= r) && Math.hypot(x, z) < g.world.radius;
  const at = (v: number) => Math.round(v / S);
  const [sx, sz] = [at(g.player.pos.x), at(g.player.pos.z)];
  const from = new Map<string, string>([[`${sx},${sz}`, '']]);
  for (const key of from.keys()) {
    const [x, z] = key.split(',').map(Number);
    if (Math.hypot(x * S - door.x, z * S - door.z) < 2) {
      const out: [number, number][] = [];
      for (let k = key; k; k = from.get(k)!) out.unshift(k.split(',').map((v) => Number(v) * S) as [number, number]);
      return out;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = `${x + dx},${z + dz}`;
      if (!from.has(next) && free((x + dx) * S, (z + dz) * S)) from.set(next, key);
    }
  }
  return [];
}

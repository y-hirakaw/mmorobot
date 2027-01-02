import * as THREE from 'three';
import { coarse } from '../src/view/coarse';
import { Pacer } from '../src/view/ensemble';
import { buildPlayer, outfitOf } from '../src/view/machine';
import { describe, expect, it } from 'vitest';
import { ART_IDS, artsOf, PILOT_TYPES } from '../src/core/arts';
import { createEnemy, type EnemyType } from '../src/core/enemy';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { emptyInput, type Input } from '../src/core/input';
import { createInventory } from '../src/core/inventory';
import { createKanade, ghostsOf, isKanade, paceUp, played, stepOf } from '../src/core/kanade';
import { kanadeInventory, keepTrial, moveTrial, startTrial, TRIAL } from '../src/core/kanadeTrial';
import { whyNot } from '../src/core/cast';
import cfg from '../src/data/kanade.json';

const DT = 1 / 60;
function field(list: [EnemyType, number, number][], hp = 1000): Game {
  const g = createGame(5, kanadeInventory());
  g.kanade = createKanade();
  g.world = { radius: 999, blocks: [] };
  g.enemies = list.map(([t, x, z], i) => Object.assign(createEnemy(i, t, x, z, i, { hp, damage: 0 }), { stun: 999 }));
  Object.assign(g.player.pos, { x: 0, y: 0, z: 0 });
  g.player.yaw = 0;
  g.lock.part = 'core';
  return g;
}
const run = (g: Game, sec: number, input: Partial<Input> = {}) => Array.from({ length: Math.round(sec * 60) }, () => stepGame(g, { ...emptyInput(), ...input }, DT)).flat();
const use = (g: Game, n: number, sec = 0) => [...stepGame(g, { ...emptyInput(), art: n }, DT), ...run(g, sec)];
const sum = (list: GameEvent[], echo: boolean) => list.reduce((v, e) => v + (e.type === 'damage' && !!e.echo === echo ? e.amount : 0), 0);
/** 自分の一撃を、じかに当てたことにする */
const hit = (g: Game, source: 'armR' | 'armL' | 'salvo', amount = 100): GameEvent[] => {
  const events: GameEvent[] = [{ type: 'damage', enemy: 0, part: 'core', amount, attr: 'slash', rate: 1, why: [], crit: false, pos: { x: 0, y: 0, z: 0 } }];
  played(g, source, events, 0);
  return events;
};

describe('調子', () => {
  it('当てると上がり、直前と違う攻撃だと多めに上がる', () => {
    const climb = (list: ('armR' | 'armL' | 'salvo')[]) => {
      const g = field([['howitzer', 0, 400]]);
      for (const s of list) {
        hit(g, s);
        g.kanade!.gap = 0;
      }
      return g.kanade!.tempo;
    };
    expect(climb(['armR'])).toBeGreaterThan(0);
    expect(climb(['salvo', 'armR', 'salvo'])).toBeGreaterThan(climb(['salvo', 'armR']) + cfg.tempo.art);
    expect(climb(['salvo', 'salvo', 'salvo'])).toBeCloseTo(cfg.tempo.art * 3);
  });
  it('撃つ腕を交互にするだけでは、上乗せが続けて付かない', () => {
    const g = field([['howitzer', 0, 400]]);
    for (let i = 0; i < 6; i++) hit(g, i % 2 ? 'armR' : 'armL');
    const { perSecond, longest, change } = cfg.tempo;
    const { armR, armL } = g.stats;
    expect(g.kanade!.tempo).toBeCloseTo(3 * perSecond * (Math.min(longest, armR.interval) + Math.min(longest, armL.interval)) + change);
  });
  it('当てないと、少し待ってからゆっくり下がる', () => {
    const g = field([]);
    Object.assign(g.kanade!, { tempo: 90, hold: cfg.tempo.hold });
    run(g, cfg.tempo.hold - 0.1);
    expect(g.kanade!.tempo).toBe(90);
    run(g, 2.1);
    expect(g.kanade!.tempo).toBeCloseTo(90 - cfg.tempo.fall * 2, 0);
    run(g, 30);
    expect(g.kanade!.tempo).toBe(0);
  });
  it('3段あり、1段で武器が速く、2段で残像が1体、3段で2体', () => {
    const g = field([]);
    const at = (tempo: number) => (Object.assign(g.kanade!, { tempo }), [stepOf(g.kanade!), ghostsOf(g.kanade!), paceUp(g)]);
    const [a, b, c] = cfg.tempo.steps;
    expect([at(0), at(a), at(b), at(c)]).toEqual([[0, 0, 1], [1, 0, cfg.pace], [2, 1, cfg.pace], [3, 2, cfg.pace]]);
  });
});

describe('残像', () => {
  const swing = (tempo: number) => {
    const g = field([['howitzer', 0, 9]]);
    // 毎コマ同じ調子にそろえて、残像の数を変えない
    return Array.from({ length: 360 }, () => (Object.assign(g.kanade!, { tempo, hold: 9 }), stepGame(g, { ...emptyInput(), fire: true }, DT))).flat();
  };
  it('自分が与えた量の3割を、体の数だけなぞる。倍率やクリティカルを二重に掛けない', () => {
    for (const [tempo, ghosts] of [[10, 0], [60, 1], [95, 2]] as const) {
      const list = swing(tempo);
      const g = sum(list, true) / sum(list, false);
      expect(list.some((e) => e.type === 'damage' && e.crit && !e.echo)).toBe(true);
      // 最後の一撃の分は、まだ届いていないことがある
      expect(g).toBeLessThanOrEqual(0.3 * ghosts + 1e-6);
      expect(g).toBeGreaterThan(0.3 * ghosts * 0.85 - 1e-6);
      expect(list.every((e) => e.type !== 'damage' || !e.echo || (!e.crit && e.rate === 1))).toBe(true);
    }
  });
  it('残像の攻撃では、調子が上がらず、次の残像も呼ばない', () => {
    const g = field([['howitzer', 0, 300]]);
    Object.assign(g.kanade!, { tempo: 90, hold: 99, last: 'armR' });
    hit(g, 'armR');
    const { tempo } = g.kanade!;
    const list = run(g, 2);
    expect(list.filter((e) => e.type === 'damage' && e.echo)).toHaveLength(2);
    expect(g.kanade!.tempo).toBe(tempo);
    expect(g.kanade!.echoes).toHaveLength(0);
    played(g, 'armR', list, 0);
    expect(g.kanade!.tempo).toBe(tempo);
    expect(g.kanade!.echoes).toHaveLength(0);
  });
  it('浮いた敵の溜めにも数えない', () => {
    const g = field([['howitzer', 0, 300]]);
    Object.assign(g.kanade!, { tempo: 90, hold: 99 });
    Object.assign(g.enemies[0], { air: 9, float: 5 });
    hit(g, 'armR');
    run(g, 1);
    expect(g.enemies[0].stored).toBe(0);
  });
});

describe('カナデのスキル', () => {
  it('連ね縮地は、部位を落とすと待たずに使え、続けて3回で打ち止めになる', () => {
    const g = field([['howitzer', 0, 14]]);
    const foe = g.enemies[0];
    let n = 0;
    for (let i = 0; i < 6; i++) {
      if (whyNot(g, 'chainRush')) break;
      n++;
      Object.assign(g.player, { energy: 99, overheated: false });
      foe.parts.armR = foe.parts.armR || 1;
      foe.parts.armR = 1;
      g.lock.part = 'armR';
      use(g, 0, 0.5);
    }
    expect(n).toBe(cfg.chain.times);
    run(g, 6);
    expect(whyNot(g, 'chainRush')).toBe(null);
  });
  it('連ね縮地で何も落とさなければ、ふつうに待つ', () => {
    const g = field([['howitzer', 0, 14]]);
    use(g, 0, 0.5);
    expect(whyNot(g, 'chainRush')).toBe('wait');
  });
  it('輪舞は、調子が高いほど広く届き、外側の敵には残像の分だけが入る', () => {
    const reach = (tempo: number, z: number) => {
      const g = field([['howitzer', 0, z]]);
      Object.assign(g.kanade!, { tempo, hold: 9 });
      return use(g, 1, 1);
    };
    expect(sum(reach(0, 21), false) + sum(reach(0, 21), true)).toBe(0);
    const far = reach(95, 21);
    expect(sum(far, false)).toBe(0);
    expect(sum(far, true)).toBeGreaterThan(0);
  });
  it('斉射は、付けている武器が何でも、全部当たれば同じくらいの量になる', () => {
    const total = TRIAL.arms.map((a) => {
      const g = field([['colossus', 0, 30]]);
      Object.assign(g.inv, kanadeInventory(a));
      Object.assign(g.stats.bonus, { slash: 0, crit: -1 });
      const list = use(g, 2, 1.5);
      return list.reduce((v, e) => v + (e.type === 'damage' && !e.echo && e.attr !== 'wreck' ? e.amount : 0), 0);
    });
    expect(Math.min(...total)).toBeGreaterThan(0);
    expect(Math.max(...total) / Math.min(...total)).toBeLessThan(1.6);
  });
  it('総奏は調子を使い切り、高いほど強く、当てても上がらない。調子が無いと使えない', () => {
    const blow = (tempo: number) => {
      const g = field([['howitzer', 0, 20]]);
      g.stats.bonus.crit = -1;
      Object.assign(g.kanade!, { tempo, hold: 9 });
      const list = use(g, 3);
      expect(g.kanade!.tempo).toBe(0);
      list.push(...run(g, 1.2));
      expect(g.kanade!.tempo).toBe(0);
      expect(list.filter((e) => e.type === 'kanade' && e.cue === 'cut')).toHaveLength(cfg.finale.cuts);
      expect(sum(list, true)).toBe(0);
      return sum(list, false);
    };
    expect(blow(100)).toBeGreaterThan(blow(30) * 1.5);
    const g = field([['howitzer', 0, 20]]);
    expect(whyNot(g, 'finale')).toBe('tempo');
  });
});

describe('試しのページ', () => {
  it('本編のタイプにもツリーにも出ず、ふつうの機体では何も起きない', () => {
    for (const t of PILOT_TYPES) expect(artsOf(t).some(isKanade)).toBe(false);
    expect(ART_IDS.filter(isKanade)).toEqual(['chainRush', 'rondo', 'salvo', 'finale']);
    const g = createGame(1, createInventory());
    expect([g.kanade, g.stage, paceUp(g)]).toEqual([null, null, 1]);
  });
  it('倒した群れは、全員倒れてから少しで戻り、大破しても街へは行かない', () => {
    const g = createGame(2, kanadeInventory());
    startTrial(g);
    const pack = g.enemies.filter((e) => e.group === 0);
    for (const e of pack.slice(1)) Object.assign(e, { mode: 'dead', respawn: 1, slain: true });
    const go = (sec: number) => { for (let i = 0; i < sec * 60; i++) { keepTrial(g); stepGame(g, emptyInput(), DT); } };
    go(3);
    expect(pack.filter((e) => e.mode === 'dead')).toHaveLength(pack.length - 1);
    Object.assign(pack[0], { mode: 'dead', slain: true, respawn: 28 });
    go(TRIAL.back + 0.5);
    expect(pack.every((e) => e.mode !== 'dead')).toBe(true);
    g.player.hp = 0;
    g.player.down = 0.1;
    go(0.5);
    expect(g.map).toBe(TRIAL.map);
    expect(g.enemies.length).toBe(pack.length + 4);
  });
  it('主とも戦え、出口から外へは出ない', () => {
    const g = createGame(2, kanadeInventory());
    startTrial(g);
    moveTrial(g, 'boss');
    stepGame(g, emptyInput(), DT);
    expect([g.map, g.enemies[0].type, g.world.portals]).toEqual(['proof', 'gauger', []]);
    // 倒したあとも、選び直せばもう一度戦える
    Object.assign(g.enemies[0], { mode: 'dead', respawn: Infinity });
    g.inv.place.felled = true;
    moveTrial(g, 'boss');
    stepGame(g, emptyInput(), DT);
    expect(g.enemies[0].mode).not.toBe('dead');
  });
});

describe('残像の軽さ', () => {
  it('画面を最後まで軽くしても遅い時だけ2体めの姿を省き、1体めはどれだけ遅くても消さない', () => {
    const p = new Pacer();
    const run = (sec: number, real: number, spent = true, shown = true) => { for (let t = 0; t < sec; t += real) p.step(real, shown, spent); };
    // 画面をまだ軽くできる間、30コマが上限の間、残像が出ていない間は、減らさない
    run(20, 1 / 15, false);
    run(20, 1 / 30);
    run(20, 1 / 15, true, false);
    expect(p.bodies(2)).toBe(2);
    run(60, 1 / 12);
    expect([p.bodies(2), p.bodies(1), p.bodies(0)]).toEqual([1, 1, 0]);
    run(22, 1 / 60);
    expect(p.bodies(2)).toBe(2);
  });
  it('粗い形は、どの武器でも1体800面までで、背の高さと腕の長さが元と変わらない', () => {
    for (const w of TRIAL.arms) {
      const g = createGame(1, kanadeInventory(w));
      const mech = buildPlayer(g.inv.body, outfitOf(g.inv), 'tuner');
      mech.root.updateMatrixWorld(true);
      const c = coarse(mech, 800, 12);
      const [at, shade] = [new Float32Array(c.count * 3), new Float32Array(c.count)];
      c.bake(mech.root, new THREE.Matrix4(), at, shade);
      expect(c.index.count / 3).toBeLessThanOrEqual(800);
      expect(c.index.count / 3).toBeGreaterThan(500);
      const box = new THREE.Box3().setFromObject(mech.root, true);
      const own = new THREE.Box3().setFromArray(Array.from(at.subarray(0, c.solid * 3)));
      for (const k of ['x', 'y', 'z'] as const) {
        expect(Math.abs(own.max[k] - box.max[k])).toBeLessThan(0.8);
        expect(Math.abs(own.min[k] - box.min[k])).toBeLessThan(0.8);
      }
      expect(shade.every((v) => Number.isFinite(v) && Math.abs(v) < 1.01)).toBe(true);
    }
  });
});

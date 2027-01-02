import { expect, it } from 'vitest';
import data from '../src/data/story.json';
import type { GameEvent } from '../src/core/events';
import { createGame, stepGame, type Game } from '../src/core/game';
import { damagePart } from '../src/core/enemy';
import { emptyInput } from '../src/core/input';
import { createInventory, deserialize, serialize } from '../src/core/inventory';
import { afterTale, finish, settleDuel, storyOf, taleAt, Teller, type Tag } from '../src/core/story';
import { CAPTIVE_PARTS, covered, kept, pointTo, type CaptivePart } from '../src/core/unpick';
import { Bot, BUILDS, CASTERS, start, type Build } from '../tools/balance/bot';

const cfg = data.bouts.unpick.captive;
const DT = 1 / 30;
const run = (g: Game, sec: number, each: (ev: GameEvent[], t: number) => void = () => {}) => {
  const out: GameEvent[] = [];
  for (let t = 0; t < sec - 1e-6; t += DT) {
    const ev = stepGame(g, emptyInput(), DT);
    each(ev, t);
    out.push(...ev);
  }
  return out;
};
/** 第3話を見てから鳴り町へ着き、話をとばして、戦いが始まった所 */
function fight(story = 3) {
  const g = createGame(1, { ...createInventory(), created: true, story, place: { map: 'yard', at: [12, 214, 3.14] } });
  if (!g.duel) return g;
  expect(stepGame(g, emptyInput(), DT)).toEqual([{ type: 'story', id: 'part' }]);
  expect(afterTale(g, 'part')).toMatchObject({ fight: true });
  g.player.hp = g.player.maxHp = 1e6;
  return g;
}
const cap = (g: Game) => g.duel!.captive!;
const tear = (g: Game, id: number) => damagePart(g.enemies[id], 'armR', 1e9, { x: 0, y: 0, z: 1 }, []);
const endOf = (ev: GameEvent[]) => ev.find((e) => e.type === 'duelEnd') as Extract<GameEvent, { type: 'duelEnd' }> | undefined;

it('第3話のあとに鳴り町へ着くと始まり、ほかの話では起きない。土地の敵は、戦いの間は居ない', () => {
  for (const story of [2, 4]) expect(fight(story).duel).toBeNull();
  const g = fight();
  const mine = [cap(g).hands[0].foe, cap(g).hands[1].foe, cap(g).drum];
  expect(g.enemies.filter((e) => e.mode !== 'dead').map((e) => e.id).sort()).toEqual(mine.sort());
  expect(g.lock.enemy).toBe(cap(g).hands[0].foe);
  // 左の耳は、戦いの前の場面で外されている。とばしても同じ
  expect(CAPTIVE_PARTS.filter((k) => cap(g).off[k])).toEqual(['earL']);
});

it('何もしなければ、決めた順と秒数で外されていき、100秒で口に着く。残りは必ず0と数える', () => {
  const g = fight();
  const when: [CaptivePart, number][] = [];
  const all = run(g, 104, (ev, t) => {
    for (const e of ev) if (e.type === 'foe' && e.cue === 'off') when.push([CAPTIVE_PARTS[e.to!.x], t]);
  });
  const want = ([...cfg.left, ...cfg.right] as [CaptivePart, number][]).sort((a, b) => a[1] - b[1]);
  expect(when.map(([k]) => k)).toEqual(want.map(([k]) => k));
  when.forEach(([, t], i) => expect(Math.abs(t - want[i][1])).toBeLessThan(0.3));
  expect(endOf(all)).toMatchObject({ id: 'partEnd', how: 'time', tags: ['time', 'none'] });
  expect(all.some((e) => e.type === 'foe' && e.cue === 'bitten')).toBe(true);
  expect(all.some((e) => e.type === 'playerDown' || e.type === 'cargoLost')).toBe(false);
});

it('撃つと4秒だけ手が止まり、そのあと8秒は、撃たれても働く。撃ち続けるだけでは封じられない', () => {
  const g = fight();
  const [h, other] = cap(g).hands;
  // もげないようにして、撃ち続ける
  for (const k of ['core', 'armR'] as const) g.enemies[h.foe].parts[k] = 1e9;
  const waits: boolean[] = [];
  for (let t = 0; t < 24; t += DT) {
    stepGame(g, { ...emptyInput(), fire: true }, DT);
    waits.push(h.wait > 0);
  }
  const stops = waits.filter((w, i) => w && !waits[i - 1]).length;
  expect(stops).toBe(2);
  expect(h.t).toBeGreaterThan(24 - 2 * cfg.stop - 1);
  expect(h.t).toBeLessThan(24 - 2 * cfg.stop + 1);
  // 撃っていない側の手は止まらない
  expect(other.t).toBeGreaterThan(23);
});

it('槌をもぐと、その側はもう外されず、残り2つももぐと勝ち。先に巻き胴をもげば、帯が止まる', () => {
  const g = fight();
  run(g, 3);
  const c = cap(g);
  tear(g, c.hands[0].foe);
  run(g, 20);
  expect([c.off.fan, c.off.armL, c.off.legL]).toEqual([false, false, false]);
  expect(c.off.earR).toBe(true);
  // 歩き去る機械は、もう狙えない
  expect(g.enemies[c.hands[0].foe].mode).toBe('dead');
  expect(pointTo(g.duel!)).toBe('right');
  const z = c.z;
  tear(g, c.drum);
  run(g, 5);
  expect(Math.abs(c.z - z)).toBeLessThan(0.1);
  expect(endOf(run(g, 1))).toBeUndefined();
  tear(g, c.hands[1].foe);
  expect(endOf(run(g, 4))).toMatchObject({ how: 'win', tags: ['win', 'kept', 'told'] });
  expect(kept(c)).toBe(5);
});

it('胴を壊しても部位と同じに数え、巻き胴を止めてあれば、外し尽くされても勝ちで、胴だけが残る', () => {
  const g = fight();
  const c = cap(g);
  damagePart(g.enemies[c.drum], 'core', 1e9, { x: 0, y: 0, z: 1 }, []);
  const ev = run(g, 75);
  expect(c.drumTorn).toBe(true);
  expect(endOf(ev)).toMatchObject({ how: 'win', tags: ['win', 'bare', 'told'] });
});

it('彼女の機体は狙えず、爆風でも傷つかない', () => {
  const g = fight();
  const her = g.enemies[cap(g).id];
  expect(her).toMatchObject({ mode: 'dead', aside: true });
  g.zones.push({ id: 1, pos: { ...her.pos }, radius: 12, left: 0.05, time: 1, damage: 9999 });
  const before = { ...her.parts };
  run(g, 1);
  expect(her.parts).toEqual(before);
});

it('こちらが倒れても大破せず、話は続く', () => {
  const g = fight();
  Object.assign(g.player, { hp: 1, maxHp: 1000 });
  const c = cap(g);
  for (let t = 0; t < 40 && !g.duel!.how; t += DT) {
    for (const h of c.hands) h.wait = 1;
    stepGame(g, emptyInput(), DT);
  }
  const ev = run(g, 4);
  expect(endOf(ev)).toMatchObject({ how: 'lose', tags: ['lose', 'none'] });
  expect(ev.some((e) => e.type === 'playerDown')).toBe(false);
});

it('どの終わり方でも、話は最後まで進み、保存に残る。あとから鳴り町へ来ても、もう起きない', () => {
  const ends: Tag[][] = [['win', 'kept'], ['win', 'few', 'told'], ['win', 'bare', 'told'], ['time', 'none'], ['lose', 'none', 'told']];
  const firsts = ends.map((tags) => {
    const t = new Teller('partEnd', 'tuner', tags);
    const said: string[] = [];
    for (let i = 0; t.now && i < 99; i++) {
      said.push(t.now.text);
      t.now.ask ? t.pick(i % 3) : t.next();
    }
    expect(t.now).toBeNull();
    // 機体の残り方の1言は、どの終わり方でも1つだけ
    expect(said.filter((s) => /けっこう残ってる|すかすか|胴しかない|イスしかない/.test(s))).toHaveLength(1);
    // 逃げてと言われていないのに、言ったとは言わない
    expect(said.some((s) => s.startsWith('逃げてって'))).toBe(tags.includes('told'));
    return said[0];
  });
  expect(new Set(firsts).size).toBe(2);
  const g = fight();
  g.duel!.left = 0.01;
  expect(endOf(run(g, 4))).toBeDefined();
  settleDuel(g);
  expect(afterTale(g, 'partEnd')).toMatchObject({ fight: false, gift: { foe: 'layer' } });
  finish(g.inv, 'partEnd');
  expect(g.duel).toBeNull();
  expect(g.inv.beaten).toContain('layer');
  expect(g.enemies.every((e) => !e.aside)).toBe(true);
  const saved = deserialize(serialize(g.inv))!;
  expect(storyOf(saved)).toBe(4);
  expect(taleAt(saved)).toBe('rest4');
  expect(createGame(1, { ...saved, place: { map: 'yard', at: [12, 214, 3.14] } }).duel).toBeNull();
});

it('声は20文字まで。同時には1つだけで、1.6秒ずつ間をあける', () => {
  const g = fight();
  const at: number[] = [];
  const said: string[] = [];
  run(g, 101, (ev, t) => {
    for (const e of ev) if (e.type === 'duelWord') {
      at.push(t);
      said.push(e.text);
    }
  });
  expect(at.length).toBeGreaterThan(12);
  expect(said.every((s) => s.length <= 20)).toBe(true);
  // 槌の前ぶれだけは、少し早めに割り込む
  expect(Math.min(...at.slice(1).map((t, i) => t - at[i]))).toBeGreaterThan(cfg.hush * 0.5 - 0.1);
  expect(said[0]).toBe(cfg.calls.start);
  // 右の耳が外れたあとは、言い方が変わる
  expect(said).toContain(cfg.calls.soon.armL[1]);
});

const scratch = (g: Game, id: number, k: number) => damagePart(g.enemies[id], 'armR', g.enemies[id].parts.armR * k, { x: 0, y: 0, z: 1 }, []);
it('楯守は、まとまった傷で1体、もぐともう1体が走ってくる。手を出さなければ来ない。来ても、倒さずに勝てる', () => {
  const idle = fight();
  run(idle, 30);
  expect(cap(idle).guards.map((k) => k.state)).toEqual(['wait', 'wait']);
  const g = fight();
  const c = cap(g);
  const [a, b] = c.guards.map((k) => g.enemies[k.foe]);
  run(g, 1);
  for (let i = 0; i < 40 && c.guards[0].state === 'wait'; i++) {
    scratch(g, c.hands[0].foe, 0.05);
    run(g, 0.3);
  }
  const first = run(g, 9);
  expect([a.mode, b.mode]).toEqual(['fight', 'dead']);
  expect(c.guards[0].state).toBe('here');
  // 狙われている槌の前に立ち、離れて追ってはこない
  expect(Math.hypot(a.pos.x - g.enemies[c.hands[0].foe].pos.x, a.pos.z - g.enemies[c.hands[0].foe].pos.z)).toBeLessThan(14);
  expect(first.some((e) => e.type === 'duelWord' && e.text === cfg.calls.guard.here[0])).toBe(true);
  // 間に立たれている間は、遮られていると分かる。盾に当てると、はじく。ひるむと、遮りが解ける
  expect(covered(g)).toBe(true);
  a.ward!.pool = 0;
  const shot = [...run(g, 0.5)];
  g.shots.push({ id: 99999, kind: 'rifle', pos: { ...a.pos, y: 5, z: a.pos.z + 12 }, vel: { x: 0, y: 0, z: -90 }, life: 1, damage: 30, aim: null, homing: 0, size: 1, arm: 'armR', blast: 0 } as never);
  shot.push(...run(g, 0.5));
  expect(shot.some((e) => e.type === 'foe' && e.cue === 'clang')).toBe(true);
  a.stun = 1;
  expect(covered(g)).toBe(false);
  a.stun = 0;
  // 楯守が居ても、外す手は止まらない
  const was = c.hands[0].t;
  run(g, 1);
  expect(c.hands[0].t - was).toBeGreaterThan(0.9);
  tear(g, c.hands[0].foe);
  run(g, 10);
  expect(c.guards[1].state).toBe('here');
  // 自分で選んでいなければ、狙いは楯守でなく、残った槌へ移る
  expect(g.lock.enemy).toBe(c.hands[1].foe);
  Object.assign(g.lock, { enemy: a.id, chosen: a.id });
  run(g, 0.5);
  expect(g.lock.enemy).toBe(a.id);
  tear(g, c.hands[1].foe);
  tear(g, c.drum);
  const ev = run(g, 4);
  expect(endOf(ev)).toMatchObject({ how: 'win', tags: ['win', 'kept', 'told'] });
  expect([a.mode, b.mode]).toEqual(['dead', 'dead']);
  settleDuel(g);
  expect([a.aside, b.aside]).toEqual([false, false]);
});

it('逃げてと言ったあとは、狙う所を教えない。本音は口が近くなってから1回だけ', () => {
  const g = fight();
  const c = cap(g);
  const said: string[] = [];
  const hear = (ev: GameEvent[]) => said.push(...ev.flatMap((e) => (e.type === 'duelWord' ? [e.text] : [])));
  run(g, 1);
  scratch(g, c.hands[0].foe, 0.9);
  for (let i = 0; i < 30 && !c.said.plea; i++) {
    scratch(g, c.hands[0].foe, 0.3);
    run(g, 0.5);
  }
  expect(c.said.plea).toBe(1);
  hear(run(g, 100));
  const teach = [...Object.values(cfg.calls.next).filter((t) => t !== cfg.calls.next.all), ...Object.values(cfg.calls.soon).flatMap((t) => t.slice(0, 2)), ...cfg.calls.left.slice(0, 3).flatMap((t) => t.say)];
  expect(said.filter((t) => teach.includes(t))).toEqual([]);
  expect(said.filter((t) => t === cfg.calls.guard.stay)).toHaveLength(1);
});

it('本音のあとは、もう「逃げて」とは言わない。「逃げて」のすぐあとにも、本音は来ない', () => {
  const flee = [...cfg.calls.guard.here, cfg.calls.guard.hit];
  // 本音のあとに、2体めが来て、撃たれる
  const g = fight();
  const c = cap(g);
  run(g, 1);
  for (let i = 0; i < 40 && c.guards[0].state === 'wait'; i++) {
    scratch(g, c.hands[0].foe, 0.05);
    run(g, 0.3);
  }
  run(g, 14);
  g.duel!.left = cfg.plea.at + 1;
  const said: [string, number][] = [];
  const hear = (ev: GameEvent[]) => { for (const e of ev) if (e.type === 'duelWord') said.push([e.text, g.duel!.left]); };
  run(g, 9, hear);
  tear(g, c.hands[0].foe);
  run(g, 12, (ev) => {
    g.player.hp = g.player.maxHp;
    hear(ev);
  });
  const stay = said.findIndex(([t]) => t === cfg.calls.guard.stay);
  expect(stay).toBeGreaterThanOrEqual(0);
  expect(c.guards[1].state).toBe('here');
  expect(said.slice(stay).filter(([t]) => flee.includes(t))).toEqual([]);
  // 「逃げて」の直後に口が近くなっても、間を空ける
  const h = fight();
  const k = cap(h);
  run(h, 1);
  for (let i = 0; i < 40 && k.guards[0].state === 'wait'; i++) {
    scratch(h, k.hands[0].foe, 0.05);
    run(h, 0.3);
  }
  let at = 0;
  let gap = Infinity;
  run(h, 25, (ev, t) => {
    for (const e of ev) if (e.type === 'duelWord') {
      if (flee.includes(e.text)) [at, h.duel!.left] = [t, Math.min(h.duel!.left, cfg.plea.at)];
      if (e.text === cfg.calls.guard.stay) gap = t - at;
    }
  });
  expect(gap).toBeGreaterThanOrEqual(cfg.plea.gap - 0.1);
  expect(gap).toBeLessThan(15);
});

it('盾へまとめて当てると、楯守がひるんで道が空く', () => {
  const g = fight();
  const c = cap(g);
  tear(g, c.hands[0].foe);
  run(g, 8);
  const e = g.enemies[c.guards[0].foe];
  e.ward!.pool = 1e9;
  damagePart(e, 'armL', e.parts.armL * 0.6, { x: 0, y: 0, z: 1 }, []);
  run(g, 0.1);
  expect(e.stun).toBeGreaterThan(1.5);
});

/** 人並みの腕。撃てるのは6割の時間で、次を狙うまでに1.5秒かかる */
function play(build: Build, order: ('left' | 'right' | 'drum')[], seed: number) {
  const g = start(build, seed);
  Object.assign(g.inv, { story: 3, created: true });
  g.leaving = { map: 'yard', at: [12, 214, 3.14] };
  stepGame(g, emptyInput(), DT);
  stepGame(g, emptyInput(), DT);
  afterTale(g, 'part');
  const bot = new Bot(g, g.rng);
  const c = cap(g);
  let wait = 1.5;
  let last = -1;
  for (let t = 0; t < 110; t += DT) {
    const id = order.map((k) => (k === 'drum' ? (c.drumTorn ? -1 : c.drum) : c.hands.find((h) => h.side === k && !h.torn)?.foe ?? -1)).find((k) => k >= 0);
    if (id !== undefined && id !== last) [last, wait] = [id, 1.5];
    wait -= DT;
    const input = id === undefined ? emptyInput() : bot.fight(g.enemies[id]);
    if (wait > 0 || t % 5 > 3) Object.assign(input, { fire: false, art: -1 });
    const end = endOf(stepGame(g, input, DT));
    if (end) return { how: end.how, t, left: kept(c) };
  }
  throw new Error('終わらない');
}
it('本人の機体なら45〜65秒ほどで終わり、先にどれをもぐかで残り方が変わる。始めて間もない機体は、もっとかかる', () => {
  const owner = CASTERS.find((b) => b.like === 'owner')!;
  const seeds = [1, 2, 3];
  const sum = (order: ('left' | 'right' | 'drum')[]) => seeds.map((k) => play(owner, order, k));
  const [hammers, reel] = [sum(['left', 'right', 'drum']), sum(['drum', 'left', 'right'])];
  for (const r of [...hammers, ...reel]) {
    expect(r.how).toBe('win');
    expect(r.t).toBeGreaterThan(40);
    expect(r.t).toBeLessThan(68);
  }
  const left = (list: { left: number }[]) => list.reduce((v, r) => v + r.left, 0);
  // 槌が先なら多く残るが、いつも6つ全部とはいかない
  expect(left(hammers)).toBeGreaterThan(left(reel) + 3);
  expect(left(hammers)).toBeLessThan(18);
  expect(play(BUILDS[0], ['left', 'right', 'drum'], 1).t).toBeGreaterThan(70);
}, 60000);

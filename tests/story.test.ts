import { expect, it } from 'vitest';
import data from '../src/data/story.json';
import { PILOT_TYPES } from '../src/core/arts';
import type { GameEvent } from '../src/core/events';
import { act, actions, createGame, stepGame, type Game } from '../src/core/game';
import { damagePart } from '../src/core/enemy';
import { emptyInput } from '../src/core/input';
import { createInventory, deserialize, serialize } from '../src/core/inventory';
import { beginDuel, closeDuel, finish, settleDuel, storyOf, TALES, Teller, type Say, type TaleId } from '../src/core/story';
import { towerDoor } from '../src/core/world';

const ids = Object.keys(TALES) as TaleId[];
const walk = (lines: Say[], f: (l: Say) => void) => lines.forEach((l) => { f(l); l.ask?.forEach((c) => walk(c.say, f)); });
const all = (f: (l: Say) => void) => ids.forEach((id) => TALES[id].parts.forEach((p) => walk(p.lines, f)));
const step = (g: Game, s = 1 / 60) => {
  const out: GameEvent[] = [];
  for (let t = 0; t < s - 1e-6; t += 1 / 60) out.push(...stepGame(g, emptyInput(), 1 / 60));
  return out;
};
/** 第1話を見てから、灰の谷へ着いた所 */
const arrive = (seed = 1) => createGame(seed, { ...createInventory(), created: true, story: 1, place: { map: 'valley', at: [0, -226, 0] } });

it('台詞は帯に収まる長さで、返事はどれも3つ、分かれるのは2言まで', () => {
  all((l) => {
    for (const t of [l.text, ...Object.values(l.type ?? {})]) expect(t.length, t).toBeLessThanOrEqual(64);
    if (l.type) expect(Object.keys(l.type).sort()).toEqual([...PILOT_TYPES].sort());
    else expect(l.text).not.toBe('');
    if (!l.ask) return;
    expect(l.ask).toHaveLength(3);
    for (const c of l.ask) {
      expect(c.text.length, c.text).toBeLessThanOrEqual(14);
      expect(c.say.length).toBeLessThanOrEqual(2);
    }
  });
});

it('どの返事を選んでも、話は最後まで進む', () => {
  for (const id of ids) for (const type of PILOT_TYPES) for (const n of [0, 1, 2]) {
    const t = new Teller(id, type, ['lose', 'torn']);
    let i = 0;
    for (; t.now && i < 200; i++) {
      expect(t.now.text).not.toBe('');
      if (t.now.ask) {
        const was = t.now;
        expect(t.next()).toBe(was); // 選ぶまで進まない
        t.pick(n);
      } else t.next();
    }
    expect(i).toBeLessThan(200);
  }
});

it('塔の前で話が始まり、見終わると次の話に替わって、保存にも残る', () => {
  const g = createGame(1);
  Object.assign(g.player.pos, towerDoor());
  const [a] = actions(g);
  expect(a).toEqual({ do: 'story', id: 'tower' });
  expect(act(g, a)).toEqual([{ type: 'story', id: 'tower' }]);
  finish(g.inv, 'tower');
  expect(actions(g)[0]).toEqual({ do: 'story', id: 'rest1' });
  expect(storyOf(deserialize(serialize(g.inv))!)).toBe(1);
  finish(g.inv, 'valleyEnd');
  finish(g.inv, 'tower'); // 見返しても戻らない
  expect(actions(g)[0]).toEqual({ do: 'story', id: 'rest2' });
});

it('第1話を見る前と、第2話のあとは、谷で待ち伏せされない', () => {
  for (const story of [0, 2]) expect(createGame(1, { ...createInventory(), story, place: { map: 'valley', at: [0, -226, 0] } }).duel).toBeNull();
});

it('会話の間は何も進まず、時間が切れると終わって、周りの敵が戻る', () => {
  const g = arrive();
  expect(step(g).map((e) => e.type)).toEqual(['story']);
  expect(step(g, 2)).toEqual([]);
  beginDuel(g);
  g.duel!.left = 1;
  g.player.hp = g.player.maxHp = 1e6;
  const end = step(g, 1.2).find((e) => e.type === 'duelEnd');
  expect(end).toMatchObject({ how: 'time', torn: false });
  settleDuel(g);
  const { asleep } = g.duel!;
  expect(asleep.length).toBeGreaterThan(0);
  closeDuel(g);
  expect(g.duel).toBeNull();
  step(g, data.duel.wake + 4);
  expect(asleep.filter((i) => g.enemies[i].nest === undefined).every((i) => g.enemies[i].mode !== 'dead')).toBe(true);
  // 主を倒した部屋ではないので、帰る札は出ない
  expect(actions(g).some((a) => a.do === 'home')).toBe(false);
});

it('やられても大破せず、荷物も失わない', () => {
  const g = arrive();
  step(g);
  beginDuel(g);
  g.inv.cargo.mats = { 'crawler:0': 5 } as never;
  g.player.hp = 1;
  const events = step(g, 20);
  expect(events.find((e) => e.type === 'duelEnd')).toMatchObject({ how: 'lose' });
  expect(events.some((e) => e.type === 'playerDown' || e.type === 'cargoLost')).toBe(false);
  closeDuel(g);
  expect(g.player.hp).toBe(g.player.maxHp);
  expect(g.inv.cargo.mats).toEqual({ 'crawler:0': 5 });
});

it('倒しきっても相手は壊れず、もいだ腕の刀が手元に残る', () => {
  const g = arrive();
  step(g);
  beginDuel(g);
  const foe = g.enemies[g.duel!.foe];
  const events: GameEvent[] = [];
  damagePart(foe, 'armR', 1e6, { x: 0, y: 0, z: 1 }, events);
  expect(events.some((e) => e.type === 'partBreak')).toBe(true);
  damagePart(foe, 'core', 1e6, { x: 0, y: 0, z: 1 }, []);
  expect(foe.mode).toBe('fight');
  expect(step(g).find((e) => e.type === 'duelEnd')).toMatchObject({ how: 'win', torn: true });
});

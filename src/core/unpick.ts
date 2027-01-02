import { alive, createEnemy, damagePart, partPos, partRatio, type Enemy } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { clamp, vec } from './math';
import { ahead, BOUTS, stand, type Bout, type Duel, type Outcome, type Tag } from './story';
import { mapDef, type MapId } from './world';

/**
 * 第4話の戦い「ほどく手を止める」。動けないヒナノの機体を、両わきの組みかけが1つずつ外していき、奥の帯繰りが口へ巻いていく。
 * 組みかけ2体の槌と、巻き胴の3つをもぐと終わる。数値は data/story.json の bouts.unpick.captive
 */
export const CAPTIVE_PARTS = ['earL', 'earR', 'fan', 'armL', 'armR', 'legL', 'legR'] as const;
export type CaptivePart = (typeof CAPTIVE_PARTS)[number];
export type SideId = 'left' | 'right';

/** 耳がある間の声と、右の耳が外れたあとの声 */
type Pair = (string | null)[];
export interface CaptiveCfg {
  /** 彼女の機体の体の真ん中 [x, z] と、口へ進む速さ、両わきの組みかけまでの幅 */
  at: number[];
  speed: number;
  side: number;
  /** 帯繰りの立つ所 [x, z] と、帯の長さ */
  reel: number[];
  belt: number;
  /** 部位の固さ。火力の何秒分か。火力は fire の中に収めて使う */
  fire: number[];
  hammer: number;
  drum: number;
  /** スキルなどで火力の何倍も出ても、1秒に減るのは、固さ÷slow まで。超えた分は soft 倍だけ効く。burst は一度に受ける秒数 */
  slow: { hammer: number; drum: number; burst: number; soft: number };
  /** 撃たれて手を止める秒数と、そのあと止まらずに働く秒数 */
  stop: number;
  work: number;
  /** 外していく順と秒数。側ごとに、働いた秒数で数える */
  left: [CaptivePart, number][];
  right: [CaptivePart, number][];
  /** 帯の上を流れる、胴と脚だけの組みかけの数 */
  husks: number;
  /** 外されそうだと知らせる秒数（耳がある間、無くなったあと）と、声と声の間 */
  warn: number[];
  hush: number;
  /** 手を出すと来る楯守。first は1体めを呼ぶ傷（固さの割合）、alarm は知らせてから走り出すまで。core は胴の固さ、rate は1秒に減る量の限り（どちらも火力の何秒分か） */
  guard: { first: number; alarm: number; from: number[][][]; ring: number[]; gap: number; turn: number; core: number; rate: number; damage: number; run: number; jar: number; reel: number; near: number };
  /** 「逃げて」と言われたあと、本音がこぼれる残り秒数（at。槌が2つともげて、巻き胴だけになっていれば late）と、そのあと黙っている秒数、「逃げて」から空ける秒数（gap）、もいでから小さく言うまで */
  plea: { gap: number; at: number; late: number; still: number; fool: number };
  calls: {
    guard: { near: string[]; here: string[]; hit: string; fool: string; stay: string; halt: string };
    start: string; stop: string; wind: string; loose: string; slack: string; idle: string; hurt: string;
    /** 3つめは、逃げてと言ったあと。狙う所は教えず、起きたことだけを言う */
    soon: Partial<Record<CaptivePart, Pair>>; off: Partial<Record<CaptivePart, string>>; safe: Partial<Record<CaptivePart, string>>;
    next: { left: string; right: string; drum: string; hands: string; all: string };
    left: { at: number; say: Pair }[];
  };
}

/** 片側の組みかけ。t は外す手が働いた秒数、wait は手を止めている残り、busy は次に止められるまで */
export interface Hand { side: SideId; foe: number; t: number; wait: number; busy: number; torn: boolean; /** 立っている所。楯守に押されても、ここへ戻る */ at?: { x: number; z: number } }
/** 楯守。wait で呼ばれるのを待ち、near で足音が聞こえ、come で走ってきて、here で立ちふさがる */
export interface Guard { /** 盾の当たりを鳴らすまで */ clang?: number; foe: number; state: 'wait' | 'near' | 'come' | 'here' | 'down'; left: number; leg: number; turn: number; bare: boolean }
export interface Captive {
  guards: Guard[];
  /** ヒナノの機体。狙えず、当たらない */
  id: number;
  off: Record<CaptivePart, boolean>;
  /** 体の真ん中の、いまの z */
  z: number;
  hands: Hand[];
  drum: number;
  drumTorn: boolean;
  husks: number[];
  /** 口に着いて、挟まれた */
  bitten: boolean;
  /** 鳴らしたい声。先に並んだ物ほど急ぎ */
  calls: { text: string; rank: number; age: number; keep?: number }[];
  said: Record<string, number>;
  /** もいでから、次に狙う所を言うまでの秒数と、何にも当てていない秒数 */
  point: number;
  idle: number;
  /** いちばん後に言った声 */
  last?: string;
  /** 小さく言うまでの秒数。0 で何も無い */
  fool: number;
}

const cfgOf = (d: Duel) => BOUTS[d.bout].captive!;
const list = (c: CaptiveCfg, h: Hand) => c[h.side];
/** 次に外される部位と、あと何秒で外れるか。もう無ければ null */
export function nextOff(d: Duel, h: Hand): { part: CaptivePart; left: number } | null {
  const [hit] = list(cfgOf(d), h).filter(([k]) => !d.captive!.off[k]);
  return hit && !h.torn ? { part: hit[0], left: hit[1] - h.t } : null;
}
/** 左の耳を除いた、残りの部位の数 */
export const kept = (c: Captive) => CAPTIVE_PARTS.filter((k) => k !== 'earL' && !c.off[k]).length;
/** 口までの近さ。0 で始め、1 で口 */
export const nearness = (d: Duel) => clamp((cfgOf(d).at[1] - d.captive!.z) / (cfgOf(d).speed * BOUTS[d.bout].time), 0, 1);
/** 口がくわえる所から、帯繰りまで */
const MOUTH = 7;

/** 終わり方と、残った部位の数の札。時間切れと、こちらが倒れたときは、操縦席しか残らない */
export function tagsOf(how: Outcome, left: number, told = false): Tag[] {
  const n = how === 'win' ? left : 0;
  return [how, n >= 4 ? 'kept' : n > 0 ? 'few' : how === 'win' ? 'bare' : 'none', ...(told ? ['told' as const] : [])];
}

/** 前の話の間から、全員を持ち場に置いておく */
export function setUnpick(bout: Duel['bout'], cfg: Bout, foes: Enemy[], at: Duel['at'], asleep: number[], map: MapId): Duel {
  const c = cfg.captive!;
  const { power } = mapDef(map);
  const add = (type: Enemy['type'], make: Enemy['power']['make'], x: number, z: number, yaw: number) => {
    const e = createEnemy(foes.length, type, x, z, -2, { ...power, land: map, make });
    foes.push(Object.assign(e, { spare: true }));
    stand(e, { x, z }, yaw);
    return e;
  };
  const [x, z] = c.at;
  const hands = (['left', 'right'] as const).map((side): Hand => {
    // 仰向けで足を口へ向けているので、彼女の左は -X の側になる
    const s = side === 'left' ? -1 : 1;
    return { side, foe: add('halfling', { fit: 3, post: true }, x + s * c.side, z + 3, (-s * Math.PI) / 2).id, t: 0, wait: 0, busy: 0, torn: false };
  });
  const drum = add('reeler', { post: true, pace: c.speed }, c.reel[0], c.reel[1], 0);
  const her = Object.assign(add('hinano', undefined, x, z, Math.PI), { aside: true });
  const husks = Array.from({ length: c.husks }, (_, i) => add('halfling', { fit: 0, post: true }, x + 12, z + i * 9, 0).id);
  const { guard } = c;
  const guards = guard.from.map(([[gx, gz]]): Guard => {
    const e = add('warden', { post: true, guard: { run: guard.run, jar: guard.jar, reel: guard.reel, near: guard.near } }, gx, gz, 0);
    Object.assign(e, { spare: false });
    return { foe: e.id, state: 'wait', left: 0, leg: 1, turn: 0, bare: false };
  });
  const captive: Captive = { guards, fool: 0, id: her.id, off: Object.fromEntries(CAPTIVE_PARTS.map((k) => [k, false])) as Captive['off'], z, hands, drum: drum.id, drumTorn: false, husks, bitten: false, calls: [], said: {}, point: 0, idle: 0 };
  return { bout, phase: 'meet', foe: hands[0].foe, later: null, friend: her.id, escorts: [hands[1].foe, drum.id, ...guards.map((k) => k.foe), ...husks], asleep, at, left: cfg.time, how: null, said: 0, rest: 0, hush: 0, aid: 0, captive };
}

const away = (e: Enemy, aside = false) => Object.assign(e, { mode: 'dead', respawn: Infinity, aside });

/** 会話が終わった（とばした）ので、戦いを始める。左の耳は、その前の場面で外されている */
export function beginUnpick(g: Game, d: Duel) {
  const c = d.captive!;
  const cfg = cfgOf(d);
  const fire = clamp(g.stats.fire.any, cfg.fire[0], cfg.fire[1]);
  c.off.earL = true;
  Object.assign(g.player.pos, { x: d.at.x, y: 0, z: d.at.z });
  Object.assign(g.player, { vel: vec(), yaw: d.at.yaw, pitch: 0 });
  /** もぐ部位が、火力の sec 秒分になるよう、体ごと固さをそろえる */
  const harden = (id: number, sec: number, slow: number) => {
    const e = g.enemies[id];
    const k = (fire * sec) / e.parts.armR;
    e.power = { ...e.power, hp: e.power.hp * k };
    for (const p of Object.keys(e.parts) as (keyof Enemy['parts'])[]) e.parts[p] *= k;
    const rate = e.parts.armR / slow;
    e.ward = { pool: rate * cfg.slow.burst, rate, soft: cfg.slow.soft };
  };
  for (const h of c.hands) {
    harden(h.foe, cfg.hammer, cfg.slow.hammer);
    const e = g.enemies[h.foe];
    stand(e, { x: cfg.at[0] + (h.side === 'left' ? -1 : 1) * cfg.side, z: cfg.at[1] + 3 }, h.side === 'left' ? Math.PI / 2 : -Math.PI / 2);
    Object.assign(e, { mode: 'fight', provoked: 1, mem: { turn: 0, face: e.yaw } });
  }
  harden(c.drum, cfg.drum, cfg.slow.drum);
  const drum = g.enemies[c.drum];
  stand(drum, { x: cfg.reel[0], z: cfg.reel[1] }, 0);
  Object.assign(drum, { mode: 'fight', provoked: 1 });
  Object.assign(drum.mem, { len: cfg.belt });
  for (const i of c.husks) away(g.enemies[i]);
  for (const k of c.guards) {
    const e = away(g.enemies[k.foe]);
    const hp = (fire * cfg.guard.core) / e.parts.core;
    e.power = { ...e.power, hp: e.power.hp * hp, damage: e.power.damage * cfg.guard.damage };
    for (const p of Object.keys(e.parts) as (keyof Enemy['parts'])[]) e.parts[p] *= hp;
    e.ward = { pool: fire * cfg.guard.rate * 0.5, rate: fire * cfg.guard.rate, soft: cfg.slow.soft };
  }
  const her = g.enemies[c.id];
  stand(her, { x: cfg.at[0], z: cfg.at[1] }, Math.PI);
  away(her, true);
  Object.assign(g.lock, { enabled: true, enemy: c.hands[0].foe, chosen: c.hands[0].foe, part: 'armR' });
  Object.assign(d, { hush: 0.6 });
  call(c, cfg.calls.start, 4);
}

/** 声を並べる。rank が小さいほど急ぎ */
function call(c: Captive, text: string | null | undefined, rank: number, keep?: number) {
  if (text) c.calls.push({ text, rank, age: 0, keep });
}
const once = (c: Captive, key: string) => (c.said[key] ? false : ((c.said[key] = 1), true));
/** 待たせすぎた声は言わない。外されそうな知らせは、外れたあとに言うと変なので短め */
const STALE = [0.3, 1.8, 2.2, 2.5, 3];

/** 次に狙う所。巻き胴が残って残り35秒を切ったら巻き胴、ほかは次に外されるのが早い側 */
export function pointTo(d: Duel): SideId | 'drum' | 'hands' | 'all' {
  const c = d.captive!;
  const open = c.hands.filter((h) => !h.torn);
  if (!open.length) return c.drumTorn ? 'all' : 'drum';
  if (!c.drumTorn && d.left < 35) return 'drum';
  const [first] = open.map((h) => ({ h, left: nextOff(d, h)?.left ?? Infinity })).sort((a, b) => a.left - b.left);
  return first.h.side;
}

/** もがれた組みかけは、何も無かったように立って歩き去る */
function leave(e: Enemy, side: SideId, dt: number, d: Duel) {
  if (!e.aside) return;
  e.mem.gone = (e.mem.gone ?? 0) + dt;
  const s = side === 'left' ? -1 : 1;
  const k = clamp(e.mem.gone - 1.2, 0, 1);
  const v = { x: s * 5.4 * k, z: -3 * k };
  Object.assign(e, { vel: vec(v.x, 0, v.z), yaw: k > 0 ? Math.atan2(v.x, v.z) * k + e.yaw * (1 - k) : e.yaw });
  e.pos.x += v.x * dt;
  e.pos.z += v.z * dt;
  if (Math.abs(e.pos.x - cfgOf(d).at[0]) > 30) Object.assign(e, { aside: false });
}

/**
 * 楯守。手を出すと1体、槌か巻き胴をもぐともう1体が、棟の間から走ってくる。
 * 自機とヒナノの間に立って盾で射線をふさぐ。離れて追うことはしないので、横へ回るか、跳び越えるか、盾をはじけば抜けられる。倒さなくても勝てる
 */
function stepGuards(g: Game, d: Duel, dt: number, events: GameEvent[]) {
  const c = d.captive!;
  const cfg = cfgOf(d);
  const { guard, calls } = cfg;
  const her = g.enemies[c.id];
  const t = g.player;
  const open = [...c.hands.filter((h) => !h.torn).map((h) => h.foe), ...(c.drumTorn ? [] : [c.drum])];
  const torn = 3 - open.length;
  const scratched = torn > 0 || open.some((i) => partRatio(g.enemies[i], 'armR') < 1 - guard.first);
  c.guards.forEach((k, i) => {
    const e = g.enemies[k.foe];
    const path = guard.from[i];
    if (k.state === 'wait') {
      // 2体めは、1体めが着いてから
      if (i ? torn > 0 && c.guards[i - 1].state !== 'wait' && c.guards[i - 1].state !== 'near' : scratched) {
        Object.assign(k, { state: 'near', left: guard.alarm });
        events.push({ type: 'foe', enemy: k.foe, cue: 'alarm', pos: vec(path[0][0], 0, path[0][1]), size: guard.alarm });
        call(c, calls.guard.near[i], 2);
      }
      return;
    }
    if (k.state === 'near') {
      if ((k.left -= dt) > 0) return;
      const [[x, z], next] = path;
      stand(e, { x, z }, Math.atan2(next[0] - x, next[1] - z));
      Object.assign(e, { mode: 'fight', mem: { come: 1 } });
      k.state = 'come';
      return;
    }
    if (k.state === 'down') return;
    if (e.mode === 'dead') {
      k.state = 'down';
      e.respawn = Infinity;
      passed(c, cfg);
      return;
    }
    // 盾に当たったら、はじく。続けて当たっても、鳴らすのは間をあけて
    k.clang = Math.max(0, (k.clang ?? 0) - dt);
    const hit = events.find((q) => q.type === 'damage' && q.enemy === k.foe && q.part === 'armL');
    if (hit?.type === 'damage' && k.clang <= 0 && alive(e, 'armL')) {
      k.clang = 0.14;
      events.push({ type: 'foe', enemy: k.foe, cue: 'clang', pos: hit.pos ?? partPos(e, 'armL') });
    }
    e.ward!.pool = Math.min(e.ward!.rate * 0.5, e.ward!.pool + e.ward!.rate * dt);
    Object.assign(e, { mode: 'fight', provoked: 1 });
    if (!k.bare && !alive(e, 'armL')) {
      k.bare = true;
      passed(c, cfg);
    }
    // 狙われている槌の前へ立つ。離れた巻き胴までは行かない
    const aimed = g.enemies[open.find((q) => q === g.lock.enemy) ?? c.id];
    const post = Math.hypot(aimed.pos.x - her.pos.x, aimed.pos.z - her.pos.z) < guard.ring[3] ? aimed : her;
    const near = { x: t.pos.x - post.pos.x, z: t.pos.z - post.pos.z };
    const far = Math.hypot(near.x, near.z);
    const want = Math.atan2(near.x, near.z);
    if (k.state === 'come' && k.leg < path.length) {
      const [x, z] = path[k.leg];
      Object.assign(e.mem, { come: 1, gx: x, gz: z });
      if (Math.hypot(e.pos.x - x, e.pos.z - z) < 6) k.leg++;
      k.turn = Math.atan2(e.pos.x - post.pos.x, e.pos.z - post.pos.z);
      return;
    }
    // 回り込む速さに限りがあるので、すばやく横へ抜ければ間に合わない。2体いれば、左右に開いて並ぶ
    const both = c.guards.filter((q) => q.state === 'come' || q.state === 'here').length > 1;
    const to = want + (both ? (i ? 1 : -1) * guard.gap : 0);
    const turn = Math.atan2(Math.sin(to - k.turn), Math.cos(to - k.turn));
    k.turn += clamp(turn, -guard.turn * dt, guard.turn * dt) * (k.state === 'come' ? 3 : 1);
    const r = clamp(far - guard.ring[2], guard.ring[0], guard.ring[1]);
    const at = { x: post.pos.x + Math.sin(k.turn) * r, z: post.pos.z + Math.cos(k.turn) * r };
    Object.assign(e.mem, { gx: at.x, gz: at.z });
    if (k.state === 'here' || Math.hypot(e.pos.x - at.x, e.pos.z - at.z) > 9) return;
    k.state = 'here';
    e.mem.come = 0;
    // 話の要なので、ほかの声とぶつかっても、少し待って言う
    // 本音をこぼしたあとは、もう「逃げて」とは言わない。足音の声だけで足りる
    if (!c.said.stay) call(c, calls.guard.here[i], 1, 5);
    Object.assign(c.said, { plea: 1, stood: i + 1, pleaAt: d.left });
    events.push({ type: 'foe', enemy: k.foe, cue: 'bar', pos: { ...e.pos } });
  });
}
/** 狙っている部位と自機の間に、盾を構えた楯守が居るか。居る間は、枠と札の見せ方を変える */
export function covered(g: Game): boolean {
  const c = g.duel?.phase === 'fight' ? g.duel.captive : null;
  const aim = c && g.enemies.find((e) => e.id === g.lock.enemy);
  if (!c || !aim || c.guards.some((k) => k.foe === aim.id)) return false;
  const to = partPos(aim, g.lock.part);
  const from = g.player.pos;
  const l = Math.hypot(to.x - from.x, to.z - from.z) || 1;
  const [x, z] = [(to.x - from.x) / l, (to.z - from.z) / l];
  return c.guards.some((k) => {
    const e = g.enemies[k.foe];
    if (e.mode !== 'fight' || e.stun > 0 || !alive(e, 'armL') || from.y - e.pos.y > 7) return false;
    // 盾か、体のどちらかが間にあれば届かない
    return [partPos(e, 'armL'), e.pos].some((s) => {
      const along = (s.x - from.x) * x + (s.z - from.z) * z;
      return along > 0 && along < l + 1 && Math.abs((s.x - from.x) * z - (s.z - from.z) * x) < WIDE;
    });
  });
}
/** 盾の半分の幅（m） */
const WIDE = 2.6;

/** 楯守を退けたか、もいだ。2体めが立ちふさがったあとなら（「逃げて」を言ったかどうかは問わない）、少し間を置いて、小さく言う */
function passed(c: Captive, cfg: CaptiveCfg) {
  if (c.said.stood === c.guards.length && once(c, 'fool')) c.fool = cfg.plea.fool;
}

export function stepUnpick(g: Game, d: Duel, dt: number, events: GameEvent[]) {
  const c = d.captive!;
  const cfg = cfgOf(d);
  const bout = BOUTS[d.bout];
  const her = g.enemies[c.id];
  const drum = g.enemies[c.drum];
  const hears = !c.off.earR;
  const voice = cfg.calls;
  // 逃げてと言ったあとは、次に狙う所や、もぎ方を教えない。図と札で分かる
  const told = !!c.said.plea;
  const speak = () => {
    d.hush = Math.max(0, d.hush - dt);
    c.said.fled = Math.max(0, (c.said.fled ?? 0) - dt);
    for (const k of c.calls) k.age += dt;
    c.calls = c.calls.filter((k) => k.age <= (k.keep ?? STALE[k.rank])).sort((a, b) => a.rank - b.rank);
    const [now] = c.calls;
    if (!now || (d.hush > 0 && now.rank > 0)) return;
    // 前ぶれだけは、少し早めにでも割り込ませる
    if (d.hush > cfg.hush * 0.5) return;
    c.calls.shift();
    c.last = now.text;
    d.hush = cfg.hush;
    if ([...voice.guard.here, voice.guard.hit].includes(now.text)) c.said.fled = cfg.plea.gap;
    events.push({ type: 'duelWord', text: now.text, who: bout.who });
  };

  if (d.rest > 0) {
    // もげた瞬間か、口がくわえた瞬間を見せてから、話に移る
    g.shots = [];
    g.zones = [];
    for (const h of c.hands) leave(g.enemies[h.foe], h.side, dt, d);
    for (const k of c.guards) leave(g.enemies[k.foe], g.enemies[k.foe].pos.x < her.pos.x ? 'left' : 'right', dt, d);
    if (d.how !== 'win' && !c.bitten) {
      // 帯が一息に巻かれ、口がくわえる
      const to = cfg.reel[1] + MOUTH;
      her.pos.z = c.z = Math.max(to, her.pos.z - 46 * dt);
      if (her.pos.z <= to) {
        c.bitten = true;
        for (const k of CAPTIVE_PARTS) c.off[k] = true;
        events.push({ type: 'foe', enemy: c.id, cue: 'bitten', pos: { ...her.pos } });
      }
    }
    if (d.how !== 'lose' && d.rest < (bout.linger ?? 0) * 0.55 && once(c, 'end')) call(c, d.how === 'win' ? voice.next.all : null, 0);
    speak();
    if ((d.rest -= dt) > 0) return;
    d.phase = 'over';
    events.push({ type: 'duelEnd', id: bout.end, how: d.how!, torn: d.how === 'win', worn: false, tags: tagsOf(d.how!, kept(c), told) });
    return;
  }

  d.left -= dt;
  const hit = new Set(events.flatMap((e) => (e.type === 'damage' && e.attr !== 'wreck' && e.amount > 0 ? [e.enemy] : [])));
  c.idle = hit.size ? 0 : c.idle + dt;
  const torn = (e: Enemy) => {
    if (e.ward) e.ward.pool = Math.min(e.ward.rate * cfg.slow.burst, e.ward.pool + e.ward.rate * dt);
    // 胴を壊しても、部位をもいだのと同じに数える
    if (alive(e, 'armR') && e.parts.core > 1) return false;
    damagePart(e, 'armR', Infinity, vec(0, 0, -1), events);
    return true;
  };

  stepGuards(g, d, dt, events);
  for (const h of c.hands) {
    const e = g.enemies[h.foe];
    if (h.torn) {
      leave(e, h.side, dt, d);
      continue;
    }
    const next = nextOff(d, h);
    if (torn(e)) {
      h.torn = true;
      c.point = 2;
      const was = c.fool;
      passed(c, cfg);
      if (c.fool === was) call(c, next && voice.safe[next.part], 2);
      away(e, true);
      e.mem = { done: 1 };
      e.vel = vec();
      continue;
    }
    Object.assign(e, { mode: 'fight', provoked: 1 });
    if (!told && !c.said.loose && partRatio(e, 'armR') < 0.4 && once(c, 'loose')) call(c, voice.loose, 4);
    // 撃つと手が止まる。止めたあとしばらくは、撃たれても働く
    if (hit.has(e.id) && h.wait <= 0 && h.busy <= 0) {
      h.wait = cfg.stop;
      if (!told && once(c, 'stop')) call(c, voice.stop, 4);
    }
    const held = e.stun > 0 || e.float > 0 || e.air > 0.3;
    const turned = h.wait > 0;
    if (turned) {
      h.wait -= dt;
      if (h.wait <= 0) h.busy = cfg.work;
    } else if (!held) {
      h.busy = Math.max(0, h.busy - dt);
      if (next) h.t += dt;
    }
    // 彼女の機体に合わせて進み、外す部位の前に立つ
    const s = h.side === 'left' ? -1 : 1;
    const along = { fan: 3.4, earR: 4.4, earL: 4.4, armL: 1.4, armR: 1.4, legL: -2.2, legR: -2.2 }[next?.part ?? 'armL'];
    const to = { x: cfg.at[0] + s * cfg.side, z: her.pos.z + along };
    if (!held) {
      const go = (a: number, b: number) => clamp(b - a, -2.6 * dt, 2.6 * dt);
      const step = { x: go(e.pos.x, to.x), z: go(e.pos.z, to.z) };
      // 楯守と重なっても、押しのけられない
      e.pos.x = (c.said.plea && h.at ? h.at.x : e.pos.x) + step.x;
      e.pos.z = (c.said.plea && h.at ? h.at.z : e.pos.z) + step.z;
      h.at = { x: e.pos.x, z: e.pos.z };
      e.vel = vec(step.x / dt, 0, step.z / dt);
    }
    Object.assign(e.mem, { turn: turned ? h.wait : 0, face: (-s * Math.PI) / 2, toil: next && !turned ? 1 : 0, rush: next && next.left < 6 ? 1 : 0 });
    if (!next) continue;
    const warn = cfg.warn[hears ? 0 : 1];
    if (next.left <= warn && once(c, `soon-${next.part}`)) call(c, voice.soon[next.part]?.[told ? 2 : hears ? 0 : 1], 1);
    if (next.left > 0) continue;
    c.off[next.part] = true;
    call(c, voice.off[next.part], 2);
    // 「やられる！」の声が残っていたら、外れた声にすぐ替える
    if (c.last && (voice.soon[next.part] ?? []).includes(c.last)) d.hush = 0;
    c.calls = c.calls.filter((k) => k.rank !== 1 || !(voice.soon[next.part] ?? []).includes(k.text));
    events.push({ type: 'foe', enemy: c.id, cue: 'off', pos: { ...her.pos }, to: vec(CAPTIVE_PARTS.indexOf(next.part)) });
  }

  if (!c.drumTorn) {
    Object.assign(drum, { mode: 'fight', provoked: 1 });
    Object.assign(drum.pos, { x: cfg.reel[0], z: cfg.reel[1] });
    if (torn(drum)) {
      c.drumTorn = true;
      c.point = 2;
      away(drum, true);
      drum.vel = vec();
      if (c.hands.some((h) => !h.torn)) {
        call(c, told ? voice.guard.halt : voice.next.hands, 2);
        c.point = 0;
      }
    } else {
      her.pos.z -= cfg.speed * dt;
      if (!told && !c.said.slack && partRatio(drum, 'armR') < 0.4 && once(c, 'slack')) call(c, voice.slack, 4);
      for (const k of voice.left) if (d.left <= k.at && (!told || k.at < 10) && once(c, `left-${k.at}`)) call(c, k.say[c.off.earR ? 1 : 0], k.at ? 3 : 0);
    }
  }
  c.z = her.pos.z;

  if (c.point > 0 && (c.point -= dt) <= 0) {
    const to = pointTo(d);
    if (to !== 'all' && !told) call(c, voice.next[to], 4);
  }
  // 槌で殴ってくる前ぶれ。右の耳がある間だけ分かる
  if (hears) for (const e of events) if (e.type === 'foe' && e.cue === 'wind' && c.hands.some((h) => h.foe === e.enemy)) call(c, voice.wind, 0);
  // 1体めが着いてからは、撃たれた主人公のほうを心配する
  if (told && events.some((e) => e.type === 'playerHit') && once(c, 'hit')) c.said.hitAt = d.left;
  if (!c.said.stay && c.said.hitAt && d.left < c.said.hitAt - 1 && d.left < c.said.pleaAt - 4.5 && once(c, 'hitSaid')) call(c, voice.guard.hit, 3);
  if (c.fool > 0 && (c.fool -= dt) <= 0) call(c, voice.guard.fool, 1, 5);
  // 口が近くなって、強がりが切れる。ここだけは、ほかの声を黙らせる
  if (told && !c.drumTorn && d.left <= (c.hands.every((h) => h.torn) ? cfg.plea.late : cfg.plea.at) && d.hush <= 0 && c.fool <= 0 && !c.calls.some((k) => k.keep) && !(c.said.fled > 0) && once(c, 'stay')) {
    c.calls = [];
    call(c, voice.guard.stay, 0);
    speak();
    d.hush = cfg.plea.still;
  }
  if (c.idle > 12 && once(c, 'idle')) call(c, voice.idle, 4);
  if (g.player.hp < g.player.maxHp * 0.3 && once(c, 'hurt')) call(c, voice.hurt, 4);
  speak();

  // 勝手に狙う相手が替わるときは、楯守ではなく、槌か巻き胴へ。自分で選んだ楯守は、そのまま
  const aim = g.enemies.find((e) => e.id === g.lock.enemy);
  if (aim && g.lock.chosen !== aim.id && c.guards.some((k) => k.foe === aim.id)) {
    const to = pointTo(d);
    const id = to === 'drum' ? c.drum : c.hands.find((h) => h.side === to)?.foe;
    if (id !== undefined && Math.hypot(g.enemies[id].pos.x - g.player.pos.x, g.enemies[id].pos.z - g.player.pos.z) < g.lock.range) Object.assign(g.lock, { enemy: id, chosen: id, part: 'armR' });
  }

  const all = c.hands.every((h) => h.torn);
  d.how ??= c.drumTorn && (all || kept(c) === 0 || d.left <= 0) ? 'win' : d.left <= 0 ? 'time' : null;
  if (!d.how) return;
  // 外す物が無くなったか、くわえられたあとは、組みかけも仕事が終わったので帰っていく
  for (const h of c.hands) if (!h.torn) {
    const e = away(g.enemies[h.foe], true);
    e.mem = { done: 1 };
    e.vel = vec();
  }
  away(drum, true);
  // 残った楯守も、守る物が無くなったので、背を向けて戻っていく
  for (const k of c.guards) if (k.state === 'come' || k.state === 'here') {
    const e = away(g.enemies[k.foe], true);
    Object.assign(e, { mem: { done: 1 }, charge: 0, stun: 0, float: 0, missilesLeft: 0 });
    k.state = 'down';
  }
  d.rest = bout.linger ?? 0.1;
}

/** 戦いのあとの会話の立ち位置。落とし物は足元へ寄せる */
export function settleUnpick(g: Game, d: Duel) {
  const c = d.captive!;
  for (const k of c.guards) away(g.enemies[k.foe]);
  if (d.how && d.how !== 'win') {
    for (const k of CAPTIVE_PARTS) c.off[k] = true;
    g.enemies[c.id].pos.z = c.z = cfgOf(d).reel[1] + MOUTH;
  }
  const p = ahead({ x: cfgOf(d).at[0], z: g.enemies[c.id].pos.z, yaw: Math.PI }, -8, 11);
  Object.assign(g.player.pos, { x: p.x, y: 0, z: p.z });
  Object.assign(g.player, { vel: vec(), yaw: Math.PI - 0.7, pitch: 0 });
  g.loot.forEach((l, i) => Object.assign(l.pos, { ...ahead(d.at, 9 + (i % 3) * 2, ((i % 5) - 2) * 2.5), y: 0 }));
}

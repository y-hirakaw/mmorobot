import arts from '../data/arts.json';
import cfg from '../data/kanade.json';
import playerCfg from '../data/player.json';
import weapons from '../data/weapons.json';
import { artDef, type ArtId } from './arts';
import { deal, rateOf, type Attr } from './damage';
import { alert, alive, enemyDef, partPos, type Enemy, type PartId } from './enemy';
import type { GameEvent } from './events';
import type { Game } from './game';
import { slash } from './melee';
import { clamp, distXZ, toWorld, vec, type Vec3 } from './math';
import { velocityTo } from './shots';
import { stamp } from './use';
import { figures } from './tune';

/**
 * カナデ（シラベの上位タイプ）。攻撃を続けると調子が上がり、上がるほど自分の残像が一緒に攻撃する（docs/memo/kanade.md）。
 * カナデになった乗り手が乗っている間だけ g.kanade があり、ほかの人では null なので何も起きない（core/ascend.ts の attune）。
 */
export type KanadeArt = 'chainRush' | 'rondo' | 'salvo' | 'finale';
type Source = 'armR' | 'armL' | KanadeArt;
/** 残像があとから当てる分。同じ部位の分は足してまとめる */
interface Echo { use?: number; n: number; from: Source; left: number; age: number; hits: { enemy: number; part: PartId; amount: number; attr: Attr }[] }
export interface Kanade {
  /** 調子。0〜100 */
  tempo: number;
  /** 下がり始めるまでと、種類を変えた分がまた付くまでの秒数 */
  hold: number;
  gap: number;
  last: Source | null;
  echoes: Echo[];
  /** 連ね縮地。続けて踏み込んだ数と、最後に踏み込んでからの秒数。open は、もう1回へつないでよいか */
  chain: { n: number; age: number; open: boolean };
  rondo: { t: number; ring: number; rings: number; level: number; radius: number; use?: number } | null;
  salvo: { tick: number; list: { arm: 'armR' | 'armL'; share: number }[]; level: number; enemy: number | null; part: PartId; use?: number } | null;
  finale: { t: number; cut: number; level: number; power: number; enemy: number | null; part: PartId; at: Vec3; yaw: number; use?: number } | null;
}
export const createKanade = (): Kanade => ({ tempo: 0, hold: 0, gap: 0, last: null, echoes: [], chain: { n: 0, age: 99, open: false }, rondo: null, salvo: null, finale: null });

export const isKanade = (id: ArtId): id is KanadeArt => artDef(id).type === 'kanade';
/** 調子の段。0〜3 */
export const stepOf = (k: Pick<Kanade, 'tempo'>) => cfg.tempo.steps.filter((v) => k.tempo >= v).length;
/** いま一緒に攻撃する残像の数 */
export const ghostsOf = (k: Pick<Kanade, 'tempo'>) => cfg.echo.ghosts[stepOf(k)];
/** 武器の速さに掛ける倍率。1段から上がる */
export const paceUp = (g: Pick<Game, 'kanade'>) => (g.kanade && stepOf(g.kanade) ? cfg.pace : 1);
/** 総奏を使うには、少なくとも1段の調子が要る */
export const short = (g: Pick<Game, 'kanade'>, id: ArtId) => id === 'finale' && (!g.kanade || stepOf(g.kanade) < 1);

const find = (g: Game, id: number | null) => g.enemies.find((e) => e.id === id && e.mode !== 'dead') ?? null;
const around = (g: Game, c: Vec3, r: number) => g.enemies.filter((e) => e.mode !== 'dead' && e.arrive <= 0 && !e.mem.gone && distXZ(e.pos, c) < r + enemyDef(e).radius * enemyDef(e).scale && Math.abs(partPos(e, 'core').y - c.y) < r + 8);

function set(g: Game, k: Kanade, to: number, events: GameEvent[]) {
  const was = stepOf(k);
  k.tempo = clamp(to, 0, cfg.tempo.max);
  const n = stepOf(k);
  if (n !== was) events.push({ type: 'kanade', cue: 'step', n, pos: { ...g.player.pos } });
}

/** 当てた。武器は、連射の速さに関係なく1秒あたり同じだけ上がる。直前と違う攻撃なら多めに上がる */
function raise(g: Game, k: Kanade, from: Source, share: number, events: GameEvent[]) {
  const t = cfg.tempo;
  const arm = from === 'armR' || from === 'armL' ? g.stats[from] : null;
  let add = (arm ? t.perSecond * Math.min(t.longest, arm.interval) / (arm.pellets ?? 1) : t.art) * share;
  if (k.last && k.last !== from && k.gap <= 0) {
    add += t.change;
    k.gap = t.changeGap;
  }
  k.last = from;
  k.hold = t.hold;
  set(g, k, k.tempo + add, events);
}

/**
 * 自分の攻撃が終わったところで呼ぶ。events の from より後ろに出たダメージを読み、調子を上げて、残像の分を予約する。
 * 実際に与えた量の3割を写すので、倍率もクリティカルも1回だけ掛かる。残像の分（echo）は読まないので、残像が残像を呼ぶことはない
 */
export function played(g: Game, source: Source | 'rush', events: GameEvent[], from: number, share = 1) {
  const k = g.kanade;
  if (!k || source === 'rush') return;
  const list = events.slice(from);
  const hits = list.flatMap((e) => (e.type === 'damage' && !e.echo && e.attr !== 'wreck' && e.amount > 0 ? [{ enemy: e.enemy, part: e.part, amount: e.amount * cfg.echo.rate, attr: e.attr, use: e.use }] : []));
  if (!hits.length) return;
  const { use } = hits[0];
  const n = ghostsOf(k);
  raise(g, k, source, share, events);
  if (source === 'chainRush') linked(g, k, list, events);
  // 輪舞の残像は、外側を回る輪として別に当てる
  if (source === 'rondo') return;
  const arm = source === 'armR' || source === 'armL' ? g.stats[source] : null;
  for (let i = 0; i < n; i++) {
    let q = k.echoes.find((e) => e.n === i + 1 && e.from === source && e.use === use && e.age < cfg.echo.join);
    // 連射する武器は、少し溜めてから1回にまとめて当てる
    if (!q) k.echoes.push((q = { use, n: i + 1, from: source, left: cfg.echo.delay[i] + (arm && arm.interval < cfg.echo.join ? cfg.echo.join : 0), age: 0, hits: [] }));
    for (const h of hits) {
      const same = q.hits.find((b) => b.enemy === h.enemy && b.part === h.part);
      if (same) same.amount += h.amount;
      else q.hits.push({ enemy: h.enemy, part: h.part, amount: h.amount, attr: h.attr });
    }
  }
}

/** 残像が1か所に当てる。その部位がもう無ければ胴に入る */
function trace(g: Game, h: Echo['hits'][number], n: number, events: GameEvent[]) {
  const e = find(g, h.enemy);
  if (!e || e.arrive > 0) return;
  const part = alive(e, h.part) ? h.part : 'core';
  events.push({ type: 'kanade', cue: 'echo', n, enemy: e.id, part, pos: partPos(e, part) });
  const from = events.length;
  const dir = vec(Math.sin(g.player.yaw), 0, Math.cos(g.player.yaw));
  deal(g, e, part, h.amount, h.attr, dir, events, undefined, true);
  // 斬りをなぞった分で倒れたら、斬って倒したときと同じ崩れ方をする
  const down = h.attr === 'slash' && events.slice(from).find((k) => k.type === 'enemyDown' && k.enemy === e.id);
  if (down && down.type === 'enemyDown') down.cut = { dir, tilt: n === 1 ? 0.6 : -0.6, clean: false };
}

/** 連ね縮地で部位を落とすか倒したら、続けてもう1回。3回で打ち止めにする */
function linked(g: Game, k: Kanade, list: GameEvent[], events: GameEvent[]) {
  const c = k.chain;
  if (!c.open || c.n >= cfg.chain.times || !list.some((e) => e.type === 'partBreak' || e.type === 'enemyDown')) return;
  c.open = false;
  g.casting.wait.chainRush = cfg.chain.again;
  events.push({ type: 'kanade', cue: 'again', n: c.n, pos: { ...g.player.pos } });
}

/** 右と左の、いま撃てる腕。左手で荷を抱えている間と大剣の間は、右だけになる */
const armsOf = (g: Game) => (g.stats.armR.melee?.great || g.inv.cargo.hand ? ['armR' as const] : ['armR' as const, 'armL' as const]);

/** スキルを使った。縮地の踏み込みそのものは cast.ts が進める */
export function perform(g: Game, id: KanadeArt, level: number, target: Enemy | null, events: GameEvent[], use?: number) {
  const k = g.kanade;
  if (!k) return;
  const part = target ? g.lock.part : 'core';
  const now = figures(g.stats, id, level);
  if (id === 'chainRush') {
    // つないだ時だけ数え続ける。待ち時間が明けてから使った時は、1回目に戻る
    const on = k.chain.n > 0 && !k.chain.open && k.chain.age < now.cooldown;
    k.chain = { n: on ? k.chain.n + 1 : 1, age: 0, open: true };
  } else if (id === 'rondo') {
    k.rondo = { t: cfg.rondo.hit, ring: 0, rings: ghostsOf(k), level, radius: now.radius + stepOf(k) * cfg.rondo.perStep, use };
  } else if (id === 'salvo') {
    const arms = armsOf(g);
    const list = arms.flatMap((arm) => {
      const w = g.stats[arm];
      const n = w.melee ? cfg.salvo.slashes : clamp(Math.round(0.6 / w.interval), 2, cfg.salvo.beats);
      return Array.from({ length: n }, (_, i) => ({ arm, share: 1 / n / arms.length, at: (i + (arm === 'armL' ? 0.5 : 0)) / n }));
    });
    k.salvo = { tick: cfg.salvo.wind, list: list.sort((a, b) => a.at - b.at).map(({ arm, share }) => ({ arm, share })), level, enemy: target?.id ?? null, part, use };
    events.push({ type: 'kanade', cue: 'volley', n: 0, pos: { ...g.player.pos } });
  } else {
    const c = cfg.finale;
    const p = g.player;
    const at = target ? { ...target.pos } : vec(p.pos.x + Math.sin(p.yaw) * arts.reach, p.pos.y, p.pos.z + Math.cos(p.yaw) * arts.reach);
    k.finale = { t: c.wind, cut: 0, level, power: c.least + (1 - c.least) * (k.tempo / cfg.tempo.max), enemy: target?.id ?? null, part, at, yaw: p.yaw, use };
    k.echoes = [];
    events.push({ type: 'kanade', cue: 'gather', n: c.cuts, pos: at, enemy: target?.id });
    set(g, k, 0, events);
  }
}

/** 輪の1周分。ring が 0 なら自分、1 からは残像 */
function circle(g: Game, r: NonNullable<Kanade['rondo']>, events: GameEvent[]) {
  const a = arts.list.rondo;
  const p = g.player;
  const wide = r.radius + r.ring * cfg.rondo.wider;
  const amount = figures(g.stats, 'rondo', r.level).hit(a.damage, a.might);
  events.push({ type: 'kanade', cue: 'ring', n: r.ring, pos: { ...p.pos }, radius: wide });
  const from = events.length;
  for (const e of around(g, p.pos, wide)) {
    const part = e.id === g.lock.enemy && alive(e, g.lock.part) ? g.lock.part : 'core';
    if (r.ring) {
      const { rate } = rateOf(g.stats.bonus, e, part, 'slash');
      trace(g, { enemy: e.id, part, amount: amount * cfg.echo.rate * rate, attr: 'slash' }, r.ring, events);
      continue;
    }
    const d = distXZ(e.pos, p.pos) || 1;
    const dir = vec((e.pos.x - p.pos.x) / d, 0, (e.pos.z - p.pos.z) / d);
    events.push({ type: 'slash', by: 'rondo', enemy: e.id, pos: partPos(e, part), dir });
    slash(g, e, part, amount, dir, a.tilt, events);
  }
  stamp(events, from, r.use);
  if (!r.ring) played(g, 'rondo', events, from);
}

/** 斉射の1発。近接武器は、斬りをそのまま飛ばす */
function volley(g: Game, s: NonNullable<Kanade['salvo']>, events: GameEvent[]) {
  const { arm, share } = s.list.shift()!;
  const c = cfg.salvo;
  const a = arts.list.salvo;
  const p = g.player;
  const w = g.stats[arm];
  const e = find(g, s.enemy);
  const part = e && alive(e, s.part) ? s.part : 'core';
  const [mx, my, mz] = weapons.muzzle[arm];
  const from = toWorld(p.pos, p.yaw, vec(mx, my + Math.sin(p.pitch) * mz, mz * Math.cos(p.pitch)));
  const to = e ? partPos(e, part) : toWorld(vec(p.pos.x, p.pos.y + playerCfg.eyeHeight, p.pos.z), p.yaw, vec(0, Math.sin(p.pitch) * 120, Math.cos(p.pitch) * 120));
  const gun = !w.melee && !w.plate && !w.grasp && !w.frame;
  g.shots.push({
    id: g.nextShot++, kind: w.melee ? 'blade' : gun ? w.kind : 'rifle', arm: 'art', pos: from, vel: velocityTo(from, to, gun ? Math.max(c.speed, w.speed) : c.speed, e ? 0.03 : 0.01, g.rng),
    life: c.life, damage: figures(g.stats, 'salvo', s.level).hit(a.damage, a.might) * share, homing: c.homing, blast: gun ? w.blast : 0, size: c.size, aim: e ? { enemy: e.id, part } : null,
    salvo: { share }, use: s.use, ...(w.melee ? { look: 'wave' as const } : {}), ...(gun && w.attr ? { attr: w.attr } : {}),
  });
  events.push({ type: 'kanade', cue: 'volley', n: arm === 'armR' ? 1 : 2, pos: from });
}

/** 総奏の1人分。狙った部位へ入れ、周りの敵には胴へ半分 */
function cut(g: Game, f: NonNullable<Kanade['finale']>, events: GameEvent[]) {
  const c = cfg.finale;
  const a = arts.list.finale;
  const { hit, radius } = figures(g.stats, 'finale', f.level);
  const amount = (hit(a.damage, a.might) * f.power) / c.cuts;
  const main = find(g, f.enemy);
  const turn = f.yaw + Math.PI / 4 + (f.cut * Math.PI) / 2;
  const dir = vec(-Math.sin(turn), 0, -Math.cos(turn));
  events.push({ type: 'kanade', cue: 'cut', n: f.cut, pos: main ? partPos(main, alive(main, f.part) ? f.part : 'core') : { ...f.at, y: f.at.y + 5 }, radius });
  const first = events.length;
  for (const e of around(g, f.at, radius)) {
    const part = e === main && alive(e, f.part) ? f.part : 'core';
    alert(e, events);
    slash(g, e, part, amount * (e === main ? 1 : c.side), dir, a.tilt * (f.cut % 2 ? -1 : 1), events);
  }
  stamp(events, first, f.use);
}

/** 調子と残像を進める。自機と近接武器が動いたあと、毎コマ呼ぶ */
export function stepKanade(g: Game, dt: number, events: GameEvent[]) {
  const k = g.kanade;
  if (!k) return;
  const p = g.player;
  if (p.down > 0) {
    if (k.tempo > 0) set(g, k, 0, events);
    Object.assign(k, { ...createKanade() });
    return;
  }
  k.gap = Math.max(0, k.gap - dt);
  k.chain.age += dt;
  if ((k.hold -= dt) <= 0 && k.tempo > 0) set(g, k, k.tempo - cfg.tempo.fall * dt, events);

  for (const q of k.echoes) {
    q.age += dt;
    if ((q.left -= dt) > 0) continue;
    const from = events.length;
    for (const h of q.hits) trace(g, h, q.n, events);
    stamp(events, from, q.use);
    if (q.from === 'chainRush') linked(g, k, events.slice(from), events);
  }
  k.echoes = k.echoes.filter((q) => q.left > 0);

  const r = k.rondo;
  if (r && (r.t -= dt) <= 0) {
    circle(g, r, events);
    r.t += cfg.rondo.lag;
    if (++r.ring > r.rings) k.rondo = null;
  }
  const s = k.salvo;
  if (s && (s.tick -= dt) <= 0) {
    while (s.list.length && s.tick <= 0) {
      volley(g, s, events);
      s.tick += cfg.salvo.gap;
    }
    if (!s.list.length) k.salvo = null;
  }
  const f = k.finale;
  if (f) {
    const e = find(g, f.enemy);
    if (e) f.at = { ...e.pos };
    f.t -= dt;
    while (k.finale && f.t <= 0) {
      cut(g, f, events);
      f.t += cfg.finale.gap;
      if (++f.cut >= cfg.finale.cuts) k.finale = null;
    }
  }
}

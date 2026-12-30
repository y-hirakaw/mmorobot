// 機械（AIが設計する無人機）と人のロボの形を、交互に最適化する共進化シミュレーション。
//   node tools/evolve.mjs   → tools/evolved.json
// 形を決めるための簡単なモデルで、実際の兵器の性能を予測するものではない。
// 係数は、向きと桁が物理に合うように置いた仮定。
import { writeFileSync } from 'node:fs';
import { ATTACK, DEFEND, droneRace } from './dronerace.mjs';

const race = droneRace();
/** その年に、相手の無人機が防ぎをくぐって届く度合い。これが地上の機体への空からの圧力になる */
let air = { machine: 0.3, human: 0.3 };

let seed = 2126;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sig = (x) => 1 / (1 + Math.exp(-x));

// ---- 遺伝子
const GENES = {
  mass: [0.04, 400, 'log'], // t
  flat: [0.4, 4, 'log'], // 幅/高さ
  long: [0.7, 4, 'log'], // 奥行き/幅
  leg: [0.15, 2.2, 'log'], // 胴の下のすき間 / 胴の大きさ
  armor: [0.03, 0.6, 'lin'], // 質量に占める割合
  front: [0, 1, 'lin'], // 装甲を前面へ寄せる度合い
  weapon: [0.0, 0.4, 'lin'],
  cargo: [0.0, 0.6, 'lin'],
  eyes: [1, 12, 'int'],
  modules: [1, 10, 'int'], // 独立して動ける区画の数
  boost: [0, 0.25, 'lin'], // 推進剤と噴射器の割合
  points: [0, 6, 'int'], // 外付けの取り付け口
  roof: [0, 1, 'lin'], // 装甲を上面へ回す度合い
  guard: [0, 0.12, 'lin'], // 空を撃ち落とす小さな砲の割合
};
const LOCO = ['wheel', 'track', 'leg2', 'leg4', 'leg6', 'leg8', 'fly'];
const ARMS = ['gun', 'long', 'missile', 'claw', 'jam', 'none'];

const random = (human) => {
  const g = { loco: LOCO[Math.floor(rnd() * LOCO.length)], arm: ARMS[Math.floor(rnd() * ARMS.length)], human };
  for (const [k, [a, b, t]] of Object.entries(GENES)) g[k] = t === 'log' ? a * (b / a) ** rnd() : t === 'int' ? Math.round(a + rnd() * (b - a)) : a + rnd() * (b - a);
  return g;
};
const mutate = (p, q) => {
  const g = {};
  for (const k of Object.keys(p)) g[k] = rnd() < 0.5 ? p[k] : q[k];
  for (const [k, [a, b, t]] of Object.entries(GENES)) {
    if (rnd() > 0.35) continue;
    if (t === 'log') g[k] = clamp(g[k] * Math.exp(gauss() * 0.22), a, b);
    else if (t === 'int') g[k] = clamp(Math.round(g[k] + gauss() * 1.2), a, b);
    else g[k] = clamp(g[k] + gauss() * (b - a) * 0.09, a, b);
  }
  if (rnd() < 0.05) g.loco = LOCO[Math.floor(rnd() * LOCO.length)];
  if (rnd() < 0.05) g.arm = ARMS[Math.floor(rnd() * ARMS.length)];
  return g;
};

// ---- 体の性質
const CREW = 1.6; // 人を守る区画と生命維持の最小質量（t）
function body(g) {
  const legs = g.loco.startsWith('leg') ? Number(g.loco[3]) : 0;
  // 細長い胴や平たい胴は、同じ強さにするのに骨組みが余計に要る。大きいほど自重を支える骨組みも増える（二乗三乗則）
  const frame = 0.05 * Math.log(g.flat) ** 2 + 0.07 * Math.log(g.long) ** 2 + 0.055 * (g.mass / 40) ** 0.45 + (legs ? 0.05 * g.leg * (g.mass / 20) ** 0.3 : 0);
  const fixed = 0.12 + frame + legs * 0.018 + (g.modules - 1) * 0.022 + g.eyes * 0.006 + g.points * 0.02 + (g.loco === 'fly' ? 0.35 : g.loco === 'track' ? 0.12 : 0.05) + (g.human ? CREW / g.mass : 0);
  const used = fixed + g.armor + g.weapon + g.cargo + g.boost + g.guard + 0.1 * g.roof * g.armor;
  const power = 1 - used; // 残りが動力と電池
  const L = Math.cbrt(g.mass / 1.3);
  const h = L * (g.flat ** 2 * g.long) ** (-1 / 3);
  const w = h * g.flat;
  const d = w * g.long;
  const clear = legs ? g.leg * L : g.loco === 'fly' ? 0 : 0.25 * L;
  const surface = 2 * (w * h + w * d + h * d);
  const plate = (g.armor * g.mass * 1000) / (7.85 * surface); // mm
  const frontArea = w * h + legs * 0.04 * clear * L;
  const sideArea = d * h + legs * 0.04 * clear * L;
  const p = clamp(power, 0.001, 1);
  const agility = clamp(p / 0.25, 0, 1.3) / g.mass ** 0.08;
  const base = g.loco === 'fly' ? 45 : legs ? 2.4 * Math.sqrt(9.8 * Math.max(clear, 0.05)) * (legs === 2 ? 1.05 : 1) : g.loco === 'track' ? 14 : 22;
  // 荒れ地で実際に出せる速さ。車輪は道を外れると遅い
  const rough = legs ? 0.9 : g.loco === 'fly' ? 1 : g.loco === 'track' ? 0.75 : 0.42 + 0.3 * sig(Math.log(clear / 0.8) * 2);
  const turn = 1 / (1 + (d / 16) ** 2);
  const speed = base * rough * (0.4 + 0.6 * turn) * Math.min(1.1, agility) * (1 + (g.boost * 6) / (1 + (g.mass / 60) ** 0.6));

  // 地形ごとの動ける割合
  const over = (size) => (g.loco === 'fly' ? 1 : sig(Math.log((legs ? clear * 0.8 : clear * 0.9) / size) * 2.4) * (0.35 + 0.65 * turn));
  const foot = legs ? legs * 0.035 * L * L : g.loco === 'track' ? 0.5 * w * d : 0.09 * w * d;
  const press = (g.mass * 9.8) / foot; // kPa
  const sand = g.loco === 'fly' ? 1 : 1 / (1 + (press / 260) ** 2);
  const terrain = {
    road: g.loco === 'fly' ? 0.8 : 1,
    rubble: over(0.55) * (g.loco === 'wheel' ? 0.55 : g.loco === 'track' ? 0.85 : 1) * (legs === 2 ? 0.8 : 1),
    sand,
    inside: Math.exp(-((Math.max(w, 0.2) / 1.6) ** 2)) * Math.exp(-(((clear + h) / 2.6) ** 4)) * (g.loco === 'fly' ? 0.5 : over(0.22)) * (legs ? 1 : 0.55),
  };
  const lifts = g.loco !== 'fly' || (g.mass < 3 && g.armor + g.weapon + g.cargo < 0.32);
  const ok = power > 0.08 && lifts && press < 1500 && (!legs || L * g.leg < 9);
  const cost = g.mass ** 0.93 * (1 + 0.35 * (g.mass / 80) ** 1.1 + legs * 0.05 + g.eyes * 0.02 + g.modules * 0.03 + g.points * 0.03 + g.boost * 2 + (g.loco === 'fly' ? 1 : 0)) + (g.human ? 9 : 0.03); // 人の側は操縦者を失う重みが乗る
  // 1つ壊れたときに動き続けられる割合
  const limp = legs === 2 ? 0.12 : legs === 4 ? 0.5 : legs === 6 ? 0.86 : legs === 8 ? 0.93 : g.loco === 'fly' ? 0.15 : g.loco === 'track' ? 0.3 : 0.5;
  return { legs, power: p, L, h, w, d, clear, tall: clear + h, plate, frontArea, sideArea, speed, terrain, ok, cost, limp, press };
}

// ---- 戦い
const armOf = (g) => {
  const m = g.weapon * g.mass;
  const k = m ** 0.62;
  return {
    gun: { pen: 17 * m ** 0.5, dps: 9 * k, range: 70 + 30 * m ** 0.3, need: 0 },
    long: { pen: 31 * m ** 0.5, dps: 4.2 * k, range: 260 + 120 * m ** 0.35, need: 0 },
    missile: { pen: 42 * Math.min(1, m / 0.5) ** 0.5, dps: 4.6 * k, range: 190, need: 0 },
    claw: { pen: 40 * m ** 0.5, dps: 9.5 * k, range: 5, need: 1 },
    jam: { pen: 0, dps: 0, range: 120, need: 0 },
    none: { pen: 0, dps: 0, range: 0, need: 0 },
  }[g.arm];
};

let useSkill = true;
/** x が y に1秒あたり与える、撃破までの割合 */
function threat(x, X, y, Y, many = 1) {
  const a = armOf(x);
  if (!a.dps) return 0;
  // 近づかないと届かない武器は、詰められる速さで価値が決まる
  const reach = a.need ? sig((X.speed - Y.speed * 0.8) / 6) * Math.exp(-(armOf(y).range + 20) / (7 * X.speed + 20)) : clamp(a.range / (armOf(y).range + 40), 0.35, 1.7);
  // 狙われる面。前面だけ厚くしても、数や速さで横を取られる
  const flank = clamp(0.28 + (X.speed - Y.speed) / 70 + 0.13 * Math.log(many), 0.06, 0.85);
  const thick = Y.plate * (1 + 3.2 * y.front);
  const thin = Y.plate * (1 - 0.75 * y.front);
  const go = (t) => sig((a.pen - t) / (0.18 * t + 1.2));
  const pierce = go(thick) * (1 - flank) + go(thin) * flank;
  const area = Y.frontArea * (1 - flank) + Y.sideArea * flank;
  const aim = 1 - 0.32 ** (x.eyes / 1.8);
  const hit = clamp((area / (area + 2.2)) * aim * Math.exp(-Y.speed / (a.need ? 60 : 45)), 0.02, 0.95);
  // 急所。区画が少なく、目が1か所だと、狙い撃ちで止まる
  const weak = (y.human ? 1.15 : 1) / y.modules ** 0.45 + 0.35 / y.eyes + 0.45 * (1 - Y.limp);
  // 手足のある人の体に近いほど、操縦者は早く上達する（人の側だけに置いた仮定）
  const skill = x.human && useSkill ? { leg2: 1.45, leg4: 1.1, leg6: 0.9, leg8: 0.8 }[x.loco] ?? 1 : 1;
  return (skill * a.dps * hit * pierce * weak) / (6 * y.mass ** 0.72);
}

/** 同じ費用をかけたときの勝ち目 */
function duel(x, X, y, Y, budget = 150) {
  const nx = Math.min(60, budget / X.cost);
  const ny = Math.min(60, budget / Y.cost);
  const sx = nx ** 1.55 * threat(x, X, y, Y, nx / ny);
  const sy = ny ** 1.55 * threat(y, Y, x, X, ny / nx);
  const jam = (g, n) => (g.arm === 'jam' ? 1 + 0.6 * (1 - Math.exp(-g.weapon * g.mass)) * Math.min(n, 3) : 1);
  return (sx * jam(x, nx)) / (sx * jam(x, nx) + sy * jam(y, ny) + 0.25);
}

const go = (T, w) => Object.entries(w).reduce((v, [k, r]) => v + T[k] * r, 0);
const wild = { road: 0.12, rubble: 0.4, sand: 0.35, inside: 0.13 };
const open = { road: 0.2, rubble: 0.35, sand: 0.45 };
/** 空から来る物に耐えて残る割合。遅くて広い機体ほど狙われる */
const sky = (g, B) => {
  const p = (g.human ? air.machine : air.human) * 1.5;
  const seen = 1 - Math.exp(-(B.w * B.d) / 7);
  const cover = 1 - 0.7 * g.roof * (1 - Math.exp(-B.plate / 7));
  const shot = Math.exp(-g.guard * 26 * Math.min(1, g.mass / 2) ** 0.4);
  return Math.exp(-p * (0.35 + seen) * cover * shot * Math.exp(-B.speed / 40) * (g.modules > 1 ? g.modules ** -0.25 : 1));
};
const vsAll = (g, B, foes) => foes.reduce((v, f) => v + duel(g, B, f, f.B), 0) / foes.length;
const live = (g, B, foes) => foes.reduce((v, f) => v + 1 / (1 + 14 * threat(f, f.B, g, B)), 0) / foes.length;

// 機械側の仕事。network が必要とする役割ごとに形が分かれる
const MACHINE = {
  search: { name: '屋内を探す', fit: (g, B, f) => (B.terrain.inside ** 1.4 * (B.speed / 8) ** 0.4 * (1 - 0.4 ** (g.eyes / 2)) * live(g, B, f) ** 0.3) / B.cost ** 0.35 },
  watch: { name: '見張る', fit: (g, B, f) => (go(B.terrain, open) * (B.tall + 1) ** 0.5 * (1 - 0.5 ** (g.eyes / 2)) * live(g, B, f) * (0.4 + vsAll(g, B, f))) / B.cost ** 0.4 },
  swarm: { name: '数で襲う', fit: (g, B, f) => (go(B.terrain, wild) * vsAll(g, B, f) ** 1.2 * (B.speed / 10) ** 0.5) / B.cost ** 0.5 },
  line: { name: 'ロボを倒す', fit: (g, B, f) => go(B.terrain, wild) * vsAll(g, B, f) ** 1.6 * live(g, B, f) ** 0.5 * (B.speed / 10) ** 0.25 * sig((g.mass - 9) / 3) },
  siege: { name: '遠くから撃つ', fit: (g, B, f) => (g.arm === 'long' || g.arm === 'missile' ? 1 : 0.1) * armOf(g).range ** 0.8 * (g.weapon * g.mass) ** 0.45 * go(B.terrain, open) * vsAll(g, B, f) ** 0.5 / B.cost ** 0.35 },
  jam: { name: '通信を断つ', fit: (g, B, f) => (g.arm === 'jam' ? 1 : 0.02) * (1 - Math.exp(-g.weapon * g.mass)) * (B.tall + 2) ** 0.7 * go(B.terrain, open) * live(g, B, f) ** 1.2 / B.cost ** 0.3 },
  haul: { name: '運ぶ', fit: (g, B, f) => (g.cargo * g.mass * B.speed * go(B.terrain, open) * live(g, B, f) ** 0.6) / B.cost },
  reap: { name: '街を材料に戻す', fit: (g, B, f) => ((g.weapon + g.cargo * 0.6) * g.mass) ** 0.75 * (g.arm === 'claw' ? 1.4 : 0.4) * go(B.terrain, open) * live(g, B, f) ** 1.3 / B.cost ** 0.45 },
};
// 人の側。操縦者を連れ帰ることが前提になる
const back = (g, B, f) => live(g, B, f) * (0.35 + sig((B.speed - 11) / 3.5));
const HUMAN = {
  hunt: { name: '狩って持ち帰る', fit: (g, B, f) => (go(B.terrain, wild) * vsAll(g, B, f) ** 0.9 * back(g, B, f) ** 1.3 * (1 + g.points * 0.42) * (0.15 + g.cargo) ** 0.35) / B.cost ** 0.25 },
  scout: { name: '先に見つける', fit: (g, B, f) => (go(B.terrain, wild) * back(g, B, f) ** 1.6 * (1 - 0.5 ** (g.eyes / 2)) * B.speed ** 0.5) / B.cost ** 0.45 },
  guard: { name: '街を守る', fit: (g, B, f) => vsAll(g, B, f) ** 1.5 * live(g, B, f) * sig((g.mass - 12) / 4) / B.cost ** 0.12 },
  sweep: { name: '群れを止める', fit: (g, B, f) => (vsAll(g, B, f.filter((k) => k.mass < 6)) ** 1.6 * back(g, B, f) * go(B.terrain, wild) * (1 + g.points * 0.15)) / B.cost ** 0.2 },
  snipe: { name: '大物を狙う', fit: (g, B, f) => (g.arm === 'long' || g.arm === 'missile' ? 1 : 0.15) * vsAll(g, B, f.filter((k) => k.mass > 6)) ** 1.3 * back(g, B, f) * armOf(g).range ** 0.4 * go(B.terrain, open) / B.cost ** 0.2 },
  raid: { name: '輸送隊を襲う', fit: (g, B, f) => (B.speed / 20) ** 1.2 * go(B.terrain, open) * back(g, B, f) * vsAll(g, B, f.filter((k) => k.role === 'haul' || k.role === 'line')) * (0.2 + g.cargo + g.points * 0.08) ** 0.5 / B.cost ** 0.2 },
};

/** 動けることだけは確かな、無難な設計。探索の出発点に混ぜる */
const plain = (human, only) => ({ loco: only ?? ['leg4', 'track', 'leg2'][Math.floor(rnd() * 3)], arm: ['gun', 'claw', 'long'][Math.floor(rnd() * 3)], human, mass: human ? 16 : 5, flat: 1, long: 1, leg: 1, armor: 0.1, front: 0.4, weapon: 0.08, cargo: 0.05, eyes: 3, modules: 2, boost: 0.02, points: human ? 2 : 0, roof: 0.5, guard: 0.02 });

function evolve(role, human, foes, old, only = null) {
  const f = (g) => {
    if (only && g.loco !== only) return 0;
    const B = body(g);
    return B.ok ? role.fit(g, B, foes) * sky(g, B) ** 0.8 : 0;
  };
  let pop = Array.from({ length: 260 }, (_, i) => (old && i < 60 ? mutate(old, old) : i < 110 ? mutate(plain(human, only), plain(human, only)) : random(human)));
  for (let t = 0; t < 130; t++) {
    const s = pop.map((g) => [f(g), g]).sort((a, b) => b[0] - a[0]);
    const top = s.slice(0, 52).map((k) => k[1]);
    pop = [...top.slice(0, 6), ...Array.from({ length: 234 }, () => mutate(top[Math.floor(rnd() ** 1.5 * 52)], top[Math.floor(rnd() ** 1.5 * 52)])), ...Array.from({ length: 20 }, () => random(human))];
  }
  const best = pop.map((g) => [f(g), g]).sort((a, b) => b[0] - a[0])[0];
  return { ...best[1], score: best[0] };
}
const seal = (g, role) => ({ ...g, role, B: body(g) });

// はじまりの相手。生身の人と車両、そのあと人が最初に作った「人の形をした」ロボ
const people = [
  seal({ human: true, loco: 'wheel', arm: 'gun', mass: 4, flat: 1, long: 1.8, leg: 0.3, armor: 0.12, front: 0.3, weapon: 0.05, cargo: 0.1, eyes: 1, modules: 1, boost: 0, points: 0, roof: 0, guard: 0 }, 'car'),
];
const first = [
  seal({ human: true, loco: 'leg2', arm: 'gun', mass: 22, flat: 0.8, long: 0.7, leg: 1.1, armor: 0.25, front: 0.3, weapon: 0.12, cargo: 0, eyes: 1, modules: 1, boost: 0.02, points: 1, roof: 0, guard: 0 }, 'first'),
];

const rounds = [];
let machines = {};
let humans = {};
const step = (label, year, side) => {
  const human = side === 'human';
  const at = race.log.reduce((a, b) => (Math.abs(b.year - year) < Math.abs(a.year - year) ? b : a));
  air = { machine: at.machine.reach, human: at.human.reach };
  const foes = human ? Object.values(machines) : Object.values(humans).length ? Object.values(humans) : year < 2140 ? people : first;
  const out = {};
  for (const [k, role] of Object.entries(human ? HUMAN : MACHINE)) out[k] = seal(evolve(role, human, foes, (human ? humans : machines)[k]), k);
  if (human) humans = out;
  else machines = out;
  rounds.push({ label, year, side, designs: out });
};
step('地球と生身の人に合わせる', 2126, 'machine');
step('最初の人型ロボに合わせる', 2142, 'machine');
for (const y of [2150, 2164, 2178, 2192, 2206, 2220]) {
  step('人が対抗する', y, 'human');
  step('機械が合わせ直す', y + 6, 'machine');
}

// 人の側で、2本脚に限るとどこまで追いつけるか
const last = Object.values(machines);
const compare = () => Object.fromEntries(Object.entries(HUMAN).map(([k, role]) => {
  const two = seal(evolve(role, true, last, null, 'leg2'), k);
  const free = Math.max(evolve(role, true, last, humans[k]).score, two.score);
  return [k, { ...two, ratio: two.score / free }];
}));
const biped = compare();
useSkill = false;
const noSkill = Object.fromEntries(Object.entries(compare()).map(([k, g]) => [k, Number(g.ratio.toFixed(2))]));

const r2 = (v) => (typeof v === 'number' ? Number(v.toPrecision(3)) : v);
const pack = ({ B, score, ratio, ...g }) => ({
  ...Object.fromEntries(Object.entries(g).map(([k, v]) => [k, r2(v)])),
  size: [B.w, B.h, B.d, B.clear].map(r2), speed: r2(B.speed), plate: r2(B.plate), cost: r2(B.cost),
});
const report = rounds.map((r) => ({ label: r.label, year: r.year, side: r.side, designs: Object.fromEntries(Object.entries(r.designs).map(([k, g]) => [k, { name: (r.side === 'human' ? HUMAN : MACHINE)[k].name, ...pack(g) }])) }));
writeFileSync(new URL('../tools/evolved.json', import.meta.url), JSON.stringify({ report, biped: Object.fromEntries(Object.entries(biped).map(([k, g]) => [k, { name: HUMAN[k].name, ratio: r2(g.ratio), ratioNoSkill: noSkill[k], ...pack(g) }])), race, names: { attack: ATTACK, defend: DEFEND } }) + '\n');
for (const r of report) {
  console.log(`\n${r.year} ${r.label}`);
  for (const [k, g] of Object.entries(r.designs)) console.log(k.padEnd(7), g.loco.padEnd(5), g.arm.padEnd(7), `m${g.mass}t w${g.size[0]} h${g.size[1]} d${g.size[2]} clr${g.size[3]} arm${g.armor} fr${g.front} wp${g.weapon} cg${g.cargo} eye${g.eyes} mod${g.modules} bst${g.boost} pt${g.points} rf${g.roof} gd${g.guard} v${g.speed} t${g.plate}mm $${g.cost}`);
}
console.log('\n2本脚に限った場合');
console.log(noSkill);
for (const [k, g] of Object.entries(biped)) console.log(k.padEnd(7), g.arm.padEnd(7), `x${g.ratio.toFixed(2)} m${r2(g.mass)}t w${r2(g.B.w)} h${r2(g.B.h)} d${r2(g.B.d)} clr${r2(g.B.clear)} arm${r2(g.armor)} wp${r2(g.weapon)} cg${r2(g.cargo)} eye${g.eyes} mod${g.modules} bst${r2(g.boost)} pt${g.points} rf${r2(g.roof)} gd${r2(g.guard)} v${r2(g.B.speed)}`);

// 空の応酬。両陣営が「攻める無人機」と「防ぐ手段」の配分を、相手の配分に合わせて変え続ける。
// 使える技術は、いまの手段が通じなくなると開発が進んで増える。相手の新技術は残骸から遅れて真似る。
// 係数は「何が何に強いか」の向きを決めるための仮定で、実際の性能値ではない。
export const ATTACK = {
  // jam: 電波妨害で落ちる割合、gun: 機銃や網、prop/jet: 迎撃機、trick: おとりにだまされる割合、hit: 届いたときの効き目
  radio: { name: '無線の小型機', jam: 0.92, gun: 0.35, prop: 0.35, jet: 0.3, laser: 0.6, trick: 0.15, hit: 1, cost: 1 },
  wire: { name: '有線機', jam: 0, gun: 0.42, prop: 0.45, jet: 0.35, laser: 0.65, trick: 0.15, hit: 0.9, cost: 1.35, after: 'radio' },
  wing: { name: '長距離の固定翼機', jam: 0.35, gun: 0.5, prop: 0.8, jet: 0.75, laser: 0.6, trick: 0.4, hit: 2.6, cost: 3.2 },
  auto: { name: '自分で判断する小型機', jam: 0.05, gun: 0.4, prop: 0.45, jet: 0.35, laser: 0.6, trick: 0.75, hit: 1.05, cost: 1.7, after: 'wire' },
  jet: { name: 'ジェット機', jam: 0.2, gun: 0.15, prop: 0.12, jet: 0.75, laser: 0.35, trick: 0.45, hit: 3, cost: 5, after: 'wing' },
  mother: { name: '子機を運ぶ母機', jam: 0.05, gun: 0.25, prop: 0.35, jet: 0.6, laser: 0.35, trick: 0.4, hit: 4.6, cost: 6.5, after: 'auto' },
  mesh: { name: '互いに補い合う群れ', jam: 0.05, gun: 0.45, prop: 0.35, jet: 0.25, laser: 0.4, trick: 0.2, hit: 1.25, cost: 1.9, after: 'mother' },
  sleeper: { name: '地面で待つ機', jam: 0, gun: 0.1, prop: 0.05, jet: 0.05, laser: 0.1, trick: 0.6, hit: 1.1, cost: 2.1, after: 'auto', sweep: 0.8 },
};
export const DEFEND = {
  gun: { name: '機銃と網', cost: 1 },
  jam: { name: '電波妨害', cost: 0.9 },
  prop: { name: 'プロペラ迎撃機', cost: 1.3, after: 'gun' },
  trick: { name: 'おとり', cost: 0.8, after: 'jam' },
  jet: { name: 'ジェット迎撃機', cost: 2.2, after: 'prop' },
  laser: { name: '光線砲', cost: 1.9, after: 'prop' },
  sweep: { name: '地面を掃く小型機', cost: 1.2, after: 'trick' },
};
const START = { attack: ['radio', 'wing'], defend: ['gun', 'jam'] };

const norm = (o) => {
  const s = Object.values(o).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / s]));
};
/** 防ぐ側の配分に対して、その機が目標まで届く割合 */
const through = (a, def) => Object.entries(def).reduce((v, [d, share]) => v * (1 - (ATTACK[a][d] ?? 0) * (1 - Math.exp((-3.2 * share) / DEFEND[d].cost))), 1);

export function droneRace(years = 100, stepYears = 2) {
  const side = (know, lag) => ({ attack: { radio: 0.8, wing: 0.2 }, defend: { gun: 0.8, jam: 0.2 }, know: { attack: [...START.attack], defend: [...START.defend] }, work: { attack: 0, defend: 0 }, copy: {}, speed: know, lag });
  // 機械側は設計が速い。人は遅いが、残骸から真似るのが速い
  const S = { machine: side(1.0, 4), human: side(0.62, 2) };
  const log = [];
  const news = [];
  for (let y = 0; y <= years; y += stepYears) {
    const year = 2126 + y;
    const now = {};
    for (const [me, foe] of [['machine', 'human'], ['human', 'machine']]) {
      const A = S[me];
      const D = S[foe];
      const val = Object.fromEntries(A.know.attack.map((a) => [a, (through(a, D.defend) * ATTACK[a].hit) / ATTACK[a].cost]));
      const reach = Object.entries(A.attack).reduce((v, [a, s]) => v + s * through(a, D.defend), 0);
      now[me] = { val, reach };
    }
    log.push({ year, machine: { attack: { ...S.machine.attack }, defend: { ...S.machine.defend }, reach: now.machine.reach }, human: { attack: { ...S.human.attack }, defend: { ...S.human.defend }, reach: now.human.reach } });
    for (const [me, foe] of [['machine', 'human'], ['human', 'machine']]) {
      const A = S[me];
      const D = S[foe];
      // 攻め手の配分を、よく届くものへ寄せる
      A.attack = norm(Object.fromEntries(A.know.attack.map((a) => [a, ((A.attack[a] ?? 0) + 0.02) * Math.exp(3.2 * now[me].val[a])])));
      // 守りは、いま来ているものを最も減らせる手段へ寄せる
      const loss = (d) => Object.entries(D.attack).reduce((v, [a, s]) => v + (s * ATTACK[a].hit * through(a, d)) / ATTACK[a].cost, 0);
      const base = loss(A.defend);
      const gain = Object.fromEntries(A.know.defend.map((d) => {
        const more = norm({ ...A.defend, [d]: (A.defend[d] ?? 0) + 0.12 });
        return [d, base - loss(more)];
      }));
      A.defend = norm(Object.fromEntries(A.know.defend.map((d) => [d, ((A.defend[d] ?? 0) + 0.02) * Math.exp(26 * gain[d])])));
      // 届かなくなった、または防げなくなったとき、開発が進む
      const need = { attack: Math.max(0, 0.62 - now[me].reach), defend: Math.max(0, now[foe].reach - 0.34) };
      for (const kind of ['attack', 'defend']) {
        A.work[kind] += need[kind] * A.speed * (stepYears / 2);
        const table = kind === 'attack' ? ATTACK : DEFEND;
        const next = Object.keys(table).filter((k) => !A.know[kind].includes(k) && A.know[kind].includes(table[k].after));
        if (A.work[kind] >= 1 && next.length) {
          // いまの相手にいちばん効きそうなものを選ぶ
          const score = (k) => (kind === 'attack' ? (through(k, D.defend) * ATTACK[k].hit) / ATTACK[k].cost : base - loss(norm({ ...A.defend, [k]: 0.35 })));
          const pick = next.sort((a, b) => score(b) - score(a))[0];
          A.know[kind].push(pick);
          A.work[kind] = 0;
          news.push({ year, side: me, kind, id: pick, how: 'made' });
        }
        // 相手が使っている技術は、残骸を調べて真似る
        for (const [k, share] of Object.entries(D[kind])) {
          if (A.know[kind].includes(k) || share < 0.08) continue;
          A.copy[k] = (A.copy[k] ?? 0) + stepYears;
          if (A.copy[k] >= A.lag * 2) {
            A.know[kind].push(k);
            news.push({ year, side: me, kind, id: k, how: 'copied' });
          }
        }
      }
    }
  }
  return { log, news };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { log, news } = droneRace();
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k}${Math.round(v * 100)}`).join(' ');
  for (const r of log) if ((r.year - 2126) % 4 === 0) console.log(r.year, 'M', top(r.machine.attack).padEnd(26), '|', top(r.machine.defend).padEnd(24), r.machine.reach.toFixed(2), ' H', top(r.human.attack).padEnd(26), '|', top(r.human.defend).padEnd(24), r.human.reach.toFixed(2));
  for (const n of news) console.log(n.year, n.side, n.how, n.kind, n.id);
}

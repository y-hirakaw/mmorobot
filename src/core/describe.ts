import artCfg from '../data/arts.json';
import dmg from '../data/damage.json';
import mikaboshi from '../data/mikaboshi.json';
import kanade from '../data/kanade.json';
import { artDef, passiveOf, worth, type ArtId, type Passive } from './arts';
import { figures, PLAIN, tuneOf, type Skilled } from './tune';
import { attrName, stateDef, STATES, type Bonus, type BonusKey, type State } from './damage';
import { chipDef, itemDef, type ChipId, type ItemId, type Tune } from './inventory';

/** 効き目の説明。数値はデータから書き出すので、調整しても説明とずれない */
const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
const n = (v: number) => String(Math.round(v * 10) / 10);
const isState = (k: string): k is State => (STATES as string[]).includes(k);

const bonusName = (k: BonusKey) =>
  k === 'broken' ? `${stateDef(k).name}した部位へのダメージ`
  : isState(k) ? `${stateDef(k).name}中の敵へのダメージ`
  : k === 'crit' ? 'クリティカルの確率'
  : k === 'part' ? '胴体以外の部位へのダメージ'
  : `${attrName(k)}属性のダメージ`;
export const bonusLine = (k: BonusKey, v: number) => `${bonusName(k)} ${pct(v)}${k === 'crit' ? `（ダメージ${dmg.crit.rate}倍）` : ''}`;
export const bonusLines = (b: Bonus) => (Object.entries(b) as [BonusKey, number][]).map(([k, v]) => bonusLine(k, v));

export function chipLines(id: ChipId): string[] {
  const c = chipDef(id);
  const out = bonusLines(c.bonus ?? {});
  if (c.interval) out.push(`両腕の撃つ間隔 ${pct(c.interval - 1)}`);
  if (c.blast) out.push(`爆発する弾の範囲 +${c.blast}m`);
  if (c.chain) out.push(`倒した敵が爆発し、${c.chain.radius}m以内へ爆ダメージ ${c.chain.damage}`);
  if (c.antiJam) out.push('ジャミング中もドローンの映像が消えない');
  return out;
}

/** スキルの効き目。rows はレベルで変わる物を、レベルごとに並べて比べられる形で返す */
export interface ArtFacts {
  rows: { name: string; at: (level: number) => string }[];
  notes: string[];
}
const TUNE_WORD: Record<keyof Tune, string> = { damage: 'ダメージ', time: '時間', radius: '範囲', cooldown: '待ち時間', count: '数', blast: '暴発の広がり' };
const tuneName = (id: string) => (id === 'all' ? 'すべてのスキル' : id === 'shock' ? '装甲が割れたとき' : artDef(id as ArtId).name);
/** 覚えているだけで効くスキル */
const passiveFacts = (p: Passive): ArtFacts => ({
  rows: [
    ...(Object.entries(p.bonus ?? {}) as [BonusKey, number][]).map(([k, v]) => ({ name: bonusName(k), at: (lv: number) => pct(v * worth(lv)) })),
    ...Object.entries(p.tune ?? {}).flatMap(([id, t]) => (Object.entries(t) as [keyof Tune, number][]).map(([k, v]) => ({ name: `${tuneName(id)}の${TUNE_WORD[k]}`, at: (lv: number) => pct(v * worth(lv)) }))),
    ...(p.hp ? [{ name: '耐久', at: (lv: number) => `+${Math.round(p.hp! * worth(lv))}` }] : []),
    ...(p.haste ? [{ name: 'すべてのスキルの待ち時間', at: (lv: number) => pct(p.haste! * worth(lv)) }] : []),
    ...(p.ease ? [{ name: '受けるダメージ', at: (lv: number) => `-${n(p.ease! * worth(lv) * 100)}%` }] : []),
    ...(p.keep ? [{ name: '溜まる力', at: (lv: number) => pct(p.keep! * worth(lv)) }] : []),
    ...(p.energy ? [{ name: '最大エネルギー', at: (lv: number) => `+${Math.round(p.energy! * worth(lv))}` }] : []),
  ],
  notes: ['覚えているだけで効く。持ち込む枠は使わない'],
});
const sec = (v: number) => `${n(v)}秒`;
export function artFacts(id: ArtId, s: Skilled = PLAIN): ArtFacts {
  const passive = passiveOf(id);
  if (passive) return passiveFacts(passive);
  const l = artCfg.list;
  const f = (lv: number) => figures(s, id, lv);
  const area = { name: '範囲', at: (lv: number) => `${n(f(lv).radius)}m` };
  /** 魔導力の何%か */
  const dmg = (v: number, name = `${attrName('gravity')}ダメージ`) => ({ name, at: (lv: number) => `${Math.round(f(lv).rate(v))}%` });
  /** 魔導力の分と、火力の分。表が折れないよう2行に分ける */
  const both = (v: number, m: number, name: string) => [{ name, at: (lv: number) => `${Math.round(f(lv).rate(v))}%` }, { name: '＋火力', at: (lv: number) => `${Math.round(f(lv).rate(m))}%` }];
  const fire = `${attrName('fire')}ダメージ`;
  const ice = `${attrName('ice')}ダメージ`;
  const crack = `熱い所を冷やすか、冷えた所を熱すると、装甲が割れて魔導力の${Math.round(artCfg.temper.damage * (1 + tuneOf(s, 'shock', 'damage')))}%のダメージ`;
  const long = (name: string, v: number, soft = false) => ({ name, at: (lv: number) => sec(f(lv).time(v, soft)) });
  const thunder = `${attrName('thunder')}ダメージ`;
  const during = (k: State) => `${stateDef(k).name}中の敵は、受けるダメージが ${pct(stateDef(k).base)}`;
  switch (id) {
    case 'pull': return { rows: [dmg(l.pull.damage), area], notes: [] };
    case 'lift': return { rows: [dmg(l.lift.damage, '落下のダメージ'), long('浮く時間', l.lift.time, true), area], notes: [during('float'), `撃ち込むと最大 +${l.lift.extend}秒浮く`, `浮いている間に与えた分の${l.lift.burst * 100}%が落ちたときに弾け、周り${l.lift.splashRadius}mにもその${l.lift.splash * 100}%`] };
    case 'press': return { rows: [dmg(l.press.damage), dmg(l.press.damage + l.press.crash, '浮いた敵には'), long('押さえる時間', l.press.time), area], notes: [during('pinned'), `浮いた敵に使うと、溜めた分が ${l.press.burst * 100}% 弾ける`] };
    case 'drop': return { rows: [dmg(l.drop.damage), area], notes: ['機体が重いほど、高くから落ちるほど増える'] };
    case 'rush': return { rows: [...both(l.rush.damage, l.rush.might, `${attrName('slash')}ダメージ`)], notes: ['火力は、付けている武器なら何でも数える', `${l.rush.reach}m先まで届く`] };
    case 'shards': return { rows: [dmg(l.shards.damage, `${attrName('bullet')}ダメージ（1発）`), { name: '数', at: (lv) => `${f(lv).count(l.shards.count)}発` }], notes: [] };
    case 'ward': return { rows: [long('続く時間', l.ward.time), area], notes: ['つかんだ弾は、元の威力のまま敵へ返る'] };
    case 'bolt': return { rows: [dmg(l.bolt.damage, thunder), dmg(artCfg.glitch.misfire, '暴発のダメージ'), long('不具合', l.bolt.time, true)], notes: ['頭は狙いが乱れ、腕は撃てず、脚は止まる', '撃つ直前の腕に当てると暴発する', ...(tuneOf(s, 'bolt', 'blast') ? [`暴発が周り${tuneOf(s, 'bolt', 'blast')}mにも広がる`] : []), during('glitch')] };
    case 'chain': return { rows: [dmg(l.chain.damage, thunder), { name: '飛び移る数', at: (lv) => `${f(lv).count(l.chain.count)}体` }, long('不具合', l.chain.time)], notes: [`1体飛び移るごとに${Math.round((1 - l.chain.fade) * 100)}%減る`] };
    case 'storm': return { rows: [dmg(l.storm.damage, `${thunder}（1、2回目）`), dmg(l.storm.damage * l.storm.last, '最後の1回'), long('不具合', l.storm.time, true), area], notes: ['自分を中心に落ちる。動くと、落ちる場所も付いてくる', '最後の1回は撃つ腕を狂わせる。過電流につなぐと大きい', during('glitch')] };
    case 'blink': return { rows: [{ name: '消費', at: (lv) => String(Math.round(f(lv).energy)) }], notes: [`遅く見えるのは${l.blink.hold}秒。その間に、抜ける方向を選ぶ`, `${l.blink.reach}m先へ抜ける。倒していなければ正面へ`, '待ち時間はレベルでは縮まない。排熱器や杖で縮めると、続けて使える'] };
    case 'bind': return { rows: [dmg(l.bind.damage, thunder), long('脚の不具合', l.bind.time, true), area], notes: [] };
    case 'surge': return { rows: [dmg(l.surge.damage, '不具合1か所ごと'), area], notes: ['流したあと、不具合は消える', `不具合がない敵には${l.surge.dry}%しか効かない`] };
    case 'flare': return { rows: [dmg(l.flare.damage, fire), long('熱い時間', l.flare.time, true), area], notes: [during('hot'), crack] };
    case 'pillar': return { rows: [dmg(l.pillar.damage / l.pillar.tick, '毎秒のダメージ'), long('続く時間', l.pillar.time, true), area], notes: ['中の敵は熱くなり続ける'] };
    case 'freeze': return { rows: [dmg(l.freeze.damage, ice), long('凍る時間', l.freeze.stun, true), long('冷える時間', l.freeze.time, true), area], notes: ['冷えた敵は、動きも攻撃も半分の速さになる。大きな敵ほど早く抜ける', crack] };
    case 'wall': return { rows: [long('続く時間', l.wall.time, true), { name: '横幅', at: (lv) => `${n(f(lv).radius * 2)}m` }], notes: ['触れた敵は冷える'] };
    case 'blaze': return { rows: [...both(l.blaze.damage, l.blaze.might, fire), long('熱い時間', l.blaze.time, true), area], notes: ['剣か斧を付けているときだけ使える', `${l.blaze.reach}m先まで踏み込む`] };
    case 'cross': return { rows: [...both(l.cross.damage, l.cross.might, `${fire}と${ice}`), area], notes: ['剣か斧を付けているときだけ使える', crack] };
    case 'fireEnchant': case 'iceEnchant': return { rows: [dmg(l[id].damage, '毎秒の上乗せ（片腕）'), long('続く時間', l[id].time, true)], notes: ['連射の速さに関係なく、どの武器でも同じだけ上乗せされる', id === 'fireEnchant' ? during('hot') : '冷えた敵は、動きも攻撃も半分の速さになる', crack] };
    case 'feather': return { rows: [long('続く時間', l.feather.time)], notes: [`速さ ${pct(l.feather.speed - 1)}`, `浮揚力 ${pct(l.feather.lift - 1)}`, `エネルギー消費 ${pct(l.feather.thrift - 1)}`] };
    case 'volley': return { rows: [{ name: '撃つ・振る速さ', at: (lv) => `+${Math.round(f(lv).rate(l.volley.speed))}%` }, long('続く時間', l.volley.time, true)], notes: ['スキルの待ち時間は変わらない'] };
    case 'scan': return { rows: [{ name: 'その敵へのダメージ', at: (lv) => `+${Math.round(f(lv).rate(l.scan.soft))}%` }, long('続く時間', l.scan.time, true)], notes: [`クリティカルの確率も +${Math.round(l.scan.crit * 100)}%`, '武器にもスキルにも効く', 'その敵の弱点が、すべて分かる'] };
    case 'strip': return { rows: [{ name: '敵へのダメージ', at: (lv) => `+${Math.round(f(lv).rate(l.strip.soft))}%` }, long('続く時間', l.strip.time, true), area], notes: ['看破と合わせると、さらに増える'] };
    case 'snare': return { rows: [long('続く時間', l.snare.time, true), area], notes: ['動きも攻撃も半分の速さになり、弾が散らばる', '大きな敵には短くなる'] };
    case 'brace': return { rows: [{ name: '減らすダメージ', at: (lv) => `${Math.round(Math.min(artCfg.brace.most * 100, f(lv).rate(l.brace.stop)))}%` }, long('続く時間', l.brace.time, true)], notes: ['受け止めている間は、歩くのが遅くなる', '止めた分も、受けた分の一部も、力として溜まる'] };
    case 'release': return { rows: [...both(l.release.damage, l.release.might, `${attrName('blast')}ダメージ`), { name: '溜めた力の上乗せ', at: (lv) => `${Math.round(f(lv).rate(l.release.back))}%` }, area], notes: [`力は耐久の${artCfg.store.most * 100}%まで溜まる。盾で止めた分も数える`, '溜まっているほど、敵を長く止める'] };
    case 'onrush': return { rows: [...both(l.onrush.damage, l.onrush.might, `${attrName('blast')}ダメージ`), area], notes: [`${l.onrush.reach}m先まで届く。武器は何でもよい`, `突っ込んでいる間、正面からのダメージを${l.onrush.shield * 100}%減らす`] };
    case 'fissure': return { rows: [...both(l.fissure.damage, l.fissure.might, `${attrName('blast')}ダメージ`), { name: '幅', at: (lv) => `${n(f(lv).radius * 2)}m` }], notes: [`${l.fissure.length}m先まで走り、脚を傷つける`, '飛んでいる敵には届かない'] };
    case 'dome': return { rows: [long('続く時間', l.dome.time, true), area], notes: ['自分の弾は通る', '中に入った敵は、動きも攻撃も遅くなる'] };
    case 'chainRush': return { rows: [...both(l.chainRush.damage, l.chainRush.might, `${attrName('slash')}ダメージ`)], notes: [`部位を落とすか倒すと、続けて${kanade.chain.times}回まで踏み込める`, `${l.chainRush.reach}m先まで届く`] };
    case 'rondo': return { rows: [...both(l.rondo.damage, l.rondo.might, `${attrName('slash')}ダメージ`), area], notes: [`残像の輪は、外側へ${kanade.rondo.wider}mずつ広がり、威力は${kanade.echo.rate * 100}%`] };
    case 'salvo': return { rows: [...both(l.salvo.damage, l.salvo.might, 'ダメージ（全部が当たったとき）')], notes: [] };
    case 'finale': return { rows: [...both(l.finale.damage, l.finale.might, '調子が満ちているとき'), area], notes: ['調子が1段も無いと使えない', `周りの敵にも${kanade.finale.side * 100}%が入る`] };
    case 'compress': return { rows: [dmg(l.compress.damage * mikaboshi.compress.focus * (mikaboshi.compress.cracks.reduce((v, c) => v + c[1], 0) + mikaboshi.compress.clench.part + mikaboshi.compress.clench.core), '合計ダメージ'), area], notes: ['ダメージは、狙った敵に1回の圧縮で入る合計', `圧縮のあと${mikaboshi.compress.after}秒のうちに倒した敵と、もいだ部位も星になる`, '倒せず、部位も落ちなかった時は、装甲の欠片が軽い星1つになる', '大きい敵ほどよく効く。引き寄せられない敵は、その場で圧し縮める'] };
    case 'starShot': return { rows: [dmg(l.starShot.damage, 'ダメージ（重さ1の星）')], notes: ['星が重いほど強く、広く当たる', `周りの敵にも${mikaboshi.shot.side * 100}%が入る`, '星が無いと使えない'] };
    case 'starFall': return { rows: [dmg(l.starFall.damage, 'ダメージ（重さ1の星）')], notes: ['軽い星から順に落ち、いちばん重い星が、狙った敵の真上に落ちる', '星が無いと使えない'] };
    case 'starRing': return { rows: [dmg(l.starRing.damage / mikaboshi.ring.tick, '毎秒のダメージ（重さ1の星1つ）'), long('続く時間', l.starRing.time, true)], notes: ['浮いている星の数と重さの分だけ強い。星は減らない', '星が多いほど、弾がすり抜けにくい'] };
    default: throw new Error(`${id} の説明がない`);
  }
}
export function artLines(id: ArtId, level: number, s: Skilled = PLAIN): string[] {
  const { rows, notes } = artFacts(id, s);
  return [...rows.map((k) => `${k.name} ${k.at(level)}`), ...notes];
}

/** 触媒の効き目 */
export function focusLines(item: ItemId): string[] {
  const { tune } = itemDef(item).focus ?? {};
  const word: Record<keyof Tune, (v: number) => string> = {
    damage: (v) => `ダメージ ${pct(v)}`, time: (v) => `時間 ${pct(v)}`, radius: (v) => `範囲 ${pct(v)}`, cooldown: (v) => `待ち時間 ${pct(v)}`, count: (v) => `数 +${v}`, blast: (v) => `暴発が周り${v}mに広がる`,
  };
  return Object.entries(tune ?? {}).map(([id, t]) => `${tuneName(id)}　${(Object.entries(t) as [keyof Tune, number][]).map(([k, v]) => word[k](v)).join('、')}`);
}


import { maxOf, passiveOf, ART_IDS, capOf, needsBlade, upperDef, artDef, artShort, artsOf, type PilotType, artLevel, branchesOf, freePoints, learn, expRatio, resetArts, rootOf, swapArt, toggleArt, unlocked, type ArtBook, type ArtId } from '../core/arts';
import { artFacts } from '../core/describe';
import { figures, PLAIN, type Skilled } from '../core/tune';
import { MARKS } from './marks';
import { live } from './skin';
import { board } from './board';
import { SCHOOL } from '../view/artView';

/** 説明を開いているスキル */
let picked: ArtId = 'pull';
/** いま覚えたスキル。次に描くとき、1回だけ電気を走らせる */
let fresh: ArtId | null = null;
/** 狭い画面で、表より下の説明も開いているか。別のスキルを選んでも変えない */
let more = false;
/** 上位タイプになったばかり。次に描くとき、新しい基板の配線を1回だけ光らせる */
let risen = false;
export const revealUpper = () => { risen = true; };
/** 振り直しを1回押した。もう1回で実行する */
let sure = false;
const colorOf = (id: ArtId) => `--c:${SCHOOL[artDef(id).school][0]};`;
const frameOf = (id: ArtId) => `--fc:${live(SCHOOL[artDef(id).school][0]).replaceAll('"', "'")};`;

/** スキルツリーと、持ち込む4つを選ぶ欄。メニューと、機体を作る画面で使う */
export function artsPanel(b: ArtBook, type: PilotType, lock = '', s: Skilled = PLAIN): string {
  const mine = artsOf(type, b.upper);
  // 上位タイプの技は、元のタイプのツリーの上に、別の基板として置く
  const high = b.upper ? mine.filter((id) => artDef(id).type === b.upper) : [];
  if (!mine.includes(picked)) picked = mine[0];
  const free = freePoints(b);
  const spark = fresh;
  fresh = null;
  const flash = risen;
  risen = false;
  const slots = b.set.map((a, i) => `<button data-do="artPick" data-arg="${a ?? ''}" class="${a ? '' : 'empty'}" ${a ? `style="${colorOf(a)}${frameOf(a)}"` : 'disabled'}><small>${i + 1}</small>${a ? artShort(a) : '空き'}</button>`).join('');
  return `
    <p class="how">元のスキルのレベルを上げると、配線がつながった先のスキルを覚えられます。</p>
    <ul class="kinds"><li><i></i>使うスキル<small>4つまで持ち込む</small></li><li><i class="round"></i>常時のスキル<small>覚えるだけで効く</small></li></ul>
    <div class="art-slots" aria-label="持ち込むスキル">${slots}</div>
    <p class="art-pts"><span>Lv <b>${b.level}</b>　${b.level < capOf(b) ? `<u class="exp"><i style="scale:${expRatio(b)} 1"></i></u><b>${Math.floor(expRatio(b) * 100)}%</b>` : 'レベルは上限です'}</span><span>魔導力 <b>${s.magic}</b></span></p>
    <div class="skills">
      ${high.length ? `<div class="decks"><section class="upper ${flash ? 'flash' : ''}"><h3>上位タイプのスキル</h3>${board(b, high, picked, free, spark, !lock, upperDef(b.upper!).name)}</section>${board(b, mine.filter((id) => !high.includes(id)), picked, free, spark, !lock)}</div>` : board(b, mine, picked, free, spark, !lock)}
      ${detail(b, picked, free, lock, s)}
    </div>
    <button data-do="artReset" ${lock}>${sure ? 'もう一度押すと、覚えたスキルがすべて消えて点に戻ります' : 'ポイントを振り直す'}</button>`;
}

function detail(b: ArtBook, id: ArtId, free: number, lock: string, s: Skilled): string {
  const d = artDef(id);
  const lv = artLevel(b, id);
  const open = unlocked(b, id);
  const root = rootOf(id);
  const on = b.set.includes(id);
  const passive = passiveOf(id);
  const full = !on && !b.set.includes(null);
  const { rows, notes } = artFacts(id, s);
  const power = rows.some((k) => k.name === '＋火力');
  const figs = passive ? [] : [
    ...(power || rows.some((k) => k.name.endsWith('ダメージ') && /^\d+%/.test(k.at(1))) ? [`ダメージの%は、魔導力（いま ${s.magic}）に対する割合です。`] : []),
    ...(power ? [`＋火力の%は、${needsBlade(id) ? '剣や斧' : '付けている武器'}の1秒あたりの威力（いま ${Math.round(needsBlade(id) ? s.fire.melee : s.fire.any)}）に対する割合です。`] : []),
  ];
  const max = maxOf(id);
  // 10まで伸びるスキルは、いまのレベルの前後5つだけを表に出す
  const first = Math.max(1, Math.min(lv - 1, max - 4));
  const levels = Array.from({ length: 5 }, (_, i) => first + i);
  const at = Math.max(1, lv);
  // いまのレベルは塗り、次のレベルは枠で示す
  const mark = (n: number) => (n === lv ? 'now' : n === lv + 1 ? 'soon' : '');
  const able = open && free > 0;
  const why = lv >= max ? '最大レベルです' : lock ? 'ポイントを振れるのは街だけです' : !open ? `「${artDef(root!.from).name}」を Lv ${root!.need} にすると覚えられます（いま Lv ${artLevel(b, root!.from)}）` : free <= 0 ? 'スキルポイントが足りません' : '';
  const wait = Math.round(figures(s, id, at).cooldown * 10) / 10;
  const kids = branchesOf(id);
  const below = `${figs.length ? `<p class="fig">${figs.join('')}</p>` : ''}
    ${notes.length ? `<ul class="lines">${notes.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''}
    ${d.type === 'any' ? '<p class="next">どのタイプでも覚えられます</p>' : ''}
    ${passive ? '' : `<p class="fig">待ち ${wait}秒・消費 ${Math.round(figures(s, id, at).energy)}</p>`}
    ${kids.length ? `<p class="next">派生　${kids.map((k) => `${artDef(k).name}（Lv ${rootOf(k)!.need}）`).join('、')}</p>` : ''}`;
  return `<article class="skill${more ? ' open' : ''}" style="${colorOf(id)}">
    <h3><i><svg viewBox="0 0 24 24"><path d="${MARKS[id]}"/></svg></i>${d.name}<small class="kind">${passive ? '常時' : '使う'}</small><em>Lv <b>${lv}</b> / ${max}</em></h3>
    <p>${d.desc}</p>
    <table class="grow"><tr><th>レベル</th>${levels.map((n) => `<th class="${mark(n)}">${n}</th>`).join('')}</tr>
      ${rows.map((k) => `<tr><th>${k.name}</th>${levels.map((n) => `<td class="${mark(n)}">${k.at(n)}</td>`).join('')}</tr>`).join('')}</table>
    <div class="below">${below}</div>
    ${why ? `<p class="why">${why}</p>` : ''}
    <div class="acts">
      ${below.trim() ? `<button class="fold" data-do="artMore" aria-expanded="${more}">${more ? 'たたむ' : '詳細'}</button>` : ''}
      ${lv < max ? `<button class="${able ? 'go' : ''}" data-do="artLearn" data-arg="${id}" ${lock || (able ? '' : 'disabled')}>${lv ? `レベル${lv + 1}にする` : '覚える'}<small>1点</small></button>` : ''}
      ${lv && !passive && !(full && !lock) ? `<button class="${on || full ? '' : 'go'}" data-do="artSet" data-arg="${id}" ${lock || (full ? 'disabled' : '')}>${on ? '持ち込みから外す' : full ? '枠がいっぱい' : '持ち込む'}</button>` : ''}
    </div>
    ${lv && !passive && full && !lock ? `<div class="swap"><p>持ち込みは4つまで。どれと入れ替えますか？</p>${b.set.map((a, i) => `<button data-do="artSwap" data-arg="${id}:${i}">${artShort(a!)}</button>`).join('')}</div>` : ''}
  </article>`;
}

/** 説明を開くスキルを選ぶ */
export const pickArt = (id: string) => {
  sure = false;
  if (ART_IDS.includes(id as ArtId)) picked = id as ArtId;
};

/** 欄のボタンを処理する。変わったら true */
export function artsAct(b: ArtBook, what: string, arg: string): boolean {
  const again = sure;
  sure = false;
  if (what === 'artMore') {
    more = !more;
    return false;
  }
  if (what === 'artLearn') {
    if (!learn(b, arg as ArtId)) return false;
    fresh = arg as ArtId;
    return true;
  }
  if (what === 'artSet') return toggleArt(b, arg as ArtId);
  if (what === 'artSwap') {
    const [id, i] = arg.split(':');
    return swapArt(b, id as ArtId, Number(i));
  }
  if (what !== 'artReset') return false;
  if (!again) {
    sure = true;
    return false;
  }
  resetArts(b);
  return true;
}

export type Tab = 'type' | 'body' | 'gear' | 'arts';
export const TAB_NAME: Record<Tab, string> = { type: 'タイプ', body: '見た目', gear: '装備', arts: 'スキル' };
/** 機体を作る画面の、タイプ、素体、装備、スキルの切り替え */
export const tabs = (now: Tab, list: Tab[] = ['body', 'gear', 'arts']) =>
  `<div class="tabs">${list.map((t) => `<button data-do="tab" data-arg="${t}" aria-pressed="${t === now}">${TAB_NAME[t]}</button>`).join('')}</div>`;

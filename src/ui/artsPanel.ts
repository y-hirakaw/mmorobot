import cfg from '../data/arts.json';
import { passiveOf, ART_IDS, LEVEL_CAP, needsBlade, artDef, artShort, roadOf, artsOf, type PilotType, artLevel, branchesOf, freePoints, learn, nextExp, resetArts, rootOf, toggleArt, unlocked, type ArtBook, type ArtId } from '../core/arts';
import { artFacts } from '../core/describe';
import { figures, PLAIN, type Skilled } from '../core/tune';
import { SCHOOL } from '../view/artView';

/** 説明を開いているスキル */
let picked: ArtId = 'pull';
const colorOf = (id: ArtId) => `--c:${SCHOOL[artDef(id).school][0]}`;

/** スキルツリーと、持ち込む4つを選ぶ欄。メニューと、機体を作る画面で使う */
export function artsPanel(b: ArtBook, type: PilotType, lock = '', s: Skilled = PLAIN): string {
  const mine = artsOf(type);
  if (!mine.includes(picked)) picked = mine[0];
  const free = freePoints(b);
  const slots = b.set.map((a, i) => `<button data-do="artPick" data-arg="${a ?? ''}" class="${a ? '' : 'empty'}" ${a ? `style="${colorOf(a)}"` : 'disabled'}><small>${i + 1}</small>${a ? artShort(a) : '空き'}</button>`).join('');
  return `
    <p>元のスキルのレベルを上げると、下につながる派生スキルを覚えられます。四角い印は、覚えるだけで効くスキルです。</p>
    <div class="art-slots" aria-label="持ち込むスキル">${slots}</div>
    <p class="art-pts"><span>乗り手 <b>Lv ${b.level}</b>（${b.level < LEVEL_CAP ? `次まで ${nextExp(b.level) - Math.round(b.exp)}` : '上限'}）</span><span>魔導力 <b>${s.magic}</b></span><span>スキルポイント <b>${free}</b></span></p>
    <div class="skills">
      <div class="tree">${mine.filter((id) => !rootOf(id)).map((id) => `<div class="line" style="${colorOf(id)}">${roadOf(id) ? `<span class="road">${roadOf(id)}</span>` : mine.some(roadOf) ? '<span class="road">共通</span>' : ''}${branch(b, id, free)}</div>`).join('')}</div>
      ${detail(b, picked, free, lock, s)}
    </div>
    <button data-do="artReset" ${lock}>ポイントを振り直す</button>`;
}

function branch(b: ArtBook, id: ArtId, free: number): string {
  const lv = artLevel(b, id);
  const open = unlocked(b, id);
  const root = rootOf(id);
  const kids = branchesOf(id);
  return `<div class="twig">
    ${root ? `<span class="req ${open ? 'met' : ''}">Lv ${root.need}</span>` : ''}
    <button class="node ${passiveOf(id) ? 'always' : ''} ${lv ? 'has' : ''} ${open ? '' : 'shut'} ${b.set.includes(id) ? 'set' : ''} ${open && free > 0 && lv < cfg.maxLevel ? 'can' : ''}" data-do="artPick" data-arg="${id}" aria-pressed="${picked === id}">
      <i>${artDef(id).school}</i><b>${artShort(id)}</b><small>${lv ? `Lv ${lv}` : open ? '覚えられる' : '未解放'}</small>
    </button>
    ${kids.length ? `<div class="kids">${kids.map((k) => branch(b, k, free)).join('')}</div>` : ''}
  </div>`;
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
  const levels = Array.from({ length: cfg.maxLevel }, (_, i) => i + 1);
  const at = Math.max(1, lv);
  const wait = Math.round(figures(s, id, at).cooldown * 10) / 10;
  const kids = branchesOf(id);
  return `<article class="skill" style="${colorOf(id)}">
    <h3><i>${d.school}</i>${d.name}<em>${Array.from({ length: cfg.maxLevel }, (_, i) => (i < lv ? '●' : '○')).join('')}</em></h3>
    <p>${d.desc}</p>
    <table class="grow"><tr><th>レベル</th>${levels.map((n) => `<th class="${n === at ? 'now' : ''}">${n}</th>`).join('')}</tr>
      ${rows.map((k) => `<tr><th>${k.name}</th>${levels.map((n) => `<td class="${n === at ? 'now' : ''}">${k.at(n)}</td>`).join('')}</tr>`).join('')}</table>
    ${!passive && rows.some((k) => k.at(1).includes('%')) ? `<p class="fig">ダメージの%は、魔導力（いま ${s.magic}）に対する割合です。${needsBlade(id) ? `火力の%は、剣や斧の1秒あたりの威力（いま ${Math.round(s.fire.melee)}）に対する割合です。` : ''}</p>` : ''}
    ${notes.length ? `<ul class="lines">${notes.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''}
    ${d.type === 'any' ? '<p class="next">どのタイプでも覚えられます</p>' : ''}
    ${passive ? '' : `<p class="fig">待ち ${wait}秒・消費 ${d.energy}</p>`}
    ${open || !root ? '' : `<p class="next">「${artDef(root.from).name}」を Lv ${root.need} にすると覚えられます（いま Lv ${artLevel(b, root.from)}）</p>`}
    ${kids.length ? `<p class="next">派生　${kids.map((k) => `${artDef(k).name}（Lv ${rootOf(k)!.need}）`).join('、')}</p>` : ''}
    <div class="acts">
      ${lv < cfg.maxLevel ? `<button class="${lv ? '' : 'go'}" data-do="artLearn" data-arg="${id}" ${lock || (open && free > 0 ? '' : 'disabled')}>${lv ? 'レベルを上げる' : '覚える'}</button>` : ''}
      ${lv && !passive ? `<button class="${on || full ? '' : 'go'}" data-do="artSet" data-arg="${id}" ${lock || (full ? 'disabled' : '')}>${on ? '持ち込みから外す' : full ? '枠がいっぱい' : '持ち込む'}</button>` : ''}
    </div>
  </article>`;
}

/** 説明を開くスキルを選ぶ */
export const pickArt = (id: string) => {
  if (ART_IDS.includes(id as ArtId)) picked = id as ArtId;
};

/** 欄のボタンを処理する。変わったら true */
export function artsAct(b: ArtBook, what: string, arg: string): boolean {
  if (what === 'artLearn') return learn(b, arg as ArtId);
  if (what === 'artSet') return toggleArt(b, arg as ArtId);
  if (what !== 'artReset') return false;
  resetArts(b);
  return true;
}

export type Tab = 'type' | 'body' | 'gear' | 'arts' | 'name';
export const TAB_NAME: Record<Tab, string> = { type: 'タイプ', body: '見た目', gear: '装備', arts: 'スキル', name: '名前' };
/** 機体を作る画面の、タイプ、素体、装備、スキルの切り替え */
export const tabs = (now: Tab, list: Tab[] = ['body', 'gear', 'arts']) =>
  `<div class="tabs">${list.map((t) => `<button data-do="tab" data-arg="${t}" aria-pressed="${t === now}">${TAB_NAME[t]}</button>`).join('')}</div>`;

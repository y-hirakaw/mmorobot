import cfg from '../data/arts.json';
import { ART_IDS, artDef, artLevel, freePoints, learn, nextExp, resetArts, toggleArt, type ArtBook, type ArtId } from '../core/arts';
import { artLines } from '../core/describe';
import { SCHOOL } from '../view/artView';

/** 術を覚え、持ち込む4つを選ぶ欄。格納庫と、機体を作る画面で使う */
export function artsPanel(b: ArtBook, lock = ''): string {
  const free = freePoints(b);
  const slots = b.set.map((a, i) => `<div class="${a ? '' : 'empty'}" ${a ? `style="--c:${SCHOOL[artDef(a).school][0]}"` : ''}><small>${i + 1}</small>${a ? artDef(a).name : '空き'}</div>`).join('');
  return `
    <p>術は装備と関係なく、乗り手が覚えます。使うとエネルギーが減り、使い切ると自分の浮揚も止まります。</p>
    <div class="art-slots">${slots}</div>
    <p class="art-pts"><span>乗り手 <b>Lv ${b.level}</b>（次まで ${nextExp(b.level) - Math.round(b.exp)}）</span><span>残りの点 <b>${free}</b></span></p>
    <div class="arts">${ART_IDS.map((id) => card(b, id, free, lock)).join('')}</div>
    <button data-do="artReset" ${lock}>点を振り直す</button>`;
}

function card(b: ArtBook, id: ArtId, free: number, lock: string) {
  const d = artDef(id);
  const lv = artLevel(b, id);
  const on = b.set.includes(id);
  const full = !on && !b.set.includes(null);
  return `<article class="${on ? 'on' : ''}" style="--c:${SCHOOL[d.school][0]}">
    <h3><i>${d.school}</i>${d.name}<em>${Array.from({ length: cfg.maxLevel }, (_, i) => (i < lv ? '●' : '○')).join('')}</em></h3>
    <p>${d.desc}</p>
    <ul class="lines">${artLines(id, Math.max(1, lv)).map((t) => `<li>${t}</li>`).join('')}</ul>
    <p class="fig">待ち ${d.cooldown}秒・消費 ${d.energy}</p>
    <div class="acts">
      ${lv < cfg.maxLevel ? `<button data-do="artLearn" data-arg="${id}" ${lock || (free > 0 ? '' : 'disabled')}>${lv ? '上げる' : '覚える'}</button>` : ''}
      ${lv ? `<button class="${on || full ? '' : 'go'}" data-do="artSet" data-arg="${id}" ${lock || (full ? 'disabled' : '')}>${on ? '外す' : full ? '枠がいっぱい' : '持ち込む'}</button>` : ''}
    </div>
  </article>`;
}

/** 欄のボタンを処理する。変わったら true */
export function artsAct(b: ArtBook, what: string, arg: string): boolean {
  if (what === 'artLearn') return learn(b, arg as ArtId);
  if (what === 'artSet') return toggleArt(b, arg as ArtId);
  if (what !== 'artReset') return false;
  resetArts(b);
  return true;
}

export type Tab = 'body' | 'gear' | 'arts' | 'mats';
/** 素体、装備、術の切り替え */
export const tabs = (now: Tab, list: Tab[] = ['body', 'gear', 'arts']) =>
  `<div class="tabs">${list.map((t) => `<button data-do="tab" data-arg="${t}" aria-pressed="${t === now}">${{ body: '素体', gear: '装備', arts: '術', mats: '素材' }[t]}</button>`).join('')}</div>`;

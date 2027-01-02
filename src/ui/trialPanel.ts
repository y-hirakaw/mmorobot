import type { ArtId } from '../core/arts';
import { artDef } from '../core/arts';
import type { Foes } from '../core/upperTrial';
import { SCHOOL } from '../view/artView';
import { MARKS } from './marks';

/** 上位タイプの試しのページの説明に書く物。上位タイプごとに1つ作る（kanadeCard.ts、mikaboshiCard.ts） */
export interface TrialCard {
  name: string;
  sub: string;
  /** 仕組みの説明。タグを含んでよい */
  lead: string;
  /** 1つ1行の説明。スキルの画面の説明より短くする */
  skills: Partial<Record<ArtId, string>>;
  /** 始めに持ち込む4つと、替えられる組 */
  sets: { name: string; set: string[] }[];
  arms: { name: string }[];
}
const FOES: [Foes, string][] = [['field', '群れと中くらいの敵'], ['boss', '強いボス（1回）']];

/** 説明。初めに1回出し、あとは右上のボタンか Tab で開く。相手、武器、持ち込みもここで替える */
export class TrialPanel {
  isOpen = false;
  onToggle = (_open: boolean) => {};
  onFoes = (_to: Foes) => {};
  onArms = (_i: number) => {};
  onSet = (_i: number) => {};
  private readonly root = document.createElement('div');
  private foes: Foes = 'field';
  private arms = 0;
  private set = 0;

  constructor(app: HTMLElement, private readonly card: TrialCard) {
    this.root.className = 'trial-card';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', '説明');
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'wheel'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      if (b.dataset.foes) {
        this.foes = b.dataset.foes as Foes;
        this.onFoes(this.foes);
        this.close();
      } else if (b.dataset.arms) {
        this.arms = Number(b.dataset.arms);
        this.onArms(this.arms);
        this.draw();
      } else if (b.dataset.set) {
        this.set = Number(b.dataset.set);
        this.onSet(this.set);
        this.draw();
      } else this.close();
    });
    addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (['Enter', 'Escape', 'Tab'].includes(e.code)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        if (!e.repeat) this.close();
      }
    }, true);
  }

  private draw() {
    const { name, sub, lead, skills, sets, arms } = this.card;
    const row = (label: string, key: string, list: { name: string; id: string | number }[], now: string | number) => (list.length < 2 ? '' : `<div class="pick"><span>${label}</span>${list.map((k) => `<button data-${key}="${k.id}" aria-pressed="${k.id === now}">${k.name}</button>`).join('')}</div>`);
    const at = (k: { name: string }, id: number) => ({ name: k.name, id });
    this.root.innerHTML = `<div>
      <h2>${name}<small>${sub}</small></h2>
      <section class="beat">${lead}</section>
      <ul>${(sets[this.set].set as ArtId[]).map((id, i) => `<li style="--c:${SCHOOL[artDef(id).school][0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARKS[id]}"/></svg><b><kbd>${i + 1}</kbd>${artDef(id).name}</b><span>${skills[id] ?? ''}</span></li>`).join('')}</ul>
      <p class="by-key"><b>W A S D</b> 移動　<b>クリック・J</b> 攻撃　<b>1〜4</b> スキル　<b>Shift</b> ダッシュ　<b>Space</b> 上昇　<b>Q</b> 敵　<b>E</b> 狙う所</p>
      <p class="by-touch"><b>左半分をなぞる</b> 移動　<b>敵に触る</b> 狙う　<b>右側をはじく</b> 狙う所</p>
      ${row('持込', 'set', sets.map(at), this.set)}
      ${row('武器', 'arms', arms.map(at), this.arms)}
      ${row('相手', 'foes', FOES.map(([id, k]) => ({ id, name: k })), this.foes)}
      <button class="go">始める</button></div>`;
  }

  open() {
    this.isOpen = true;
    this.draw();
    this.root.hidden = false;
    this.onToggle(true);
  }
  private close() {
    this.isOpen = false;
    this.root.hidden = true;
    this.onToggle(false);
  }
}

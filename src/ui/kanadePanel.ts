import { artDef, type ArtId } from '../core/arts';
import { TRIAL, type Foes } from '../core/kanadeTrial';
import { SCHOOL } from '../view/artView';
import { MARKS } from './marks';

/** 1つ1行の説明。スキルの画面の説明より短くする */
const SKILLS: [ArtId, string][] = [
  ['chainRush', '踏み込み斬り。もぐか倒すと、続けて3回まで'],
  ['rondo', '周りを斬り払う。残像は、その外側を回る'],
  ['salvo', '両腕の武器を、狙った部位へ一気に放つ'],
  ['finale', '調子を使い切り、残像が四方から斬り込む'],
];
const STEPS = ['武器が速くなる', '残像が1体付く', '残像が2体に'];
const FOES: [Foes, string][] = [['field', '群れと中くらいの敵'], ['boss', '強い主（1回）']];

/** カナデの試しのページの説明。初めに1回出し、あとは右上のボタンか Tab で開く。相手と武器もここで替える */
export class KanadePanel {
  isOpen = false;
  onToggle = (_open: boolean) => {};
  onFoes = (_to: Foes) => {};
  onArms = (_i: number) => {};
  private readonly root = document.createElement('div');
  private foes: Foes = 'field';
  private arms = 0;

  constructor(app: HTMLElement) {
    this.root.className = 'kanade-card';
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
    const pick = (on: boolean) => `aria-pressed="${on}"`;
    this.root.innerHTML = `<div>
      <h2>カナデ<small>シラベの上位タイプの試し</small></h2>
      <section class="beat"><p>攻撃を当て続けると<b>調子</b>が上がります。違う攻撃へつなぐと早く上がり、しばらく当てないと下がります。</p>
        <ol>${STEPS.map((t, i) => `<li><em>${'<i></i>'.repeat(i + 1)}</em>${t}</li>`).join('')}</ol></section>
      <ul>${SKILLS.map(([id, text], i) => `<li style="--c:${SCHOOL[artDef(id).school][0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARKS[id]}"/></svg><b><kbd>${i + 1}</kbd>${artDef(id).name}</b><span>${text}</span></li>`).join('')}</ul>
      <p class="by-key"><b>W A S D</b> 移動　<b>クリック・J</b> 攻撃　<b>1〜4</b> スキル　<b>Shift</b> ダッシュ　<b>Space</b> 上昇　<b>Q</b> 敵　<b>E</b> 狙う所</p>
      <p class="by-touch"><b>左半分をなぞる</b> 移動　<b>敵に触る</b> 狙う　<b>右側をはじく</b> 狙う所</p>
      <div class="pick"><span>武器</span>${TRIAL.arms.map((a, i) => `<button data-arms="${i}" ${pick(i === this.arms)}>${a.name}</button>`).join('')}</div>
      <div class="pick"><span>相手</span>${FOES.map(([id, name]) => `<button data-foes="${id}" ${pick(id === this.foes)}>${name}</button>`).join('')}</div>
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

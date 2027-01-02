import { callOf, capOf, LEVEL_CAP, pilotType, UPPER_IDS, upperDef, upperFor } from '../core/arts';
import { ASCEND_LEVEL, levelAfter, LORDS, lordDown, mayAscend, roadTo, type Gate } from '../core/ascend';
import { enemyDef, type EnemyType } from '../core/enemy';
import type { Inventory } from '../core/inventory';
import type { Icons } from '../view/icons';
import { tower } from '../core/story';

/** 絵の中の、真ん中と3体の主の場所。地図と同じで、上が北、右が東 */
const MID: [number, number] = [104, 134];
const SPOT: Record<Gate, [number, number]> = { north: [104, 34], east: [226, 134], south: [104, 234], west: [-18, 134] };
const GATE: Record<Gate, string> = { north: '北の門', east: '東の門', south: '南の門', west: '西の門' };
const SIZE = { w: 344, h: 264 };
/** 真ん中の輪の半径と、主の丸の半径 */
const CORE = 42;
const NODE = 25;

/** 真ん中から主への配線。東だけは横、北と南は縦 */
function wire(gate: Gate): string {
  const [x0, y0] = SPOT[gate];
  const [x1, y1] = MID;
  const d = Math.hypot(x1 - x0, y1 - y0);
  const at = (r: number) => `${x0 + ((x1 - x0) / d) * r} ${y0 + ((y1 - y0) / d) * r}`;
  return `M${at(NODE + 3)}L${at(d - CORE - 5)}`;
}

/**
 * 中央の塔に入った時の画面。塔守と話すほかに、上位タイプになる条件を、いつでも自分で見られる。
 * 3つの方角の主から、真ん中の自分へ線が引いてあり、倒した方角だけ電気が流れる。次に行く所を、下に1行で出す
 */
export class Tower {
  isOpen = false;
  onToggle = (_open: boolean) => {};
  /** 塔守と話す */
  onTalk = () => {};
  /** 上位タイプになるボタンを押した */
  onRise = () => {};
  private readonly root = document.createElement('div');
  /** 行き方を見ている主 */
  private eyed: EnemyType | null = null;

  constructor(app: HTMLElement, private readonly inv: Inventory, private readonly icons: Icons) {
    this.root.className = 'tower';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', tower.name);
    app.append(this.root);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'wheel'] as const) this.root.addEventListener(t, (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      if (b.dataset.lord) {
        this.eyed = b.dataset.lord as EnemyType;
        this.draw();
        this.root.querySelector<HTMLElement>(`[data-lord=${this.eyed}]`)?.focus();
      } else this.go(b.dataset.do ?? '');
    });
    addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') this.go('close');
      // 印を Tab で選んでいる時の Enter は、そのボタンを押したことにする
      else if (e.code === 'KeyR' || (e.code === 'Enter' && !this.root.contains(document.activeElement))) this.go(mayAscend(this.inv) ? 'rise' : 'talk');
      else return;
      e.preventDefault();
    }, true);
  }

  open() {
    this.eyed = null;
    this.isOpen = true;
    this.draw();
    this.root.hidden = false;
    this.onToggle(true);
  }
  private go(what: string) {
    this.isOpen = false;
    this.root.hidden = true;
    this.onToggle(false);
    if (what === 'talk') this.onTalk();
    if (what === 'rise') this.onRise();
  }

  private draw() {
    const { inv } = this;
    const { arts, type } = inv;
    const next = upperFor(type);
    const done = LORDS.map((t) => lordDown(inv, t));
    const grown = arts.level >= ASCEND_LEVEL;
    const ready = mayAscend(inv);
    const risen = !!arts.upper;
    const first = LORDS.find((t) => !lordDown(inv, t)) ?? null;
    const now = this.eyed ?? first;
    const lords = LORDS.map((t, i) => {
      const { gate } = roadTo(t);
      const [x, y] = SPOT[gate];
      const { lands } = roadTo(t);
      return `<button class="lord ${done[i] ? 'down' : ''}" data-lord="${t}" aria-pressed="${t === now}" style="left:${x}px;top:${y}px" aria-label="${enemyDef({ type: t }).name}、${done[i] ? '倒した' : 'まだ倒していない'}">
        <i><img src="${this.icons.foe({ type: t })}" alt=""></i><span><b>${enemyDef({ type: t }).name}</b><small>${lands[lands.length - 1]}</small><em>${done[i] ? '倒した' : 'まだ'}</em></span></button>`;
    }).join('');
    const arc = 2 * Math.PI * CORE;
    const share = Math.min(1, arts.level / ASCEND_LEVEL);
    const wires = LORDS.map((t, i) => `<path class="${done[i] ? 'hot' : ''}" d="${wire(roadTo(t).gate)}"/>`).join('');
    const road = (t: EnemyType) => `<p class="road"><small>${lordDown(inv, t) ? '倒したボス' : '次に行く所'}</small><b>${GATE[roadTo(t).gate]}</b>${roadTo(t).lands.map((n) => `<i>›</i><b>${n}</b>`).join('')}</p>`;
    const short = ASCEND_LEVEL - arts.level;
    const say = risen
      ? `<p class="road"><small>上位タイプになった</small><b>${callOf(inv)}</b><span>Lv ${capOf(arts)} まで育つ</span></p>`
      : now ? road(now)
      : short > 0 ? `<p class="road"><small>ボスは3体とも倒した</small><b>${short > 1 ? `あとレベル${short}` : 'あと1レベル'}</b></p>`
      : '';
    const from = pilotType(type).name;
    const after = ready ? levelAfter(arts) : 0;
    const lead = risen ? `${from}の先へ進みました。元のスキルも、そのまま育てられます。`
      : next ? `3つの方角のボスを倒し、レベル${ASCEND_LEVEL}になると、${from}は${upperDef(next).name}になれます。順番は問いません。`
      : `${from}の先へ進む道は、まだ見つかっていません。いま進めるのは、${UPPER_IDS.map((id) => pilotType(upperDef(id).of as typeof type).name).join('と')}だけです。`;
    this.root.style.setProperty('--c', pilotType(type).color);
    this.root.innerHTML = `<section>
      <header><h2>${tower.name}</h2><button data-do="close">外へ出る</button></header>
      <div class="way">
        <div class="chart ${grown && done.every(Boolean) ? 'full' : ''}" style="width:${SIZE.w}px;height:${SIZE.h}px">
          <svg viewBox="0 0 ${SIZE.w} ${SIZE.h}" aria-hidden="true">${wires}<circle class="ring" cx="${MID[0]}" cy="${MID[1]}" r="${CORE}"/><circle class="ring hot" cx="${MID[0]}" cy="${MID[1]}" r="${CORE}" stroke-dasharray="${arc * share} ${arc}" transform="rotate(-90 ${MID[0]} ${MID[1]})"/></svg>
          <div class="me ${grown ? 'down' : ''}" style="left:${MID[0]}px;top:${MID[1]}px"><small>Lv</small><b>${arts.level}</b><small>${risen ? callOf(inv) : `/ ${ASCEND_LEVEL}`}</small></div>
          ${lords}
        </div>
        <div class="say"><p class="lead">${lead}</p>${next ? `<p class="what"><b>${upperDef(next).name}</b>${upperDef(next).desc}</p>` : ''}${say}
          ${after > arts.level ? `<p class="stock">レベル${LEVEL_CAP}で止まっている間の経験も、貯まっています。いまなると <b>Lv ${after}</b> から始まります。</p>` : arts.level >= LEVEL_CAP && !risen && arts.exp > 0 ? `<p class="stock">レベル${LEVEL_CAP}で止まっている間の経験は貯まっています。</p>` : ''}
          ${ready ? `<p class="keep">レベル、能力値、覚えたスキルはそのまま続きます。<b>${from}には戻れません。</b></p><button class="become" data-do="rise">${upperDef(next!).name}になる<kbd>R</kbd></button>` : ''}
          <button class="talk" data-do="talk">塔守と話す${ready ? '' : '<kbd>R</kbd>'}</button></div>
      </div></section>`;
  }
}

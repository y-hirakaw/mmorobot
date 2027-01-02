import { ABILITY_IDS, ABILITY_MAX, abilityDef, abilityEffects, abilityLeft, noAbilities, raiseAbility, type AbilityId } from '../core/abilities';
import type { ArtBook } from '../core/arts';
import type { Stats } from '../core/inventory';
import dmg from '../data/damage.json';

export const ABILITY_COLOR: Record<AbilityId, string> = { magic: '#c78bff', handling: '#ffb04a', sense: '#ffd84a', tough: '#8fd08a' };
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;

/** 1点振ったときの効き目 */
function gain(id: AbilityId): string {
  const one = abilityEffects({ ...noAbilities(), [id]: 1 });
  return id === 'magic' ? `魔導力 +${one.magic}`
    : id === 'handling' ? `武器の威力 +${pct(one.damage - 1)}、速さ +${pct(1 / one.interval - 1)}`
    : id === 'sense' ? `クリティカル率 +${pct(one.crit)}、倍率 +${pct(one.critRate)}`
    : `耐久 +${one.hp}、エネルギー +${one.energy}、浮揚力 +${one.lift} t`;
}

/** 能力値に点を振る欄 */
export function abilityPanel(b: ArtBook, s: Stats, lock = ''): string {
  const left = abilityLeft(b.abilities, b.level);
  const crit = Math.min(0.75, dmg.crit.chance + (s.bonus.crit ?? 0));
  return `
    <p>レベルが上がるたびに点をもらえます。どこにいても振れます。振り直しは街でできます。</p>
    <p class="art-pts"><span>乗り手 <b>Lv ${b.level}</b></span><span>残りの点 <b>${left}</b></span></p>
    <div class="abilities">${ABILITY_IDS.map((id) => {
      const v = b.abilities[id];
      const off = left > 0 && v < ABILITY_MAX ? '' : 'disabled';
      return `<article style="--c:${ABILITY_COLOR[id]}"><h3>${abilityDef(id).name}<b>${v}</b></h3><p>${abilityDef(id).desc}</p>
        <div class="fill"><i style="scale:${v / ABILITY_MAX} 1;background:var(--c)"></i></div><p class="fig">1点で ${gain(id)}</p>
        <div class="acts"><button data-do="abUp" data-arg="${id}" ${off}>+1</button><button data-do="abUp5" data-arg="${id}" ${off}>+5</button></div></article>`;
    }).join('')}</div>
    <dl class="sums"><div><dt>魔導力</dt><dd>${s.magic}</dd></div><div><dt>火力（毎秒）</dt><dd>${Math.round(s.fire.any)}</dd></div><div><dt>クリティカル</dt><dd>${Math.round(crit * 100)}%</dd></div><div><dt>その倍率</dt><dd>${(dmg.crit.rate + s.critRate).toFixed(2)}</dd></div><div><dt>耐久</dt><dd>${s.maxHp}</dd></div><div><dt>最大エネルギー</dt><dd>${s.energy}</dd></div><div><dt>浮揚力</dt><dd>${Math.round(s.lift * 10) / 10} t</dd></div></dl>
    <button data-do="abReset" ${lock}>点を振り直す</button>`;
}

/** 欄のボタンを処理する。変わったら true */
export function abilityAct(b: ArtBook, what: string, arg: string): boolean {
  if (what === 'abReset') {
    b.abilities = noAbilities();
    return true;
  }
  return raiseAbility(b.abilities, b.level, arg as AbilityId, what === 'abUp5' ? 5 : 1);
}

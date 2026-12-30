import { BODY_KEYS, BODY_OPTIONS, type Body } from '../core/inventory';
import schemes from '../data/schemes.json';

const LABEL: Record<keyof Body, string> = { head: '顔', build: '体つき', arms: '腕', legs: '足', scheme: '配色' };

/** 素体を選ぶボタンの並び。data-body に項目、data-arg に値が入る */
export const bodyPicker = (body: Body, lock = '') =>
  BODY_KEYS.map((k) => `<h3 class="sub">${LABEL[k]}</h3><div class="picks">${Object.entries(BODY_OPTIONS[k]).map(([v, name]) => {
    const c = k === 'scheme' ? schemes[v as Body['scheme']] : null;
    const chips = c ? `<i style="background:linear-gradient(90deg,${c.main} 50%,${c.sub} 50% 80%,${c.accent} 80%)"></i>` : '';
    return `<button data-do="body" data-body="${k}" data-arg="${v}" aria-pressed="${body[k] === v}" ${lock}>${chips}${name}</button>`;
  }).join('')}</div>`).join('');

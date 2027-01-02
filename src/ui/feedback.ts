import type { Deeds } from '../core/deeds';
import { lang, tr } from '../i18n';
import { draft } from './draft';

const SITE = 'https://y-hirakaw.github.io/mmorobot/';

const link = (d: Deeds | null) => `https://twitter.com/intent/tweet?${new URLSearchParams({ text: draft(d, lang === 'ja', tr), url: SITE })}`;

/** 感想の送り先。登録なしで送れる窓口を作ったら、ここに足す */
export const FEEDBACK = {
  x: link(null),
  github: 'https://github.com/y-hirakaw/mmorobot/issues/new',
};
/** 押した時の強さと進みを文に入れる。リンクは画面を作った時のままなので、開く直前に差し替える */
export function liveFeedback(now: () => Deeds | null) {
  addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[data-feedback="x"]');
    if (a) a.href = link(now());
  }, true);
}

import { build } from './tr';

/** 英語の辞書。足した物ごとに things/<名前>.txt を作ると、ほかの人の行とぶつからない */
const books = import.meta.glob<string>('./**/*.txt', { eager: true, query: '?raw', import: 'default' });

export type Lang = 'ja' | 'en';
const KEY = 'mmorobot.lang';

/** 言葉の決め方。URL の ?lang=、前に選んだ物、ブラウザの言葉の順 */
function pick(): Lang {
  const asked = new URLSearchParams(location.search).get('lang');
  let kept: string | null = null;
  try {
    kept = localStorage.getItem(KEY);
  } catch { /* 保存できない環境では、ブラウザの言葉に従う */ }
  const say = asked ?? kept ?? navigator.language;
  return say.startsWith('ja') ? 'ja' : 'en';
}

export const lang: Lang = pick();
const book = lang === 'en' ? build(Object.values(books)) : null;
export const tr = (s: string) => (book ? book.tr(s) : s);

/** 選び直して、開き直す。進みは閉じるときに保存される */
export function setLang(to: Lang) {
  try {
    localStorage.setItem(KEY, to);
  } catch { /* 保存できなくても、URL で伝わる */ }
  const u = new URL(location.href);
  u.searchParams.set('lang', to);
  location.replace(u);
}

const ATTRS = ['aria-label', 'title', 'placeholder'];
const kept = (e: Element | null) => !!e?.closest('[translate=no]');

function sweep(n: Node) {
  if (n.nodeType === Node.TEXT_NODE) {
    if (kept(n.parentElement)) return;
    const was = (n as Text).data;
    const now = tr(was);
    if (now !== was) (n as Text).data = now;
    return;
  }
  // 1ファイル版では、プログラムがまるごと script の中の文として入っている。訳そうとすると固まる
  if (!(n instanceof Element) || n instanceof HTMLStyleElement || n instanceof HTMLScriptElement) return;
  if (kept(n)) return;
  for (const a of ATTRS) label(n, a);
  n.childNodes.forEach(sweep);
}
function label(e: Element, a: string) {
  const was = e.getAttribute(a);
  if (was === null) return;
  const now = tr(was);
  if (now !== was) e.setAttribute(a, now);
}

/** 画面に出た日本語を、描かれる前に置き換え続ける。日本語のときは何もしない */
export function watchWords() {
  document.documentElement.lang = lang;
  if (!book) return;
  document.title = tr(document.title);
  sweep(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(sweep);
      else if (m.type === 'characterData') sweep(m.target);
      else if (!kept(m.target as Element)) label(m.target as Element, m.attributeName!);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

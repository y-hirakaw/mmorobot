import cfg from './data/track.json';

/**
 * 遊ばれ方の計測。Google アナリティクスへ、どこまで進んだかと遊んだ時間を送る。
 * 名前や連絡先などは送らず、広告にも使わない。公開しているページでだけ動き、設定で止められる。
 * 測定IDは送信先を示すだけの番号で、ページを見れば誰でも読める。秘密の情報はここに置かない。
 */
type Params = Record<string, string | number | boolean>;
type Gtag = (...args: unknown[]) => void;
const KEY = 'mmorobot.track';
const w = window as unknown as { dataLayer: unknown[]; [flag: `ga-disable-${string}`]: boolean };

const saved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
/** ブラウザで追跡を断っている人は、初めから止めておく */
const refused = () => (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
let on = saved() ? saved() !== 'off' : !refused();
let gtag: Gtag | null = null;
const done = new Set<string>();
/** 計測の仕組みがあるページか。手元で動かしているときは何も送らない */
export const canTrack = () => !!cfg.gaId && location.hostname === cfg.host;
export const tracking = () => on;

function load() {
  if (gtag || !on || !canTrack()) return;
  w.dataLayer = w.dataLayer ?? [];
  gtag = function () {
    // eslint-disable-next-line prefer-rest-params -- Google のタグは arguments の形で受け取る
    w.dataLayer.push(arguments);
  } as Gtag;
  gtag('js', new Date());
  gtag('config', cfg.gaId, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.gaId)}`;
  document.head.append(s);
}

let muted = false;
/** 最初の画面の見せ場で起きたことを、遊んだ記録に混ぜない */
export const muteTrack = (yes: boolean) => void (muted = yes);
/** 出来事を1つ送る */
export function track(name: string, params: Params = {}) {
  if (on && !muted) gtag?.('event', name, params);
}
/** 開いている間に1度だけ送る */
export function trackOnce(name: string, params: Params = {}) {
  if (muted || done.has(name)) return;
  done.add(name);
  track(name, params);
}

export function setTracking(yes: boolean) {
  on = yes;
  if (cfg.gaId) w[`ga-disable-${cfg.gaId}`] = !yes;
  try {
    localStorage.setItem(KEY, yes ? 'on' : 'off');
  } catch {
    // 覚えられなくても、いまの画面では効く
  }
  if (yes) load();
}

let played = 0;
/** 操作できている時間を数え、区切りの分に着いたら送る */
export function trackPlay(dt: number, params: () => Params) {
  played += dt;
  for (const m of cfg.minutes) if (played >= m * 60 && !done.has(`play_${m}min`)) trackOnce(`play_${m}min`, params());
}

load();
/** 送った不具合の文面。同じ物は1回、1回開く間に5種類まで */
const errors = new Set<string>();
addEventListener('error', (e) => {
  const message = String(e.message).slice(0, 90);
  if (errors.has(message) || errors.size >= 5) return;
  errors.add(message);
  track('js_error', { message });
});
// 感想のリンクは、最初の画面と設定の両方にある
addEventListener('click', (e) => {
  const to = (e.target as HTMLElement).closest?.<HTMLElement>('a[data-feedback]')?.dataset.feedback;
  if (to) track(`feedback_${to}`);
}, true);

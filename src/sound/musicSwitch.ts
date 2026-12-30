/** 音楽を流すかどうか。設定画面で選び、このブラウザに覚えておく */
const KEY = 'mmorobot.music';
const saved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
let on = saved() !== 'off';
export const musicOn = () => on;
export function setMusic(yes: boolean) {
  on = yes;
  try {
    localStorage.setItem(KEY, yes ? 'on' : 'off');
  } catch {
    // 覚えられなくても、いまの画面では効く
  }
}

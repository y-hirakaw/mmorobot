import { lang } from '../i18n';

const SITE = 'https://y-hirakaw.github.io/mmorobot/';
/** 感想の送り先。登録なしで送れる窓口を作ったら、ここに足す */
export const FEEDBACK = {
  x: `https://twitter.com/intent/tweet?${new URLSearchParams({ text: lang === 'ja' ? 'ロボ狩り（試作）を遊んだ感想：\n\n#ロボ狩り試作' : 'My thoughts on Robo-Gari (prototype):\n\n#RoboGari', url: SITE })}`,
  github: 'https://github.com/y-hirakaw/mmorobot/issues/new',
};

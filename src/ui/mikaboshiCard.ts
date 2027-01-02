import cfg from '../data/mikaboshi.json';
import type { TrialCard } from './trialPanel';

/** ミカボシの説明 */
export const MIKABOSHI_CARD: TrialCard = {
  name: cfg.name,
  sub: 'ホシヨセの上位タイプの試し',
  lead: `<p>圧縮で倒した敵と、もいだ部位は<b>星</b>になり、自分の周りに浮きます。圧縮のあと${cfg.compress.after}秒のうちなら、武器で倒した敵や、もいだ部位も星になります。倒せず、部位も落ちなかった時は、装甲の欠片が軽い星1つになります。</p>
        <p>元が大きいほど、星は重く強くなります。${cfg.stars}つまで浮き、あふれると小さい2つが1つにまとまります。</p>`,
  skills: {
    compress: '周りを引き寄せ、圧し縮めて砕く',
    starShot: 'いちばん重い星を、狙った部位へ投げる',
    starFall: 'すべての星を、空から順に落とす',
    starRing: '星を速く回して削り、弾を受ける。星は減らない',
    drop: '自分が落ちる。浮いている星が重いほど強い',
    lift: '敵を浮かせる。浮いた敵は、圧縮で速く集まる',
  },
  sets: cfg.trial.sets,
  arms: cfg.trial.arms,
};

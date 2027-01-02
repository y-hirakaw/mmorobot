import cfg from '../data/kanade.json';
import type { TrialCard } from './trialPanel';

const STEPS = ['武器が速くなる', '残像が1体付く', '残像が2体に'];
/** カナデの説明 */
export const KANADE_CARD: TrialCard = {
  name: cfg.name,
  sub: 'シラベの上位タイプの試し',
  lead: `<p>攻撃を当て続けると<b>調子</b>が上がります。違う攻撃へつなぐと早く上がり、しばらく当てないと下がります。</p>
        <ol>${STEPS.map((t, i) => `<li><em>${'<i></i>'.repeat(i + 1)}</em>${t}</li>`).join('')}</ol>`,
  skills: {
    chainRush: '踏み込み斬り。もぐか倒すと、続けて3回まで',
    rondo: '周りを斬り払う。残像は、その外側を回る',
    salvo: '両腕の武器を、狙った部位へ一気に放つ',
    finale: '調子を使い切り、残像が四方から斬り込む',
  },
  sets: [{ name: '', set: cfg.build.set }],
  arms: cfg.trial.arms,
};

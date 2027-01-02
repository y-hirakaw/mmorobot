import { strike, type SoundId } from './recipes';
import type { Rng, Wave } from './dsp';

/** 聴いて選んでもらう候補。「音の聴き比べ」だけで使い、ゲームには入らない。決まったら recipes.ts の値を直し、ここは空にする */
export const TRIALS: { title: string; note: string; picks: { label: string; waves: Partial<Record<SoundId, (r: Rng) => Wave>> }[] }[] = [
  {
    title: '強化で打つ音',
    note: '選んでから「3回打って、強化に成功する」を押すと、ゲームと同じ間で鳴ります。',
    picks: [
      { label: '剣の音を少し', waves: { hammer: (r) => strike(r, 0.5) } },
      { label: '半々（いまの音）', waves: { hammer: (r) => strike(r) } },
      { label: '剣の音を多め', waves: { hammer: (r) => strike(r, 2) } },
    ],
  },
];

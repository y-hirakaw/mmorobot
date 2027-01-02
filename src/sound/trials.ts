import { forged, strike, type SoundId } from './recipes';
import type { Rng, Wave } from './dsp';

/** 聴いて選んでもらう候補。「音の聴き比べ」だけで使い、ゲームには入らない。決まったら recipes.ts の値を直し、ここは空にする */
export const TRIALS: { title: string; note: string; picks: { label: string; waves: Partial<Record<SoundId, (r: Rng) => Wave>> }[] }[] = [
  {
    title: '強化で打つ音',
    note: '選んでから「3回打って、強化に成功する」を押すと、ゲームと同じ間で鳴ります。',
    picks: [
      { label: 'いまの音（中くらい）', waves: { hammer: (r) => strike(r), forgeUp: (r) => forged(r) } },
      { label: '高く鋭い', waves: { hammer: (r) => strike(r, 1319, 0.24, 1.25), forgeUp: (r) => forged(r, 1319, 1.25) } },
      { label: '低く重い', waves: { hammer: (r) => strike(r, 659, 0.34, 1.15), forgeUp: (r) => forged(r, 659, 1.15) } },
    ],
  },
];

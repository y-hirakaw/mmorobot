import type { SoundId } from './recipes';
import type { Rng, Wave } from './dsp';

/** 聴いて選んでもらう候補。「音の聴き比べ」だけで使い、ゲームには入らない。決まったら recipes.ts の値を直し、ここは空にする */
export const TRIALS: { title: string; note: string; picks: { label: string; waves: Partial<Record<SoundId, (r: Rng) => Wave>> }[] }[] = [];

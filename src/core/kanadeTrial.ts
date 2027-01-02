import cfg from '../data/kanade.json';
import { strong, upperTrial } from './upperTrial';

/** カナデの試しのページの、機体と場所。武器が違っても、火力は同じにそろえる */
export const TRIAL = cfg.trial;
export const kanadeTrial = upperTrial(cfg, 'tuner', (inv) => strong.fire(inv) >= cfg.build.fire, 'kanade');
export const { inventory: kanadeInventory, start: startTrial, move: moveTrial, keep: keepTrial } = kanadeTrial;

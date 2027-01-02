import cfg from '../data/mikaboshi.json';
import { createMikaboshi } from './mikaboshi';
import { strong, upperTrial } from './upperTrial';

/** ミカボシの試しのページの、機体と場所。武器が違っても、魔導力は同じにそろえる */
export const SKY = cfg.trial;
const build = { ...cfg, build: { ...cfg.build, set: cfg.trial.sets[0].set } };
export const mikaboshiTrial = upperTrial(build, 'gravity', (inv) => strong.magic(inv) >= cfg.build.magic, (g) => { g.mikaboshi = createMikaboshi(); });

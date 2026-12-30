import { makeRng } from '../core/math';
import { RECIPES, nearby, outdoors, SOUND_IDS } from './recipes';

/** 波形づくりを別の処理で行い、できた順に渡す */
const post = (m: unknown, t: Transferable[]) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t);
const [l, r] = outdoors(makeRng(11));
const [nl, nr] = nearby(makeRng(5));
post({ echo: [l, r], room: [nl, nr] }, [l.buffer, r.buffer, nl.buffer, nr.buffer] as Transferable[]);
// まず1種類ずつ用意し、そのあと変化を増やす
for (let take = 0; take < 8; take++) {
  SOUND_IDS.forEach((id, i) => {
    if (take >= RECIPES[id].takes) return;
    const w = RECIPES[id].make(makeRng(97 + i * 31 + take * 1009));
    post({ id, w }, [w.buffer] as Transferable[]);
  });
}

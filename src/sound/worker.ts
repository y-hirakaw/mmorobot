import { makeRng } from '../core/math';
import { LAYER_IDS, makeHits } from './music';
import { makeVoice, VOICE_IDS } from './voices';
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
  // BGMの打音は短いので、効果音が1種類ずつそろったところで作る
  if (take === 0) for (const [i, layer] of LAYER_IDS.entries()) {
    const hits = makeHits(layer, makeRng(701 + i * 31));
    post({ layer, hits }, hits.map((w) => w.buffer) as Transferable[]);
  }
  // 旋律が早く入るよう、楽器も続けて作る（全部で1秒ほど）
  if (take === 0) for (const [i, layer] of VOICE_IDS.entries()) {
    const hits = makeVoice(layer, makeRng(907 + i * 31));
    post({ layer, hits }, hits.map((w) => w.buffer) as Transferable[]);
  }
}

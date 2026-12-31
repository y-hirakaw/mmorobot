import { makeRng } from '../core/math';
import { LAYER_IDS, makeHits, type LayerId } from './music';
import { nearby, outdoors, RECIPES, SOUND_IDS, type SoundId } from './recipes';
import type { Wave } from './dsp';
import { makeVoice, VOICE_IDS, type VoiceId } from './voices';
import Forge from './worker?worker&inline';

/** 用意できた波形の置き場 */
export class Bank {
  readonly waves: Partial<Record<SoundId, Wave[]>> = {};
  /** BGMの打音と楽器 */
  readonly hits: Partial<Record<LayerId | VoiceId, Wave[]>> = {};
  echo: [Wave, Wave] | null = null;
  room: [Wave, Wave] | null = null;
  onEcho = () => {};

  constructor() {
    try {
      const w = new Forge();
      w.onmessage = (e: MessageEvent<{ id?: SoundId; w?: Wave; echo?: [Wave, Wave]; room?: [Wave, Wave]; layer?: LayerId | VoiceId; hits?: Wave[] }>) => {
        if (e.data.echo) this.setEcho(e.data.echo, e.data.room!);
        else if (e.data.layer) this.hits[e.data.layer] = e.data.hits!;
        else (this.waves[e.data.id!] ??= []).push(e.data.w!);
      };
      w.onerror = (e) => {
        e.preventDefault();
        if (!this.echo) this.slowly();
      };
    } catch {
      this.slowly();
    }
  }

  private setEcho(e: [Wave, Wave], room: [Wave, Wave]) {
    this.room = room;
    this.echo = e;
    this.onEcho();
  }

  /** 別の処理を使えない環境では、合間に少しずつ作る。種類は減らす */
  private slowly() {
    this.setEcho(outdoors(makeRng(11)), nearby(makeRng(5)));
    const list = SOUND_IDS.flatMap((id) => Array.from({ length: Math.min(2, RECIPES[id].takes) }, (_, k) => [id, k] as const)).sort((a, b) => a[1] - b[1]);
    const layers: (LayerId | VoiceId)[] = [...LAYER_IDS, ...VOICE_IDS];
    const next = () => {
      const layer = !list.length || list[0][1] ? layers.shift() : undefined;
      if (layer) {
        const v = VOICE_IDS.indexOf(layer as VoiceId);
        this.hits[layer] = v < 0 ? makeHits(layer as LayerId, makeRng(701 + LAYER_IDS.indexOf(layer as LayerId) * 31)) : makeVoice(layer as VoiceId, makeRng(907 + v * 31));
        return void setTimeout(next, 60);
      }
      const job = list.shift();
      if (!job) return;
      (this.waves[job[0]] ??= []).push(RECIPES[job[0]].make(makeRng(97 + job[1] * 1009)));
      setTimeout(next, 60);
    };
    setTimeout(next, 200);
  }
}

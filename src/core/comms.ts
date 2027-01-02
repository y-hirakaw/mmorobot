import data from '../data/comms.json';
import type { Beat, BoutId, Duel, TaleId } from './story';

/** 通信の窓に映る人。murk は、像が届かず暗い砂嵐だけになる相手 */
export type VoiceId = keyof typeof data.voices;
/** 窓の中の表情。まゆ、目、口を別々の表情（humanFace の Mood）から取って組む。brave は、平気そうに言うが平気でない顔 */
export type FaceId = keyof typeof data.faces;
/** 窓に今映っている物 */
export interface OnAir { voice: VoiceId; face: FaceId }

interface TaleVoice { voice: VoiceId; /** この名前で話す間だけ窓を出す。空なら窓は出さず、次の戦いのために顔の絵だけ作っておく */ who: string[]; /** この動きのあとは、機体を降りている */ out?: string }
const TALES = data.tales as Record<string, TaleVoice>;
/** of は、傷つくと像が乱れる機体。相手か、一緒に戦う人 */
const BOUTS = data.bouts as Record<string, { voice: VoiceId; of?: 'foe' | 'friend' }>;
const LINES = data.lines as Record<string, FaceId>;

export const voiceOfBout = (id: BoutId | undefined): VoiceId | null => (id && BOUTS[id]?.voice) || null;
/** 話す人の機体。書いていない戦いでは、乱れの強さを外から渡す（ui/comm.ts の rough） */
export const bodyOfVoice = (d: Duel | null | undefined): number | null => (d && BOUTS[d.bout]?.of ? (BOUTS[d.bout].of === 'foe' ? d.foe : d.friend) : null);
export const voiceOfTale = (id: TaleId): VoiceId | null => TALES[id]?.voice ?? null;
/** 台詞から表情を引く。決めていない台詞は、ふつうの顔 */
export const faceOf = (text: string): FaceId => LINES[text] ?? 'calm';

/** 話の間、話す人が機体に乗っているかを見張る。降りたあとと、地の文では、窓を出さない */
export class Tuner {
  private out = false;
  private readonly t: TaleVoice | undefined;
  constructor(id: TaleId) {
    this.t = TALES[id];
  }
  hear(b: Beat): OnAir | null {
    const { t } = this;
    if (!t) return null;
    if (b.cue && b.cue === t.out) this.out = true;
    return !this.out && b.who && t.who.includes(b.who) ? { voice: t.voice, face: faceOf(b.text) } : null;
  }
}

/** 漢字や片仮名が、ひらがなのあとに来る所と、句読点のあと。言葉の途中では切らない */
const KANA = /[\u3041-\u3093]/;
const HEAD = /[\u4e00-\u9fa0\u3005\u30a1-\u30f40-9]/;
const HAN = /[\u3005\u30a1-\u30fc\u4e00-\u9fa0]/;
/** 1行に取り残したくない短さと、いちばん狭い板の1行に入る字数 */
const SHORT = 3;
const LINE = 8;
const STOP = /[、。！？!?…\s]/;
/** 台詞を、折り返してよい所で分ける。つなぐと元の文に戻る */
export function phrases(text: string): string[] {
  // 英語は単語の間で折り返せるので、分けない。分けると空白が消える
  if (!KANA.test(text) && !HAN.test(text)) return [text];
  const out: string[] = [];
  let now = '';
  const chars = [...text];
  chars.forEach((c, i) => {
    const was = chars[i - 1] ?? '';
    const fresh = now.replace(/^[「（『]/, '');
    // 「うち」「お」のように短い頭は、次の言葉と離さない
    const word = KANA.test(was) && HEAD.test(c) && fresh.length > 2;
    const pause = STOP.test(was) && !STOP.test(c) && !/[」）』]/.test(c) && !/^…+$/.test(fresh);
    // 「逃げて／いいんだよ」
    const may = was === '\u3066' && chars.slice(i, i + 2).join('') === '\u3044\u3044';
    if (now && (word || pause || may)) {
      out.push(now);
      now = '';
    }
    now += c;
  });
  if (now) out.push(now);
  // 「次、」「横！」のような短い塊は、収まるなら隣とくっつけ、1行に取り残さない
  const size = (t: string) => t.replace(/[「」\s]/g, '').length;
  return out.reduce<string[]>((list, t, i) => {
    const was = list.at(-1);
    if (was && (size(was) <= SHORT || (i === out.length - 1 && size(t) <= SHORT)) && [...was, ...t].length <= LINE) list[list.length - 1] = was + t;
    else list.push(t);
    return list;
  }, []);
}

import { expect, it } from 'vitest';
import comms from '../src/data/comms.json';
import data from '../src/data/story.json';
import { faceOf, phrases, Tuner, voiceOfBout } from '../src/core/comms';
import { TALES, Teller, type TaleId } from '../src/core/story';

/** 話を最後まで進め、窓が出た台詞を集める */
function heard(id: TaleId, tags: ConstructorParameters<typeof Teller>[2] = ['win']) {
  const t = new Teller(id, 'gravity', tags);
  const tuner = new Tuner(id);
  const out: { who?: string; text: string; voice?: string }[] = [];
  for (let i = 0; t.now && i < 200; i++) {
    out.push({ who: t.now.who, text: t.now.text, voice: tuner.hear(t.now)?.voice });
    if (t.now.ask) t.pick(0);
    else t.next();
  }
  return out;
}

it('機体に乗っている人が話す時だけ、窓が出る。地の文と、降りたあとには出ない', () => {
  for (const id of ['valley', 'valleyEnd'] as const) for (const b of heard(id)) expect(!!b.voice, b.text).toBe(!!b.who);
  const end = heard('sameEnd');
  expect(end.find((b) => b.text.startsWith('ちょっと降りて'))?.voice).toBe('hinano');
  expect(end.find((b) => b.text.startsWith('おつかれ'))?.voice).toBeUndefined();
  for (const id of ['tower', 'rest1', 'rest2', 'rest3'] as const) expect(heard(id).some((b) => b.voice)).toBe(false);
});

it('ヒナノが機体の上で顔を見せるまでは、話でも手合わせでも窓が出ない。共闘から出る', () => {
  for (const id of ['same', 'sameMid'] as const) for (const tag of ['win', 'lose', 'time'] as const) expect(heard(id, [tag, 'worn']).some((b) => b.voice)).toBe(false);
  expect([voiceOfBout('spar'), voiceOfBout('rescue')]).toEqual([null, 'hinano']);
});

it('謎の乗り手は、どの台詞でも砂嵐だけ', () => {
  for (const id of ['valley', 'valleyEnd'] as const) for (const b of heard(id, ['win', 'torn'])) expect(b.voice ?? 'murk', b.text).toBe('murk');
  expect(comms.bouts.valley.voice).toBe('murk');
  expect(comms.voices.murk).not.toHaveProperty('cast');
});

it('表情を決めた台詞は、どれも話の中にある', () => {
  const all = JSON.stringify(data);
  for (const text of Object.keys(comms.lines)) expect(all, text).toContain(`"${text}"`);
  expect(faceOf('無い台詞')).toBe('calm');
  expect(Object.keys(TALES)).toContain('same');
});

it('台詞は、言葉の途中で折り返さない', () => {
  expect(phrases('「いいぞ、もっと来い」')).toEqual(['「いいぞ、', 'もっと来い」']);
  expect(phrases('お前らは下がってろ。俺がやる。')).toEqual(['お前らは', '下がってろ。', '俺がやる。']);
  expect(phrases('「来る！　横！」')).toEqual(['「来る！　横！」']);
  expect(phrases('うち置いて、逃げて！')).toEqual(['うち置いて、', '逃げて！']);
  // 英語は分けない。単語の間の空白を残す
  expect(phrases('Hey, I can hear it. Over there!')).toEqual(['Hey, I can hear it. Over there!']);
  for (const text of Object.keys(comms.lines)) expect(phrases(text).join('')).toBe(text);
});

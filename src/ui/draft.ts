import { green, type Deeds } from '../core/deeds';

/**
 * Xに書く文の下書き。いまの強さと、どこまで進んだかを入れる。送るかどうか、何を残すかは、Xの画面で本人が決める。
 * Xの上限（全角140字。リンクは23字ぶん）に、感想を書き足す余りを残す
 */
export function draft(d: Deeds | null, ja: boolean, say: (s: string) => string = (s) => s): string {
  if (!d || green(d)) return ja ? 'ロボ狩り（試作）を遊んだ感想：\n\n#ロボ狩り試作' : 'My thoughts on Robo-Gari (prototype):\n\n#RoboGari';
  const plus = d.plus ? `+${d.plus}` : '';
  const fire = d.fire.toLocaleString('ja-JP');
  if (ja) {
    const far = [d.story ? `ストーリー第${d.story}話まで` : '', d.lords.length ? `ボス${d.lords.length}体撃破（${d.lords.join('、')}）` : ''].filter(Boolean).join('、');
    return `ロボ狩り（試作）\n${d.type} Lv${d.level}　火力${fire}　${d.arm}${plus}\n${far ? `${far}\n` : ''}\n#ロボ狩り試作`;
  }
  const far = [d.story ? `Story: episode ${d.story}` : '', d.lords.length ? `Bosses down: ${d.lords.map(say).join(', ')}` : ''].filter(Boolean).join(' / ');
  return `Robo-Gari (prototype)\n${say(d.type)} Lv${d.level}, firepower ${fire}, ${say(d.arm)}${plus}\n${far ? `${far}\n` : ''}\n#RoboGari`;
}

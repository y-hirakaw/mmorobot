/**
 * 敵と土地のファイルを数えて、各 index.ts の登録を書き直す。ファイルを足したり消したりしたら npm run foes。
 * 登録を手で書かないので、何人かで別々の敵を足しても、合わせるときに動かし直すだけで済む
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readMaps } from './maps.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MARK = '// ここから下は npm run foes が書く。手で直さない\n';
const names = readdirSync(`${ROOT}src/data/enemies`).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const exp = Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync(`${ROOT}src/data/enemies/${n}.json`, 'utf8')).exp]));
// 弱い順。一覧や表もこの順に並ぶ
names.sort((a, b) => exp[a] - exp[b] || (a < b ? -1 : 1));

const having = (dir, ext, word) => names.filter((n) => existsSync(`${ROOT}src/${dir}/${n}.${ext}`) && (!word || new RegExp(`export (const|function) ${word}\\b`).test(readFileSync(`${ROOT}src/${dir}/${n}.${ext}`, 'utf8'))));
const imports = (list, how) => `${list.map((n) => (how === 'json' ? `import ${n} from './${n}.json';` : `import * as ${n} from './${n}';`)).join('\n')}\n\n`;
const pairs = (list, word) => `{ ${list.map((n) => `${n}: ${n}.${word}`).join(', ')} }`;
const spread = (list, word) => `{ ${list.map((n) => `...${n}.${word}`).join(', ')} }`;

/** 置き場所ごとの、書くべき中身 */
function bodies() {
  const loot = having('data/loot', 'json');
  const core = having('core/foes', 'ts');
  const view = having('view/foes', 'ts');
  const play = having('play/foes', 'ts');
  const sound = having('sound/foes', 'ts');
  const of = (dir, word) => having(dir, 'ts', word);
  const lands = Object.entries(readMaps()).map(([id]) => id);
  return {
    'data/maps': `${imports(lands, 'json')}export default { ${lands.join(', ')} };\n`,
    'data/enemies': `${imports(names, 'json')}export default { ${names.join(', ')} };\n`,
    'data/loot': `${imports(loot, 'json')}export const items = ${spread(loot, 'items')};\nexport const chips = ${spread(loot, 'chips')};\n`,
    'core/foes': `${imports(core)}export const SPECIALS: Record<string, Special> = ${spread(of('core/foes', 'specials'), 'specials')};\nexport const FOE_STEERS: Record<string, Steer> = ${spread(of('core/foes', 'steers'), 'steers')};\n`,
    'play/foes': `${imports(play)}export const FOE_CUES: Record<string, (s: Scene, e: Cue) => void> = ${pairs(of('play/foes', 'cue'), 'cue')};\n`,
    'sound/foes': `${imports(sound)}export const FOE_SOUNDS = ${spread(of('sound/foes', 'sounds'), 'sounds')};\n`,
    'view/foes': `${imports(view)}export const FOE_BODIES: Record<string, (spec: MechSpec) => Mech> = ${pairs(of('view/foes', 'body'), 'body')};\nexport const FOE_GEAR: Partial<Record<Slot, Record<string, (r: Rig, S: Shape) => void>>>[] = [${of('view/foes', 'gear').map((n) => `${n}.gear`).join(', ')}];\nexport const FOE_MATS: Record<string, (c: string[]) => THREE.BufferGeometry[]> = ${pairs(of('view/foes', 'mat'), 'mat')};\n`,
  };
}

/** 書き直しが要る index.ts の一覧。write を渡すと書き直す */
export function foes(write = false) {
  return Object.entries(bodies()).flatMap(([dir, body]) => {
    const path = `${ROOT}src/${dir}/index.ts`;
    const old = readFileSync(path, 'utf8');
    const at = old.indexOf(MARK);
    if (at < 0) throw new Error(`${path} に目印の行がありません：${MARK}`);
    const next = old.slice(0, at) + MARK + body;
    if (next === old) return [];
    if (write) writeFileSync(path, next);
    return [`src/${dir}/index.ts`];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = foes(true);
  console.log(list.length ? `書き直しました：\n${list.join('\n')}` : '登録は揃っています');
}

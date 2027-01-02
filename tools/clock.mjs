import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, loadavg } from 'node:os';

/**
 * 確かめにかかった時間を覚え、目安（tools/limits.json）を超えたら知らせる。
 * 作業場所を分けても node_modules は共通なので、全員の分が1か所に集まる。まとめは npm run times
 */
const LOG = new URL('../node_modules/.cache/times.jsonl', import.meta.url);
const LIMITS = JSON.parse(readFileSync(new URL('./limits.json', import.meta.url), 'utf8'));
/** これだけ続けて超えたら、たまたまではないとみなす */
const STREAK = 3;
const s = (ms) => `${(ms / 1000).toFixed(0)}秒`;
export const readTimes = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }) : []);

let waited = 0;
/** 順番待ちの分は、仕事の時間に数えない */
export const addWait = (ms) => void (waited += ms);

/** この道具が終わるまでを計る。units は、撮る種類や画面の大きさの数。1つあたりで比べる */
export function clock(kind, units = 1) {
  const from = Date.now();
  process.on('exit', (code) => {
    const work = (Date.now() - from - waited) / Math.max(1, units);
    // 途中で落ちた物は、短く出て目安を狂わせるので残さない
    if (code === 0) note(kind, work);
    if (waited > 1000) note('wait', waited);
  });
}
function note(kind, ms) {
  const { label, seconds } = LIMITS[kind];
  const load = loadavg()[0];
  const row = { kind, ms: Math.round(ms), t: Date.now(), load: +load.toFixed(1), over: ms > seconds * 1000 };
  try {
    mkdirSync(new URL('.', LOG), { recursive: true });
    appendFileSync(LOG, `${JSON.stringify(row)}\n`);
    const all = readTimes();
    if (all.length > 2000) writeFileSync(LOG, `${all.slice(-1000).map((r) => JSON.stringify(r)).join('\n')}\n`);
  } catch { /* 覚えられなくても、確かめの結果は変えない */ }
  if (!row.over) return;
  const last = readTimes().filter((r) => r.kind === kind).slice(-STREAK);
  const busy = load > cpus().length * 1.5 ? `。ほかの仕事で混んでいる（負荷 ${load.toFixed(1)}、コア ${cpus().length}）` : '';
  const text = `遅い：${label}に ${s(ms)}。目安は ${seconds}秒${busy}`;
  console.log(process.env.CI ? `::warning::${text}` : text);
  if (last.length === STREAK && last.every((r) => r.over)) console.log(`　${STREAK}回続けて目安を超えました。本人に知らせ、docs/next.md に短くする作業を1行足してください（npm run times で内訳）`);
}

if (process.argv[1]?.endsWith('clock.mjs')) {
  const all = readTimes();
  const mid = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
  for (const [kind, { label, seconds }] of Object.entries(LIMITS)) {
    const l = all.filter((r) => r.kind === kind);
    if (!l.length) { console.log(`${label}：まだ記録がありません（目安 ${seconds}秒）`); continue; }
    const near = l.slice(-10).map((r) => r.ms);
    const old = l.slice(-40, -10).map((r) => r.ms);
    console.log(`${label}：ふだん ${s(mid(near))}、最長 ${s(Math.max(...near))}（目安 ${seconds}秒、直近${near.length}回${old.length >= 10 ? `。その前は ${s(mid(old))}` : ''}）${l.slice(-10).filter((r) => r.over).length ? `　超えた ${l.slice(-10).filter((r) => r.over).length}回` : ''}`);
  }
}

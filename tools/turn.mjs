import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addWait } from './clock.mjs';

const LOCK = join(tmpdir(), 'mmorobot-turn');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

/**
 * 重い仕事の順番待ち。同じ機械で何人かが並べて作るとき、撮影やテストを1つずつにする。
 * コアが2つの所で2つ同時に動かすと、どちらも倍の時間がかかって得が無い。
 * 作業場所が別でも効く。終わるか落ちると、次の人の番になる
 */
export async function turn(what) {
  const from = Date.now();
  let told = false;
  for (;;) {
    try {
      mkdirSync(LOCK);
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
    let who = '';
    try { who = readFileSync(join(LOCK, 'who'), 'utf8'); } catch { /* いま取ったばかりか、いま返したところ */ }
    if (who && !alive(Number(who.split(' ')[0]))) {
      rmSync(LOCK, { recursive: true, force: true });
      continue;
    }
    if (who && !told) console.log(`${what}：順番を待っています（${who.split(' ').slice(1).join(' ')}）`);
    told ||= !!who;
    await new Promise((r) => setTimeout(r, 300));
  }
  addWait(Date.now() - from);
  writeFileSync(join(LOCK, 'who'), `${process.pid} ${what} ${process.cwd()}`);
  const back = () => rmSync(LOCK, { recursive: true, force: true });
  process.on('exit', back);
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
}

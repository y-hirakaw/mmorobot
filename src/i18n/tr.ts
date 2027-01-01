/** 日本語の字が残っているか（長音の記号と中黒だけの物は数えない） */
export const isJa = (s: string) => /[\u3041-\u3096\u30a1-\u30fa\u3400-\u9fff]/.test(s);

const MARKS: Record<string, string> = { '、': ', ', '。': '. ', '・': ' · ', '　': '\u2003', '「': '"', '」': '"', '（': ' (', '）': ')', '：': ': ', '？': '?', '！': '!', '＋': ' + ' };
/** 切る所。大きい区切りから順に試すので、読点を含む文も、文ごと辞書にあれば当たる */
const CUTS = [/([　\n→])/, /(。)/, /([・：])/, /([、「」（）？！＋]|(?<=[^ ]) (?=[^ ]))/];
const MOST = 4000;

/** 辞書を読む。1行に「日本語 = 英語」。# で始まる行は見出し。英語の ~ は、狭い札で語を切ってよい所 */
export function parse(text: string) {
  return text.split('\n').flatMap((l): [string, string][] => {
    if (!l.trim() || l.startsWith('#')) return [];
    const at = l.indexOf(' = ');
    if (at < 0) throw new Error(`辞書の行が読めない: ${l}`);
    return [[l.slice(0, at), l.slice(at + 3).replaceAll('~', '\u00ad')]];
  });
}

const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 日本語の文を英語にする。丸ごと、{} を含む型、区切りごと、言葉の並び、の順に探す。
 * どれにも当たらなければ元のまま返すので、本人が付けた名前は変わらない
 */
export function build(texts: string[]) {
  const words = new Map<string, string>();
  const shapes: { re: RegExp; to: string; size: number }[] = [];
  for (const [ja, en] of texts.flatMap(parse)) {
    if (!ja.includes('{}')) words.set(ja, en);
    else shapes.push({ re: new RegExp(`^${ja.split('{}').map(safe).join('(.+?)')}$`, 's'), to: en, size: ja.replaceAll('{}', '').length });
  }
  shapes.sort((a, b) => b.size - a.size);
  const longest = Math.max(...[...words.keys()].map((k) => k.length));
  const memo = new Map<string, string>();

  /** 空白も記号もない言葉を、知っている言葉だけでつなげる。1つでも知らなければあきらめる */
  function chain(s: string): string | null {
    const out: string[] = [];
    for (let i = 0; i < s.length;) {
      const plain = /^[^\u3041-\u3096\u30a1-\u30fc\u3400-\u9fff]+/.exec(s.slice(i));
      if (plain) {
        out.push(plain[0].trim());
        i += plain[0].length;
        continue;
      }
      let n = Math.min(longest, s.length - i);
      while (n > 1 && !words.has(s.slice(i, i + n))) n--;
      // 1字の言葉は取り違えやすいので、丸ごと当たるときだけ使う
      if (n < 2) return null;
      out.push(words.get(s.slice(i, i + n))!);
      i += n;
    }
    return out.filter(Boolean).join(' ');
  }

  function find(s: string): string {
    const whole = words.get(s);
    if (whole !== undefined) return whole;
    for (const k of shapes) {
      const m = k.re.exec(s);
      if (!m) continue;
      const got = m.slice(1).map((x) => tr(x));
      if (got.some(isJa)) continue;
      let i = 0;
      return k.to.replace(/\{(\d?)\}/g, (_, n) => got[n ? Number(n) - 1 : i++]);
    }
    for (const cut of CUTS) {
      const parts = s.split(cut);
      if (parts.length < 2) continue;
      const got = parts.map((p) => MARKS[p] ?? (isJa(p) ? tr(p) : p));
      return got.join('').replace(/ +\./g, '.').replace(/([( ]) +(?=[(])/g, '$1');
    }
    return chain(s) ?? s;
  }

  function tr(s: string): string {
    if (!isJa(s)) return s;
    const hit = memo.get(s);
    if (hit !== undefined) return hit;
    const core = s.trim();
    const at = s.indexOf(core);
    const got = s.slice(0, at) + find(core.replace(/\s*\n\s*/g, ' ')).trim() + s.slice(at + core.length);
    if (memo.size > MOST) memo.clear();
    memo.set(s, got);
    return got;
  }
  return { tr, words };
}

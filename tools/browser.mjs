import { existsSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

/** 画面を開くための Chromium。CHROME があればそれを、無ければ playwright の物か、よくある置き場所の物を使う */
export function openBrowser() {
  const shelf = '/opt/pw-browsers';
  const spare = existsSync(shelf) ? readdirSync(shelf).filter((d) => /^chromium-/.test(d)).map((d) => `${shelf}/${d}/chrome-linux64/chrome`).find((f) => existsSync(f)) : undefined;
  const executablePath = process.env.CHROME || (existsSync(chromium.executablePath()) ? undefined : spare);
  return chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
}

import { existsSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

/** 画面を開くための Chromium。CHROME があればそれを、無ければ playwright の物か、よくある置き場所の物を使う */
export function openBrowser() {
  const shelf = '/opt/pw-browsers';
  const spare = existsSync(shelf) ? readdirSync(shelf).filter((d) => /^chromium-/.test(d)).map((d) => `${shelf}/${d}/chrome-linux64/chrome`).find((f) => existsSync(f)) : undefined;
  const executablePath = process.env.CHROME || (existsSync(chromium.executablePath()) ? undefined : spare);
  return chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
}

/**
 * 撮る瞬間だけ3Dを1コマ描き、そのまま止めて撮る。GPUの無い所では1コマの描画に0.3秒かかるが、ゲームの計算はその20分の1で済む。
 * 描かない間も、物の位置は更新する（照準や銃口の位置に使われている）。
 * ページを開く前に呼ぶ。返ってくる関数で撮る。時間の進みは本来の速さになるので、動きの途中を狙って撮る所では使わない
 */
export async function lens(page) {
  await page.addInitScript(() => {
    window.__tool = true;
    const raf = window.requestAnimationFrame.bind(window);
    /** want は次のコマを描く、still は止めている間。止めている間のコマは held に溜める */
    const eye = (window.__eye = { raf, want: false, still: false, held: [] });
    window.requestAnimationFrame = (f) => raf((t) => (eye.still ? void eye.held.push(f) : f(t)));
    eye.go = () => {
      eye.want = eye.still = false;
      for (const f of eye.held.splice(0)) raf(f);
    };
    let had;
    Object.defineProperty(window, 'painter', {
      configurable: true,
      get: () => had,
      set(p) {
        had = p;
        const render = p.render.bind(p);
        p.render = (scene, camera, ...rest) => {
          if (eye.want) {
            render(scene, camera, ...rest);
            eye.want = false;
            eye.still = true;
            return;
          }
          scene.updateMatrixWorld();
          camera.updateMatrixWorld();
        };
      },
    });
  });
  return async (options) => {
    // 3Dの無い画面では、数コマ待っても描かれないので、そのまま撮る
    await page.evaluate(() => new Promise((done) => {
      const eye = window.__eye;
      if (!eye) return done();
      eye.want = true;
      let n = 0;
      const look = () => (eye.still || ++n > 6 ? done() : eye.raf(look));
      eye.raf(look);
    }));
    const shot = await page.screenshot(options);
    await page.evaluate(() => window.__eye?.go());
    return shot;
  };
}

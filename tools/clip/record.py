"""告知用の短い動画を、ゲームの画面から撮る。
使い方: npm run dev を動かしたまま  python3 tools/clip/record.py 出力先 [確認だけのコマ番号,...]
1コマずつ時間を進めるので、遅いパソコンでも滑らかに撮れる。音はゲームと同じ仕組みで、同じ瞬間に鳴らす。
"""
import asyncio, base64, json, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright

import os
K = float(os.environ.get('SCALE', 1))  # 確認のときは小さく撮る
W, H, FPS = int(1280 * K), int(720 * K), 30
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
check = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else None
here = Path(__file__).parent
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': W, 'height': H})
        pg.on('pageerror', lambda e: print('ERR', e))
        await pg.clock.install()
        await pg.goto('http://localhost:5173/')
        await pg.clock.run_for(1500)
        await pg.click('[data-t=quick]')
        await pg.evaluate((here / 'scenes.js').read_text())
        total = await pg.evaluate('clip.total')
        enc = None
        if not check:
            enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-',
                '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out / 'tmp.mp4')], stdin=subprocess.PIPE)
        for i in range(total):
            await pg.evaluate('i => clip.step(i)', i)
            await pg.clock.run_for(1000 // FPS)
            if check:
                if i in check: await pg.screenshot(path=str(out / f'f{i:04d}.jpg'), type='jpeg', quality=88)
                if i >= max(check): break
            else:
                enc.stdin.write(await pg.screenshot(type='jpeg', quality=93))
        if check: return await b.close()
        enc.stdin.close(); assert enc.wait() == 0
        log = await pg.evaluate('clip.log')
        (out / 'sound.json').write_text(json.dumps(log))
        await b.close()
        # 音だけを、同じ順番と時刻で鳴らし直す
        b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page()
        await pg.goto('http://localhost:5173/sounds.html')
        await pg.wait_for_function('sound.ready.length > 30', timeout=60000)
        await pg.wait_for_timeout(9000)
        wav = await pg.evaluate((here / 'mix.js').read_text(), {'log': log, 'sec': total / FPS})
        (out / 'sound.f32').write_bytes(base64.b64decode(wav))
        await b.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(out / 'tmp.mp4'), '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', str(out / 'sound.f32'),
        '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', f'afade=t=out:st={total / FPS - 0.8}:d=0.8', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(out / 'clip.tmp.mp4')], check=True)
    (out / 'clip.tmp.mp4').rename(out / 'robo-gari.mp4')
asyncio.run(main())

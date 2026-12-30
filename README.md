# mmorobot

ロボで敵の部位を撃ち落とす狩りゲームの、ブラウザ試作です。企画は [docs/plan.md](docs/plan.md) にあります。

## 動かす

```sh
npm install
npm run dev
```

スマホで試すときは `npm run dev:lan` を実行し、表示された Network のURLを同じWi-Fiから開きます。

## 機体案を見る

```sh
npm run evolve        # 形を計算し直す（30秒ほど）
npm run build:lineup  # dist-lineup/single.html にまとめる
```

## 公開する

`site/` に入っているファイルが、そのまま GitHub Pages に載ります。mainへpushしただけでは公開されません。

1. `npm run build:site` で `site/` を作り直し、コミットしてpushする
2. GitHub の Actions >「site を公開」> Run workflow を押す

初回だけ、先に Settings > Pages の Source を「GitHub Actions」にします。
公開先は https://y-hirakaw.github.io/mmorobot/ です。URLを知っていれば誰でも開けます。

紹介画像（`public/ogp.png`）はゲームの画面から作っています。

## 告知用の動画を撮る

`npm run dev` を動かしたまま `python3 tools/clip/record.py 出力先` を実行すると、`robo-gari.mp4` ができます（Python の playwright と ffmpeg が必要）。場面は `tools/clip/scenes.js` に書きます。

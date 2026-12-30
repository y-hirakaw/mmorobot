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

mainへのpushで GitHub Pages に公開します。初回だけ次の設定が必要です。

1. Settings > Pages の Source を「GitHub Actions」にする
2. Settings > Secrets and variables > Actions > Variables に `DEPLOY_PAGES` = `true` を足す

PagesのサイトはURLを知っていれば誰でも開けます。設定するまでは、テストとビルドだけが動きます。

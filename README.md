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

GitHub の Actions >「site を公開」> Run workflow を押すと、いまの main をテストし、ビルドして公開します。テストに落ちたときは公開されません。mainへpushしただけでは公開されません。

初回だけ、先に Settings > Pages の Source を「GitHub Actions」にします。
公開先は https://y-hirakaw.github.io/mmorobot/ です。URLを知っていれば誰でも開けます。

紹介画像（`public/ogp-2.png`）はゲームの画面から作っています。

## 確かめる

| コマンド | 何を見るか |
| --- | --- |
| `npm test` | ルールとデータの整合。敵の書き漏れ、名前の打ち間違い、昔の保存が読めるか |
| `npm run build && npm run screens` | 画面の大きさ5種類で実際に開き、崩れを見て `screens/` に画像を残す |
| `npm run balance` | 装備と敵の組み合わせを自動で戦わせ、[強さと稼ぎの表](docs/balance.md) を作り直す |
| `npm run dps` | 装備を整えていくと毎秒のダメージがどこまで伸びるかを測り、[その表](docs/dps.md) を作り直す。`-- ミカボシ` で1タイプだけ、`-- try` で数値を変えた時の試算 |
| `npm run docs` | [敵と落とし物の一覧](docs/enemies.md) をデータから作り直す |

push のたびに、上の2つは GitHub でも動きます。

## 告知用の動画を撮る

`npm run dev` を動かしたまま `python3 tools/clip/record.py 出力先` を実行すると、`robo-gari.mp4` ができます（Python の playwright と ffmpeg が必要）。場面は `tools/clip/scenes.js` に書きます。

## 遊ばれ方の統計

Google アナリティクス（GA4）を使います。測定ID（`G-` で始まる番号）を `src/data/track.json` の `gaId` に書くと、公開先のページでだけ動きます。空なら何も送りません。測定IDは公開される番号で、秘密ではありません。

| イベント | いつ |
| --- | --- |
| `start_quick` / `start_make` | 最初の画面で、すぐ出撃する／機体を選ぶ を押した |
| `sortie` / `continue` | 初めて荒野に立った／前の続きから開いた |
| `guide_move` `guide_tear` `guide_pick` `guide_lift` `guide_slam` `guide_home` `guide_equip` | 案内のその段ができた |
| `guide_skip` | 案内を消した |
| `first_kill` / `first_cut` | 初めて倒した／斬って倒した（開くたびに1回） |
| `visit_…` | その場所へ移った（開くたびに1回） |
| `play_1min` `play_3min` `play_10min` `play_30min` | 遊んだ時間が、その分に着いた。装備と絵柄も付ける |
| `dungeon_clear` | ダンジョンの主を倒した |
| `ascend` | 上位タイプになった。どの上位タイプかも付ける |
| `want_got` | 「ほしい物」に選んだ装備を拾った（`item` は装備） |
| `story_start` / `story_skip` / `story_end` | 話を始めた／とばした／見終えた。どの話かも付ける |
| `duel_end` | 謎の乗り手との戦いが終わった。終わり方と、腕をもいだかも付ける |
| `down` | 大破した |
| `feedback_x` / `feedback_github` | 感想のリンクを押した |
| `rate_good` / `rate_ok` / `rate_bad` | 1回押すだけの感想で、面白かった／ふつう／いまいち を選んだ。第2話のあとか設定かも付ける（1人1回） |
| `mech_walked` | 街で機体を降りて、また乗った |
| `pilot_new` / `pilot_swap` | 2人目からの乗り手を作った／乗り手を替えた。タイプも付ける |
| `save_unread` | 昔の保存が読めなかった |
| `no_webgl` / `js_error` | 3Dが使えなかった／不具合が起きた（同じ文面は開くたびに1回、5種類まで） |

告知ごとに分けて数えたいときは、URLの後ろに `?utm_source=x&utm_medium=social&utm_campaign=名前` を付けます。

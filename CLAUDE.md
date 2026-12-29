# mmorobot

ロボで狩りに出て、部位を撃ち落として持ち帰るゲームのブラウザ試作。
企画は `docs/plan.md`。「決まっている方向」は本人の決定、「案」は提案なので、変えるときは理由を添えて相談する。

## コマンド

- `npm run dev` / `npm run dev:lan`（同じWi-Fiのスマホから開く）
- `npm test` / `npm run build`
- `npm run build:single` で `dist/single.html`（1ファイル版）を作る

## 構成

- `src/data/*.json` 調整する数値。ここを触るだけで手応えを変えられるようにする
- `src/core/` ゲームのルール。Three.js と DOM を import しない。テスト対象
- `src/view/` Three.js での描画。ルールの状態を読み、イベントを受けて演出する
- `src/input/` キーボードとタッチを同じ `Input` にまとめる
- `src/ui/` HUDと格納庫（DOM）

部品を足すには `items.json` に1件書き、`drops.json` で落とす敵と部位につなぐ。見た目は `look` で機体の数値を上書きする。
絵柄は `styles.json` と `view/painter.ts`。形は `view/shapes.ts` の box、armor（面取りした装甲）、tube を組み合わせて作る。
マップは `maps.json` に書く。移動ポイントは行きと帰りを対で置く（`tests/maps.test.ts` が確かめる）。
持ち物は localStorage の `mmorobot.save` に入る。形を変えるときは `inventory.ts` の VERSION と読み込みを直す。

座標は Y が上、単位はメートル。ヨー角 0 の正面は +Z、右手側は -X。

## 進め方

- `docs/plan.md` の「最初の試作」の順に進める。当面はブランチを切らず、`main` に小さい単位で直接コミットする（コントリビューターが1人のため）
- コミット文に「触って確かめる点」を書く。操作感と見た目の判定は本人が実機で行う
- 画像生成AIは使わない。素材はコードで作る。既存ロボの名前や画像を入力に使わない
- 数値をコードに直書きしない。演出だけの値は `src/view/` に置いてよい

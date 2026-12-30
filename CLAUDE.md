# mmorobot

ロボで狩りに出て、部位を撃ち落として持ち帰るゲームのブラウザ試作。
企画は `docs/plan.md`。「決まっている方向」は本人の決定、「案」は提案なので、変えるときは理由を添えて相談する。

## コマンド

- `npm run dev` / `npm run dev:lan`（同じWi-Fiのスマホから開く）
- `npm test` / `npm run build`
- `npm run build:workshop` で、装備をすべて試着できるページを作る
- `npm run build:single` で `dist/single.html`（1ファイル版）を作る

## 構成

- `src/data/*.json` 調整する数値。ここを触るだけで手応えを変えられるようにする
- `src/core/` ゲームのルール。Three.js と DOM を import しない。テスト対象
- `src/view/` Three.js での描画。ルールの状態を読み、イベントを受けて演出する
- `src/input/` キーボードとタッチを同じ `Input` にまとめる
- `src/ui/` HUDと格納庫（DOM）

自機は素体（顔・体つき・足・配色、`body.json` と `schemes.json`、形は `view/frame.ts`）に、8か所の装備（形は `view/gear.ts`）を付けて組む。素体は性能を変えない。
部品を足すには `items.json` に1件書き、`drops.json` で落とす敵と部位、または `rare` につなぐ。`gear` に書いた名前の形を `view/gear.ts` の同じ場所に作る（`tests/machine.test.ts` が確かめる）。
術（乗り手の技）は `arts.json` と `core/arts.ts`（覚える、持ち込む）、`core/cast.ts`（効き目）、見た目は `view/artView.ts`。装備とは独立させる。機体の総称「術甲」は仮の名前で、`arts.json` の `machine` と `main.ts` の説明文にある。
傷は `view/wounds.ts`。当たった点を機体の表面で探し、装甲（`plate` 属性が 1 の面）に穴を開けて中の骨組みを見せる。自機の装備が外れる残り耐久の割合は `player.json` の `shed`。
音は録音素材を使わず計算で作る。`src/sound/recipes.ts` に音ごとの作り方、`dsp.ts` に波形の道具、`worker.ts` で起動時に別処理で波形を用意し、`view/audio.ts` が距離と方向を付けて鳴らす。`npm run build:sounds` で聴き比べのページを作る。
重さは `core/weight.ts` と `weight.json`。重さ ÷ 浮揚力を負荷と呼び、負荷ごとの倍率を表で決める。装備を足すときは `weight`（トン）も書く。
武器の持ち方（構えと休め）は `view/hold.ts`。こぶしの位置とひじの向きを書くと、腕の角度は計算で決まる。
絵柄は `styles.json` と `view/painter.ts`。自機の形は `view/sculpt.ts` の loft（断面をつなぐ）、shell（縁を折った装甲）、slab（自由な輪郭の板）で作る。箱を並べて済ませない。敵の形はまだ `view/shapes.ts` の box、armor（面取りした装甲）、tube を組み合わせて作る。
マップは `maps.json` に書く。移動ポイントは行きと帰りを対で置く（`tests/maps.test.ts` が確かめる）。
持ち物は localStorage の `mmorobot.save` に入る。形を変えるときは `inventory.ts` の VERSION と読み込みを直す。

座標は Y が上、単位はメートル。ヨー角 0 の正面は +Z、右手側は -X。

## 進め方

- `docs/plan.md` の「最初の試作」の順に進める。当面はブランチを切らず、`main` に小さい単位で直接コミットする（コントリビューターが1人のため）
- コミット文に「触って確かめる点」を書く。操作感と見た目の判定は本人が実機で行う
- 画像生成AIは使わない。素材はコードで作る。既存ロボの名前や画像を入力に使わない
- 数値をコードに直書きしない。演出だけの値は `src/view/` に置いてよい

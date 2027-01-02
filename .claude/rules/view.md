---
paths:
  - "src/view/**"
  - "src/play/**"
  - "src/data/people.json"
  - "src/data/styles.json"
  - "src/data/schemes.json"
  - "src/data/body.json"
  - "tools/shot.mjs"
---

# 見た目（src/view、src/play）

- 出来事の演出は `src/play/`（`onMove`、`onFight`、`onGoods`）。`main.ts` は組み立てと毎コマの更新だけを持つ。`GameEvent` を足すと、演出を書くまで型検査に通らない。
- 自機は素体（顔・体つき・腕・足・配色、`body.json` と `schemes.json`、形は `view/frame.ts`）に、9か所の装備（形は `view/gear.ts`）を付けて組む。素体は性能を変えない。
- 布のように毎コマ形の変わる装備は、`view/gear.ts` の形の中で `Rig.live` に足す（`joint` と、関節がつながってから形を作る `make`）。布の計算は `view/cloth.ts`、例は `view/finery.ts`。撮るときは `npm run shot -- loot finery 装備の名前`。
- 傷は `view/wounds.ts`。当たった点を機体の表面で探し、装甲（`plate` 属性が 1 の面）に穴を開けて中の骨組みを見せる。自機の装備が外れる残り耐久の割合は `player.json` の `shed`。
- 倒した敵の代わりは上空から降りる（`melee.json` の `arrive`）。拾える物だけ、`view/lootView.ts` が色の縁を付ける。残骸には付けない。
- 乗り手の見た目は `people.json`（選べる物、お手本、色の組、歩く速さ）と `core/human.ts`、形は `view/human.ts`、顔の絵は `view/humanFace.ts`、選ぶ画面は `ui/mirror.ts`。髪型や服を足したら `npm run shot -- human all`（`hair`、`wear`）で見る。人の材質は `calm`（陰が1段で、`painter.ts` が網点をかけない印が付く）を使う。街で降りている間は `Game` の `foot` があり、`player` は歩いている人を指す（停めた機体は `foot.mech`）。歩く姿と綱は `view/walker.ts`。
- 乗り手の歩きと走りは `view/gait.ts`（関節の角度の表と、足を滑らせない計算。`tests/gait.test.ts` が確かめる）。
- 立ち姿は `view/stance.ts`。足を置く場所と腰の高さを書くと、脚の角度は計算で決まる。格納庫とゲームの中で同じ値を使う。
- 武器の持ち方（構えと休め）は `view/hold.ts`。こぶしの位置とひじの向きを書くと、腕の角度は計算で決まる。
- 見た目の細かさは、ドット1つの大きさから決める。標準の絵柄では、距離 d メートルでドット1つが約 0.005 × d メートル（10m先で5cm、30m先で14cm、60m先で29cm）。普段見る距離でドット1つに満たない凹凸は作らない。
- 同じ型の敵は `enemyView.ts` で1体ずつ色と大きさと外れた外装を変える。歩きは `mechMotion.ts` の `scale` で歩幅を速度に合わせ、足を滑らせない。
- 絵柄は `styles.json` と `view/painter.ts`。自機の形は `view/sculpt.ts` の loft（断面をつなぐ）、shell（縁を折った装甲）、slab（自由な輪郭の板）で作る。箱を並べて済ませない。敵の形はまだ `view/shapes.ts` の box、armor（面取りした装甲）、tube を組み合わせて作る。
- コロニー（`town`）は決まった配置で、施設 `shops` と建物 `buildings` を `maps/<土地>.json` に、施設の名前と色を `shops.json` に書く。見た目は `view/colony.ts`、外側の段は `terrace`（形は `view/terraces.ts`、`docs/memo/colony.md`）、入ったあとの画面は `ui/menu.ts` の ROOMS。`npm run shot -- town all` と `npm run shot -- page forge` で撮れる。
- 武器の光の色は、武器の `hue`（`src/data/hues.json`）で替える。使ってよい色は `docs/memo/hues.md`

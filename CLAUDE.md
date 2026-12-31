# mmorobot

ロボで狩りに出て、部位を撃ち落として持ち帰るゲームのブラウザ試作。
全体像と、決めたことの理由は `docs/memo.md`（先にこれを読む）。企画の詳しい中身は `docs/plan.md`。「決まっている方向」は本人の決定、「案」は提案なので、変えるときは理由を添えて相談する。

## コマンド

- `npm run dev` / `npm run dev:lan`（同じWi-Fiのスマホから開く）
- `npm test` / `npm run build`
- `npm run build:workshop` で、装備をすべて試着できるページを作る
- `npm run build:single` で `dist/single.html`（1ファイル版）を作る
- `npm run build:site` で、公開用の `site/` を作る。手元で見るためのもので、コミットしない。公開は本人が GitHub の Actions で「site を公開」を動かしたときだけ起き、テストとビルドも GitHub の上で行う
- `npm run check` で型検査とテスト（25秒ほど）。push の前に必ず通す。`npm run hooks` を1回動かすと、push のたびに自動で確かめる
- `npm run shot -- enemy hornet` で見た目を1枚の画像にまとめて撮る（`shots/`。ほかに `tree`、`art`、`focus`、`nums`、`page`、`loot`、`town`、`dungeon`、`story`、`human`）。見た目を直したら、撮影の道具を自作せずにこれを使う
- `npm run screens -- tate`（先に build）で画面の崩れを見る。大きさを省くと5つ全部で6分かかるので、手元では絞り、全部は GitHub に任せる
- `npm run balance -- hornet` でその敵だけの強さを数秒で見る。決まったら `npm run balance` で表を作り直す（1分ほど）
- `npm run foes` で敵の登録（各 `index.ts`）、`npm run docs` で登録と敵の一覧を作り直す。生成した docs と `tests/balance.json` もコミットする

## 構成

- `src/data/*.json` 調整する数値。ここを触るだけで手応えを変えられるようにする
- `src/core/` ゲームのルール。Three.js と DOM を import しない。テスト対象
- `src/view/` Three.js での描画。ルールの状態を読み、イベントを受けて演出する
- `src/input/` キーボードとタッチを同じ `Input` にまとめる
- `src/ui/` HUDと格納庫（DOM）

敵は `src/data/enemies/<種類>.json` に1種類ずつ書く（強さ、見た目、動き、攻撃、落とし物、素材、経験）。足すときは `npm run foes` で登録し、`maps.json` で置く。動き方は `core/attacks.ts` の STEERS から選び、新しい動きや攻撃はそこに部品として足す。
出来事の演出は `src/play/`（`onMove`、`onFight`、`onGoods`）。`main.ts` は組み立てと毎コマの更新だけを持つ。`GameEvent` を足すと、演出を書くまで型検査に通らない。
自機は素体（顔・体つき・腕・足・配色、`body.json` と `schemes.json`、形は `view/frame.ts`）に、9か所の装備（形は `view/gear.ts`）を付けて組む。素体は性能を変えない。
部品を足すには `items.json` に1件書き、`src/data/enemies/` の落とす敵の `drops.parts`（部位）か `drops.rare` につなぐ。`gear` に書いた名前の形を `view/gear.ts` の同じ場所に作る（`tests/machine.test.ts` が確かめる）。
スキル（乗り手の技。コードの中では art）は `arts.json` と `core/arts.ts`（覚える、持ち込む）、`core/cast.ts`（効き目）、見た目は `view/artView.ts`。`from` と `need` で派生元とそのレベルを書くとスキルツリーになる。`passive` を書くと、持ち込まずに覚えるだけで効くスキルになる（1レベルごとの値。`core/arts.ts` の `passives` が足し合わせる）。`max: 10` を書くと10レベルまで伸びる（省くと5）。1タイプを全部取るのに75〜85点かかる量を保つ（`tests/arts.test.ts`）。装備とは独立させる。機体の総称は「マガネ」（`arts.json` の `machine` と `main.ts` の説明文）。
敵へのダメージは必ず `core/damage.ts` の `deal` を通す。属性（弾・爆・重・斬・雷・炎・氷）と状態（浮遊・重圧・不具合・高温・低温・損傷）は `damage.json`、敵の弱点は敵ごとのファイルの `weak`。同じ種類の効果は足し算、状態・属性・弱点・部位は互いに掛け算。
チップは `chips.json` に書き、落とす敵の `drops.chips` につなぐ。説明文は書かず、`core/describe.ts` が数値から組み立てる。`trialChips` は試作の間だけ最初に渡す分。
傷は `view/wounds.ts`。当たった点を機体の表面で探し、装甲（`plate` 属性が 1 の面）に穴を開けて中の骨組みを見せる。自機の装備が外れる残り耐久の割合は `player.json` の `shed`。
近接武器は `items.json` の `weapon.melee`（間合い、踏み込み、連続で振る動き）、全体の数値は `melee.json`、判定は `core/melee.ts`。振り方は組み合わせで変わり、片手なら `combo`、両手とも近接武器なら `pair`。片方で斬る間はもう片方を止め、両手なら剣のあとに斧がつながる（`mayUse`）。狙った敵が頭上に浮いていると、組み合わせに関係なく跳び上がる切り上げ（`melee.json` の `leap`）になる。全身の形は `view/moves.ts`（溜め、当たる瞬間、振り切り、止まる所の4つ）、つなぎと残像は `view/blade.ts`、足の踏み出しは `view/stance.ts` の `plant`。斬って倒すと `enemyDown` に `cut` が付き、`view/split.ts` が機体の形を本当に2つに切り、`view/halves.ts` が崩す。刃のない武器（`melee.blunt`。百槌と盾）は属性が重になり、`crush` が付いて `view/crushed.ts` が機体を潰す。
両手持ちの大剣は `weapon.melee.great`（1振りのエネルギーと、重さに負けたときの振り）。付けている間は `isGreat` が左腕を外して数える。左手は `view/hold.ts` の `bothHands` が柄に添え、炎は `view/blade.ts` の `burn`。
倒した敵の代わりは上空から降りる（`melee.json` の `arrive`）。拾える物だけ、`view/lootView.ts` が色の縁を付ける。残骸には付けない。
音は録音素材を使わず計算で作る。`src/sound/recipes.ts` に音ごとの作り方、`dsp.ts` に波形の道具、`worker.ts` で起動時に別処理で波形を用意し、`view/audio.ts` が距離と方向を付けて鳴らす。スキルは、使うと `engage` を下に敷いて技の音を重ね、当たると属性ごとの音（`artHit`）が鳴る。BGMは、狩り場は拍で押す（`beat` の `riffs` が低音、`stabs` が刺す音、`layers` の `tense` が戦いの間だけの拍）。旋律（`songs`、「高さ:長さ」）は街と塔の話だけ。場面（`music.json` の `scenes`。土地は `maps.json` の `music` で選ぶ）ごとに速さと楽器を変える。`src/sound/{music,band}.ts`（1打ずつ予約して鳴らす）と `voices.ts`（楽器）。`npm run build:sounds` で聴き比べのページを作る。
素材（敵ごとの通常ドロップ）は敵ごとのファイルの `material` と `core/materials.ts`。土地の等級は `maps.json` の `power.grade`。収納の許容量は脚などの `capacity`、入らない部品は `cargo.hand` に1つだけ抱える（`actions` の carry）。`drops.json` の `bulky` トン以上は、収納が空でも入らない。
乗り手（キャラクター）は5人まで。いま乗っている1人の分は `Inventory` に開いてあり、ほかの人は `inv.bench` にしまう（`core/pilots.ts`）。1人に1機で、街の決まった場所（`maps.json` の `berth`）で待ち、近づくと交代できる（`actions` の swap、形は `view/berthView.ts`）。乗り手に台詞、口調、性格を付けない（遊ぶ人が自分で決める）。話の中の返事だけは、3つから選んでもらう。タイプは `arts.json` の `types`、スキルの `type` で使える人を決める（any は全員）。タイプの器官の形は `view/organs.ts`。スキルの数値は必ず `core/tune.ts` の `figures` を通す（魔導力、触媒、待ち時間の短縮がここで乗る）。データの `damage` は魔導力の何%か、`might` は火力（`Stats.fire`、装備の1秒あたりの威力）の何%か。能力値は `abilities.json` と `core/abilities.ts`。杖は `items.json` の `staff`、盾は `guard`（正面だけ自動で受ける。`game.ts` の `guard`）。`needs: melee` のスキルは剣か斧が要る。炎と氷の温度は敵の部位ごとの `heat`、`chill` で、`cast.ts` の `temper` が割れる判定をする。付与は `enchantHit`。攻防一体の溜めは `casting.store` で、`cast.ts` の `absorb` が受けた攻撃から溜める。敵を弱らせる状態は `Enemy` の `mark`、`bare`、`dull`。触媒は `items.json` の `slot: focus` で、`focus.pilot` のタイプだけが付けられる。タイプを足すには、スキルと器官を作って `ready` を true にする。
乗り手の見た目は `people.json`（選べる物、お手本、色の組、歩く速さ）と `core/human.ts`、形は `view/human.ts`、顔の絵は `view/humanFace.ts`、選ぶ画面は `ui/mirror.ts`。髪型や服を足したら `npm run shot -- human all`（`hair`、`wear`）で見る。人の材質は `calm`（陰が1段で、`painter.ts` が網点をかけない印が付く）を使う。街で降りている間は `Game` の `foot` があり、`player` は歩いている人を指す（停めた機体は `foot.mech`）。歩く姿と綱は `view/walker.ts`。
スキルツリーは `ui/board.ts` が基板として描く（位置と配線を計算）。スキルを足したら、石に刻む絵を `ui/marks.ts` に足す（足さないと型検査に通らない）。部位をもいでから倒した得は `core/loot.ts` の `tornBonus`。
持ち物は2か所に分かれる。`inv.cargo` が所持品、`inv` の直下（mats、parts、chips、supplies）が街の倉庫で、装備中の部品も倉庫側の `parts` にある。出し入れと装備は `core/storage.ts`。消耗品は `supplies.json` と `core/supplies.ts`。画面は `ui/menu.ts`（所持品、装備、育成と、施設の中）、マス目の絵は `view/icons.ts` が3Dの形から1回だけ描く。素材や消耗品を足したら、そこに形も足す。
地図の手帳は `core/atlas.ts` と `ui/atlasPanel.ts`。敵の置き場所と落とし物はデータから読むので、敵や土地を足せば載る。1回倒した敵は `inv.beaten`、狙っている装備は `inv.want`。印は `hud.ts` の `showWants`。全体の地図の背景は `view/chart.ts`（仮の地形）、印の位置は `maps.json` の `chart`、印の絵は `atlasPanel.ts` の EMBLEM。
装備の性能の表は `ui/itemSheet.ts` の `sheet` に1つだけあり、所持品、装備、工房、交易所、地図のすべてで使う。
店で売る装備は `items.json` に `price`（値段）を書く。敵の落とし物には入れない。強化の成功率は `drops.json` の `level`（`safe` までは必ず成功、`rates` がその先、`slip` は失敗したときに下がる割合）。
重さは `core/weight.ts` と `weight.json`。重さ ÷ 浮揚力を負荷と呼び、負荷ごとの倍率を表で決める。装備を足すときは `weight`（トン）も書く。
初めての人への案内は `core/guide.ts`（段の進み方）と `ui/guideView.ts`（文）。練習相手は `guide.json`。感想の送り先は `ui/feedback.ts`。
遊ばれ方の計測は `src/track.ts`（GA4。送り先は `track.json`、公開先のページでだけ動く）。イベントを足したら README の表にも書く。
画面の置き方と大きさは `style.css`、色と枠は `skin.css` に分ける。枠の絵（角を落とした板）と乗り手の色は `ui/skin.ts` が作り、CSS の変数 `--f-…`、`--mana`、`--pilot` に渡す。約束は `skin.css` の先頭。新しい枠を足すときは単色で塗らず、`--f` にどれかの枠を入れる。
乗り手の歩きと走りは `view/gait.ts`（関節の角度の表と、足を滑らせない計算。`tests/gait.test.ts` が確かめる）。
立ち姿は `view/stance.ts`。足を置く場所と腰の高さを書くと、脚の角度は計算で決まる。格納庫とゲームの中で同じ値を使う。
武器の持ち方（構えと休め）は `view/hold.ts`。こぶしの位置とひじの向きを書くと、腕の角度は計算で決まる。
見た目の細かさは、ドット1つの大きさから決める。標準の絵柄では、距離 d メートルでドット1つが約 0.005 × d メートル（10m先で5cm、30m先で14cm、60m先で29cm）。普段見る距離でドット1つに満たない凹凸は作らない。
同じ型の敵は `enemyView.ts` で1体ずつ色と大きさと外れた外装を変える。歩きは `mechMotion.ts` の `scale` で歩幅を速度に合わせ、足を滑らせない。
絵柄は `styles.json` と `view/painter.ts`。自機の形は `view/sculpt.ts` の loft（断面をつなぐ）、shell（縁を折った装甲）、slab（自由な輪郭の板）で作る。箱を並べて済ませない。敵の形はまだ `view/shapes.ts` の box、armor（面取りした装甲）、tube を組み合わせて作る。
建物は `ruins.json` の耐久を持ち、撃たれたり体当たりされたりすると崩れる（`core/world.ts` の `hitBlock`、見た目は `view/stage.ts` の Ruins）。敵は `core/path.ts` の `wayTo` で建物を迂回し、隠れられると見えなくても撃ち込む。大きな敵は踏み潰して進む。一方的に攻撃できる場所を作らないためなので、敵を足すときも近づけない相手への手立てを持たせる。
コロニー（`town`）は決まった配置で、施設 `shops` と建物 `buildings` を `maps.json` に、施設の名前と色を `shops.json` に書く。見た目は `view/colony.ts`、入ったあとの画面は `ui/menu.ts` の ROOMS。`npm run shot -- town all` と `npm run shot -- page forge` で撮れる。
話は `story.json` に、場面（`set`）、カメラ（`shot`）、動き（`cue`）、台詞を並べて書く。進み方は `core/story.ts`、帯と文字は `ui/storyView.ts`、舞台は `view/story/`、まとめ役は `play/director.ts`。見たところまでは `inv.story`。1言は64文字、返事は3つで14文字まで（`tests/story.test.ts`）。`npm run shot -- story tower`（`valley`、`fight` なども。後ろに `tate` か `yoko`）で撮れる。話だけに出る敵は、敵のファイルに `story: true` を書く。人の乗る敵は `look.wear` に素体と装備を書くと、自機と同じ作りになる。
マップは `maps.json` に書く。移動ポイントは行きと帰りを対で置く（`tests/maps.test.ts` が確かめる）。
屋内のダンジョンは `maps.json` に `dungeon`（同じ名前の土地で1つ）と `ceiling`（天井の高さ）を書き、壁と機械を `buildings` に並べる。見た目は `view/factory.ts` で、`kind` ごとに形を作る。主は `groups` に `once` を書く。倒したことは `inv.place.felled` に残り、同じ `dungeon` の中を移る間だけ引き継ぐ。主の部屋へ続く移動ポイント（`isLair`）は、見た目が変わり、入る前に聞く（`gateAsk`、`ui/ask.ts`）。`npm run shot -- dungeon all` と `dungeon fight`、`dungeon boss`（確認の窓と体力の欄）で撮れる。
持ち物は localStorage の `mmorobot.save` に入る。形を変えるときは `core/migrate.ts` の VERSION を上げて直し方を STEPS に足し、名前だけ変えるときは `renames.json` に書く。公開した版で作った保存は `tests/saves/` に残し、必ず読めることを確かめる。

座標は Y が上、単位はメートル。ヨー角 0 の正面は +Z、右手側は -X。

## 進め方

- `docs/plan.md` の「最初の試作」の順に進める。当面はブランチを切らず、`main` に小さい単位で直接コミットする（コントリビューターが1人のため）
- 決めたことが変わったら `docs/memo.md` も直す。古い決定は消さず、変えた日と理由を「変わったこと」へ移す
- コミット文に「触って確かめる点」を書く。操作感と見た目の判定は本人が実機で行う
- 画像生成AIは使わない。素材はコードで作る。既存ロボの名前や画像を入力に使わない
- 数値をコードに直書きしない。演出だけの値は `src/view/` に置いてよい

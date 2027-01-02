---
paths:
  - "src/core/**"
  - "src/data/**"
  - "tests/**"
  - "tools/balance/**"
---

# ゲームのルールと数値（src/core、src/data）

- 敵は `src/data/enemies/<種類>.json` に1種類ずつ書く（強さ、見た目、動き、攻撃、落とし物、素材、経験）。足すときは `npm run foes` で登録し、`maps/<土地>.json` で置く。動き方は `core/attacks.ts` の STEERS から選び、新しい動きや攻撃はそこに部品として足す。その敵だけの物は `core/foes/`、`play/foes/`、`view/foes/` の同じ名前のファイルに書く。話に出る敵のほかは、`data/loot/<種類>.json` に自分のチップが要る。前後の無い体は `move.twoFaced`、色むらの無い機械は `look.same`、人の形でない敵の部位の図は `doll`。
- 部品を足すには `items.json` に1件書き、`src/data/enemies/` の落とす敵の `drops.parts`（部位）か `drops.rare` につなぐ。`gear` に書いた名前の形を `view/gear.ts` の同じ場所に作る（`tests/machine.test.ts` が確かめる）。`sockets` を書くと、チップの差し込み口がいつもその数になる。
- スキル（乗り手の技。コードの中では art）は `arts.json` と `core/arts.ts`（覚える、持ち込む）、`core/cast.ts`（効き目）、見た目は `view/artView.ts`。`from` と `need` で派生元とそのレベルを書くとスキルツリーになる。`passive` を書くと、持ち込まずに覚えるだけで効くスキルになる（1レベルごとの値。`core/arts.ts` の `passives` が足し合わせる）。`max: 10` を書くと10レベルまで伸びる（省くと5）。1タイプを全部取るのに75〜85点かかる量を保つ（`tests/arts.test.ts`）。装備とは独立させる。機体の総称は「マガネ」（`arts.json` の `machine` と `main.ts` の説明文）。
- 敵へのダメージは必ず `core/damage.ts` の `deal` を通す。属性（弾・爆・重・斬・雷・炎・氷）と状態（浮遊・重圧・不具合・高温・低温・損傷）は `damage.json`、敵の弱点は敵ごとのファイルの `weak`。同じ種類の効果は足し算、状態・属性・弱点・部位は互いに掛け算。
- 使い方の違う武器（飛びつく爪、止まると絞れる散弾、分かれる小さい弾、結ぶ糸）は `core/arms/` に1つずつ書き、`items.json` の `weapon` の `hook`、`choke`、`swarm`、`thread` で選ぶ。武器には必ず種類 `arm`（`armClasses.json`）を書く。効果は持たせない（`docs/memo/arms.md`）。
- チップは `chips.json` に書き、落とす敵の `drops.chips` につなぐ。説明文は書かず、`core/describe.ts` が数値から組み立てる。`trialChips` は試作の間だけ最初に渡す分。
- 近接武器は `items.json` の `weapon.melee`（間合い、踏み込み、連続で振る動き）、全体の数値は `melee.json`、判定は `core/melee.ts`。振り方は組み合わせで変わり、片手なら `combo`、両手とも近接武器なら `pair`。片方で斬る間はもう片方を止め、両手なら剣のあとに斧がつながる（`mayUse`）。狙った敵が頭上に浮いていると、組み合わせに関係なく跳び上がる切り上げ（`melee.json` の `leap`）になる。全身の形は `view/moves.ts`（溜め、当たる瞬間、振り切り、止まる所の4つ）、つなぎと残像は `view/blade.ts`、足の踏み出しは `view/stance.ts` の `plant`。斬って倒すと `enemyDown` に `cut` が付き、`view/split.ts` が機体の形を本当に2つに切り、`view/halves.ts` が崩す。刃のない武器（`melee.blunt`。百槌と盾）は属性が重になり、`crush` が付いて `view/crushed.ts` が機体を潰す。
- 両手持ちの大剣は `weapon.melee.great`（1振りのエネルギーと、重さに負けたときの振り）。付けている間は `isGreat` が左腕を外して数える。左手は `view/hold.ts` の `bothHands` が柄に添え、炎は `view/blade.ts` の `burn`。
- 素材（敵ごとの通常ドロップ）は敵ごとのファイルの `material` と `core/materials.ts`。土地の等級は `maps/<土地>.json` の `power.grade`。収納の許容量は脚などの `capacity`、入らない部品は `cargo.hand` に1つだけ抱える（`actions` の carry）。`drops.json` の `bulky` トン以上は、収納が空でも入らない。
- 乗り手（キャラクター）は5人まで。いま乗っている1人の分は `Inventory` に開いてあり、ほかの人は `inv.bench` にしまう（`core/pilots.ts`）。1人に1機で、街の決まった場所（`maps/<土地>.json` の `berth`）で待ち、近づくと交代できる（`actions` の swap、形は `view/berthView.ts`）。乗り手に台詞、口調、性格を付けない（遊ぶ人が自分で決める）。話の中の返事だけは、3つから選んでもらう。タイプは `arts.json` の `types`、スキルの `type` で使える人を決める（any は全員）。タイプの器官の形は `view/organs.ts`。スキルの数値は必ず `core/tune.ts` の `figures` を通す（魔導力、触媒、待ち時間の短縮がここで乗る）。データの `damage` は魔導力の何%か、`might` は火力（`Stats.fire`、装備の1秒あたりの威力）の何%か。能力値は `abilities.json` と `core/abilities.ts`。杖は `items.json` の `staff`、盾は `guard`（正面だけ自動で受ける。`game.ts` の `guard`）。`needs: melee` のスキルは剣か斧が要る。炎と氷の温度は敵の部位ごとの `heat`、`chill` で、`cast.ts` の `temper` が割れる判定をする。付与は `enchantHit`。攻防一体の溜めは `casting.store` で、`cast.ts` の `absorb` が受けた攻撃から溜める。敵を弱らせる状態は `Enemy` の `mark`、`bare`、`dull`。触媒は `items.json` の `slot: focus` で、`focus.pilot` のタイプだけが付けられる。タイプを足すには、スキルと器官を作って `ready` を true にする。
- 持ち物は2か所に分かれる。`inv.cargo` が所持品、`inv` の直下（mats、parts、chips、supplies）が街の倉庫で、装備中の部品も倉庫側の `parts` にある。出し入れと装備は `core/storage.ts`。消耗品は `supplies.json` と `core/supplies.ts`。画面は `ui/menu.ts`（所持品、装備、育成と、施設の中）、マス目の絵は `view/icons.ts` が3Dの形から1回だけ描く。素材や消耗品を足したら、そこに形も足す。
- 店で売る装備は `items.json` に `price`（値段）を書く。敵の落とし物には入れない。強化の成功率は `drops.json` の `level`（`safe` までは必ず成功、`rates` がその先、`slip` は失敗したときに下がる割合）。
- 重さは `core/weight.ts` と `weight.json`。重さ ÷ 浮揚力を負荷と呼び、負荷ごとの倍率を表で決める。装備を足すときは `weight`（トン）も書く。
- 建物は `ruins.json` の耐久を持ち、撃たれたり体当たりされたりすると崩れる（`core/world.ts` の `hitBlock`、見た目は `view/stage.ts` の Ruins）。敵は `core/path.ts` の `wayTo` で建物を迂回し、隠れられると見えなくても撃ち込む。大きな敵は踏み潰して進む。一方的に攻撃できる場所を作らないためなので、敵を足すときも近づけない相手への手立てを持たせる。
- 動く床の土地は `maps/<土地>.json` に `yard`（棟の間隔と大きさ、帯の幅と速さ）を書く。棟と帯の並びは `core/belts.ts`、見た目は `view/yard.ts`。立っている機体と敵は帯に運ばれる。
- 部位が無い状態で生まれる敵は、`core/foes/<種類>.ts` に `begin` を書き、`mem.no_<部位>` を1にする（もいだ数に入らない）。見た目も `Mech.begin` で合わせる（例：halfling）。
- 土地の姿は `maps/<土地>.json` の `kin` と `kin.json`（名前の頭、色、体に付いた塩 `crystal` か残骸 `scrap`。`calm` を書くと、撃たれるまで襲ってこない）。その姿だけが落とす装備を `spoils.json` の `own` に足す。`own` の条件は `type`（型）、`kin`（姿）、`rank`（階級）、`land`（土地の名前）、`make: "old"`（古い型だけ。型は同じファイルの `old`）で、書いた物をすべて満たす敵だけが落とす。書くと、どこにでも居る型もその土地の見た目と名前になる。結晶は `view/encrust.ts`。塗り替えるだけでは足りず、多数派はその土地にしか居ない敵にする（W38。`canon.test.ts`）。名前や色を画面に出すときは、`power` も付けて `enemyDef` を呼ぶ。
- 群れで動きをそろえる敵は、`Fight.mates`（同じ群れの同じ型。自分も入る）の `mem` を読み書きする。1体が決めて配る形にする（例：`foes/stacker.ts`）。
- `enemyDef` は1フレームに何千回も呼ばれる。引く所で文字列や配列を作らない（作っていたころは、全体の4割の時間がここで消えていた）。
- 敵の階級は `ranks.json`（大きさ、硬さ、経験、色、頭の飾り）。`maps/<土地>.json` の群れに `leader` と `elite` で数を書く。同じ敵かどうかは `foeKey`（型、土地の姿、階級）で見分け、倒した記録も落とし物もこの単位で持つ。色や名前や数値が要るときは、`power` も付けて `enemyDef` を呼ぶ。
- 落とし物は4つに分ける（本人）。型の物は敵ごとのファイルの `drops`、共通、強さ、その敵だけの物は `spoils.json`。抽選は `core/loot.ts` の `spoilsOf`、強さの数え方は同じファイルの `might`。装備の塗りは `items.json` の `gear` に `形@塗り`（`view/sculpt.ts` の TINTS）。
- 土地の経験の多さは `maps/<土地>.json` の `power.exp`（書かなければ `hp` と同じ）。乗り手ごとの経験の倍率は作らない（本人）。2人目からが早く育つのは、装備が強いから。
- 熱で気づかれる土地は `maps/<土地>.json` に `heat: true` を書く。自機の熱、敵が床から組み上がる所、冷えて戻る所は `core/heat.ts`、数値は `heat.json`、床の反応は `view/still.ts` の `feelHeat`（`lattice` の土地だけ。ほかの土地で使うなら見た目も作る）。`stay` を書いた群れは初めから持ち場に居て、倒すと床から組み直される。書かない群れは、熱に呼ばれたときだけ出る（`tests/heat.test.ts`）。`npm run shot -- land heat` で撮れる。
- マップは `maps/<土地>.json` に書く。移動ポイントは行きと帰りを対で置く。街では、その向きに門が建つ。宙の物は建物の `base` に下の面の高さを書くと、下をくぐれる（`tests/maps.test.ts` が確かめる）。
- フィールドは半径240m以上にし、端の壁で止める（広さの数字は、いちばん狭い凪の原に合わせた物。`tests/maps.test.ts`）。2〜3マップとボス部屋が続くダンジョンは、全体で2つか3つの形を作り、外から入る時に1つ選ぶ。`maps/<土地>.json` の `patterns` に、形ごとに足す `buildings`、`groups`、`belts` を書く（書き方は `docs/memo/dungeon-patterns.md`。`tests/patterns.test.ts` が見張る）。置いた敵や建物を読む所では、いまの形なら `mapDef(id, inv.place.pattern)`、すべての形なら `formsOf(id)` を使う。無人工廠と積み残しは、1枚とボス部屋なので対象にしない。
- 屋内のダンジョンは `maps/<土地>.json` に `dungeon`（同じ名前の土地で1つ）と `ceiling`（天井の高さ）を書き、壁と機械を `buildings` に並べる。見た目は `view/factory.ts` で、`kind` ごとに形を作る。`hollow` を付けると、水の塊の中の部屋（`view/hollow.ts`）になる。主は `groups` に `once` を書く。倒したことは `inv.place.felled` に残り、同じ `dungeon` の中を移る間だけ引き継ぐ。主の部屋へ続く移動ポイント（`isLair`）は、見た目が変わり、入る前に聞く（`gateAsk`、`ui/ask.ts`）。街の門でも、`deadly` の土地は同じように聞く。`npm run shot -- dungeon all` と `dungeon fight`、`dungeon boss`（確認の窓と体力の欄）で撮れる。後ろに形の名前を付けると、その形で撮る。
- 持ち物は localStorage の `mmorobot.save` に入る。形を変えるときは `core/migrate.ts` の VERSION を上げて直し方を STEPS に足し、名前だけ変えるときは `renames.json` に書く。公開した版で作った保存は `tests/saves/` に残し、必ず読めることを確かめる。
- 初めての人への案内は `core/guide.ts`（段の進み方）と `ui/guideView.ts`（文）。練習相手は `guide.json`。感想の送り先は `ui/feedback.ts`。
- 遊ばれ方の計測は `src/track.ts`（GA4。送り先は `track.json`、公開先のページでだけ動く）。イベントを足したら README の表にも書く。

# 敵の足し方

1種類の敵は、自分の名前のファイルだけで完結させる。ほかの敵のファイルや共通の処理は、必要がなければ触らない。`<敵>` は英小文字の名前。

| ファイル | 中身 | 書き出す名前 |
| --- | --- | --- |
| `src/data/enemies/<敵>.json` | 強さ、見た目、動き、攻撃、落とし物、素材、経験 | 必須 |
| `src/data/loot/<敵>.json` | その敵が落とす新しい装備とチップ `{ "items": {}, "chips": {} }`。書き方は `items.json` と `chips.json` と同じ | `items`、`chips` |
| `src/core/foes/<敵>.ts` | その敵だけの攻撃（Special）と動き方（Steer） | `specials`、`steers` |
| `src/view/foes/<敵>.ts` | 体の形（2本脚でないとき）、新しい装備の形、素材の絵 | `body`、`gear`、`mat` |
| `src/play/foes/<敵>.ts` | 特別な攻撃の演出（光、煙、音、揺れ） | `cue` |
| `src/sound/foes/<敵>.ts` | 新しい音（要るときだけ） | `sounds` |
| `src/data/maps/<土地>.json` | どの土地に何体置くか | `groups` のいちばん下 |

ファイルを足したら `npm run foes` を動かす。上の表の名前で書き出した物が、各 `index.ts` に自動でつながる。`index.ts` は手で直さない。何人かで分けて作ったときは、合わせたあとに `npm run foes`、`npm run docs`、`npm run balance` の順に動かせばよい（`index.ts` や作り直す表がぶつかったら、どちらを採ってもかまわない）。

## 使える部品

- 攻撃：`shell`（溜めて撃つ。右腕）、`missile`（誘導弾。左腕）、`ram`（体当たり。必須）。それ以外は `special` に `{ "id": "…", "label": "一覧に出す名前", 数値… }`
- `special` の中では `Fight` を使う。`f.hurt`（じかに当てる）、`f.zone`（地面に予告を出してから爆発。0.7秒より長く）、`f.shoot`（弾）、`f.revive`（同じ群れの倒れた仲間を出す）、`f.cue`（演出を起こす）、`f.e.mem`（覚えておく数）
- `special` に `"arm": "armR"` のように撃つ部位を書くと、その部位が残っている間は撃ち合いの動き（`move.armed`）をし、体当たりに来ない。撃つ前の溜めは `special.charge` に秒数を書き、`e.charge` を減らして使う。止められたり暴発したりすると 0 に戻るので、そのときは撃ち直しにする
- 部位に `lost` を書くと、壊したときに画面へ出る一言になる
- `move.hover`（m）を書くと飛ぶ。`shield` を書くと、その部位が正面を守る
- 体の形は `view/shapes.ts` の box、armor、tube、axle で作り、`Mech` を返す。`plates` に入れた外装は傷むと剥がれる。`markPlate` と `hurtable` の使い方は `mechModel.ts` にならう。歩き方が違うときは `walk` を付ける
- 敵の体も `view/foes/forge.ts` を使うと、装備と同じ shell、slab、loft で作れる。色は `look.colors` から取る
- 握って持つ武器と、腕ごと替わる武器は `view/held.ts` の `held` と `stolenArm`。1回で何発も撃つ武器は `weapon.pellets` に数を書く
- `special.arms` に部位の名前（空白区切り）を書くと、その部位が残っている間は「まだ撃てる」とみなし、体当たりをしない。止められた（浮いた、凍ったなど）あとは `f.e.mem.held` が 1 になるので、溜めをやり直す
- 部位の `lost` に、壊したときに出す言葉を書ける
- `stilts` は胴の高い敵。脚が立っている間、地上の近接は脚にしか届かず、脚を壊すと胴がその長さだけ下がる
- `maps/<土地>.json` の `groups` に `brood: { "type", "count" }` を書くと、その敵が母機になり、同じ群れの連れが付く。連れはひとりでには出直さず、母機の special が `f.revive` で送り出す。`f.fallen` で、いま出せる数が分かる
- `groups` に `once: true` を書くと、ダンジョンの主になる。倒すと、同じ `dungeon` の土地にいる間は連れも含めて出直さない
- `hang` は天井から吊られた敵。`legs`（吊り索）を壊すと、胴がその長さだけ落ちる
- 装備の形は `view/sculpt.ts` の shell、slab、loft で作る。箱を並べて済ませない

## 守ること

- 大きな攻撃には、見て避けられる前触れ（溜め、線、輪）を必ず付ける。避けられない攻撃を作らない
- 部位を壊すと、攻撃や動きが目に見えて変わるようにする（撃てなくなる、飛べなくなる、など）
- 近づけない相手への手立てを持たせる。一方的に攻撃できる場所を作らない。共通の処理が、迂回、見えない相手への砲撃、建物への体当たりをしてくれる
- 既存ロボの名前や見た目を使わない。画像や録音の素材を使わない
- 数値は JSON に書く。`src/core/` で Three.js と DOM を使わない
- 新しい装備は `items` に `weight` と `sell` を書き、落とす敵の `drops.parts` か `drops.rare` につなぐ。どれか1つに寄せすぎず、長所と引き換えの短所を付ける
- 名前と説明は日本語。漢字の造語で、ほかの敵とかぶらない名前にする

## 確かめ方

1. `npm run foes`（登録）
2. 強さは `npm run balance -- <敵>`（数秒）を見ながら決める
3. 見た目は `npm run shot -- enemy <敵>` で撮る（`shots/enemy-<敵>.png`）
4. `npm run docs`、`npm run check`、最後に `npm run balance` と `npm run build`

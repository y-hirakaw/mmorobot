---
paths:
  - "src/ui/**"
  - "src/*.css"
---

# 画面（src/ui、CSS）

- スキルツリーは `ui/board.ts` が基板として描く（位置と配線を計算）。スキルを足したら、石に刻む絵を `ui/marks.ts` に足す（足さないと型検査に通らない）。部位をもいでから倒した得は `core/loot.ts` の `tornBonus`。
- 地図の手帳は `core/atlas.ts` と `ui/atlasPanel.ts`。敵の置き場所と落とし物はデータから読むので、敵や土地を足せば載る。1回倒した敵は `inv.beaten`、狙っている装備は `inv.want`。印は `hud.ts` の `showWants`。全体の地図の背景は `view/chart.ts`（仮の地形）、印の位置は `maps.json` の `chart`、印の絵は `atlasPanel.ts` の EMBLEM。
- 装備の性能の表は `ui/itemSheet.ts` の `sheet` に1つだけあり、所持品、装備、工房、交易所、地図のすべてで使う。
- 画面の置き方と大きさは `style.css`、色と枠は `skin.css` に分ける。枠の絵（角を落とした板）と乗り手の色は `ui/skin.ts` が作り、CSS の変数 `--f-…`、`--mana`、`--pilot` に渡す。約束は `skin.css` の先頭。新しい枠を足すときは単色で塗らず、`--f` にどれかの枠を入れる。

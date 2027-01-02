---
name: tasu
description: 敵、土地、装備、スキル、話など、ゲームの中身を足すときの手順。設定から導き、作り、確かめ、記録するまで。
---

# 中身を足す

## 1. 導く（作る前）

`docs/world.md` を読み、次の4行を、作り始める前に文字にする（コミット文にもそのまま載せる）。書けなければ、まだ作らない。

- 何を：1行で
- どの決まりから：W の番号と、そこから導ける理由
- どの段に置くか：hide / left / edge / done / heart
- 遊びの理由：これがあると、何を狙い、何に悩むようになるか（`docs/taste.md`）

3つほど案を出し、いちばん見慣れた物を捨ててから選ぶ。world.md に無いことが要るなら、CLAUDE.md の「自分で決めてよいこと、聞くこと」に従う。

## 2. 作る

| 足す物 | 書く所 | 合わせて直す所 |
| --- | --- | --- |
| 敵 | `src/data/enemies/<種類>.json`。その敵だけの動きは `src/core/foes/`、演出は `src/play/foes/`、形は `src/view/foes/` の同じ名前 | 自分のチップ `src/data/loot/<種類>.json`、`npm run foes`、`maps/<土地>.json`、`canon.json` の `foes`、`tests/foes-<種類>.test.ts`、`npm run docs`。強さは `npm run balance -- <種類>` で試し、決まったら `npm run balance` を種類なしで動かす（動かすまで型検査が通らない） |
| 土地 | `src/data/maps/<土地>.json` | `canon.json` の `lands`。試すだけなら `trial: true` にして `npm run build:land` で見る。試しの土地は、地図、手帳、通知のどこにも出さない |
| 装備 | `items.json` か `loot/`、形は `src/view/gear.ts` | 落とす敵の `drops`、`weight`。魔導力を高める物は店だけで、敵は落とさない |
| スキル | `arts.json`、`core/cast.ts`、`view/artView.ts` | `ui/marks.ts` の絵。1タイプの合計は75〜85点 |
| 話 | `story.json` | `canon.json` の `tales`。明かすことが増えるなら `secrets` |

画面に出る名前と文は、英語を `src/i18n/` にも足す。敵や土地を足すときは `things/<名前>.txt` を新しく作る（足すまで `words.test.ts` が通らない）。

細かい決まりは `.claude/rules/` の、その場所のファイル。似た物を1つ開き、同じ作りに合わせる。

## 3. 確かめる

1. `npm run check`。`canon.test.ts` が落ちたら world.md を読み直す。通すために `canon.json` を緩めない
2. `npm run shot` で撮って見る
3. `keeper` と、見た目が変わったなら `taster` に見てもらう。「直す」「不合格」が無くなるまで直す。2回直しても残るなら、止めて本人に聞く

## 4. 残す

- 足した【仮】を `docs/world.md` に書く。作った理由と仕様が要るなら `docs/memo/<名前>.md`
- `docs/next.md` の印を直す
- 「触って確かめる点」を書いてコミットする

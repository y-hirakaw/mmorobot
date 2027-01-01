---
paths:
  - "src/data/story.json"
  - "src/core/story.ts"
  - "src/view/story/**"
  - "src/play/director.ts"
  - "src/ui/storyView.ts"
---

# 話（story.json）

- 話は `story.json` に、場面（`set`）、カメラ（`shot`）、動き（`cue`）、台詞を並べて書く。進み方は `core/story.ts`、帯と文字は `ui/storyView.ts`、舞台は `view/story/`、まとめ役は `play/director.ts`。見たところまでは `inv.story`。1言は64文字、返事は3つで14文字まで（`tests/story.test.ts`）。`npm run shot -- story tower`（`valley`、`fight` なども。後ろに `tate` か `yoko`）で撮れる。話だけに出る敵は、敵のファイルに `story: true` を書く。人の乗る敵は `look.wear` に素体と装備を書くと、自機と同じ作りになる。
- 台詞を書く前に `docs/world.md` の「人」と「いつ明かすか」、`docs/taste.md` の「言葉」を読む

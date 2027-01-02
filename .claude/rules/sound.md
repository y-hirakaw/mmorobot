---
paths:
  - "src/sound/**"
  - "src/view/audio.ts"
  - "src/data/music.json"
---

# 音（src/sound）

- 音は録音素材を使わず計算で作る。`src/sound/recipes.ts` に音ごとの作り方、`dsp.ts` に波形の道具、`worker.ts` で起動時に別処理で波形を用意し、`view/audio.ts` が距離と方向を付けて鳴らす。スキルは、使うと `engage` を下に敷いて技の音を重ね、当たると属性ごとの音（`artHit`）が鳴る。BGMは、狩り場は拍で押す（`beat` の `riffs` が低音、`stabs` が刺す音、`layers` の `tense` が戦いの間だけの拍）。旋律（`songs`、「高さ:長さ」）は街と塔の話だけ。場面（`music.json` の `scenes`。土地は `maps.json` の `music` で選ぶ）ごとに速さと楽器を変える。場面に `roots`、`riffs`、`stabs` を書くと、低音と刺す音の譜もその場面の物になる（`docs/memo/bgm.md`）。`src/sound/{music,band}.ts`（1打ずつ予約して鳴らす）と `voices.ts`（楽器）。`npm run build:sounds` で聴き比べのページを作る。
